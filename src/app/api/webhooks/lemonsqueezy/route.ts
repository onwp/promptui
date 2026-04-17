import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { eq } from "drizzle-orm";
import { Redis } from "@upstash/redis";
import { db } from "@/db";
import { userProfiles, user } from "@/db/schema";
import { logger } from "@/lib/logger";
import { env } from "@/lib/env";
import { sendEmail, SubscriptionConfirmedEmail } from "@/lib/email";
import { tierFromLemonSqueezyStatus } from "@/lib/subscription";

// Shape of the LemonSqueezy webhook body we consume.
// Everything is optional — we read defensively and validate before use.
interface LemonSqueezyWebhookEvent {
  meta?: {
    event_name?: string;
    webhook_id?: string;
    custom_data?: { user_id?: string };
  };
  data?: {
    attributes?: {
      user_email?: string;
      customer_id?: number | string;
      status?: string;
      ends_at?: string | null;
      renews_at?: string | null;
    };
  };
}

// Webhook dedup: Redis when available (production), in-memory fallback (local dev)
const DEDUP_TTL_SECONDS = 60 * 60 * 24; // 24h
let redis: Redis | null = null;
function getRedis(): Redis | null {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    if (process.env.NODE_ENV === "production") {
      logger.warn("Redis not configured in production — webhook dedup is unreliable");
    }
    return null;
  }
  if (!redis) {
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
  }
  return redis;
}

async function isDuplicate(webhookId: string): Promise<boolean> {
  const r = getRedis();
  if (r) {
    // Check-only: GET returns null if key doesn't exist. Marking happens in markProcessed().
    const exists = await r.get(`webhook:${webhookId}`);
    return exists !== null;
  }
  // In-memory fallback: check-and-mark atomically (single-threaded, no await gap)
  if (localDedup.has(webhookId)) return true;
  // Reserve the slot immediately to prevent concurrent requests from passing
  if (localDedup.size >= 5_000) {
    const oldest = localDedup.values().next().value;
    if (oldest) localDedup.delete(oldest);
  }
  localDedup.add(webhookId);
  return false;
}

async function markProcessed(webhookId: string): Promise<void> {
  const r = getRedis();
  if (r) {
    // Mark AFTER successful processing so retries work if handler crashes mid-way
    await r.set(`webhook:${webhookId}`, "1", { ex: DEDUP_TTL_SECONDS });
    return;
  }
  // In-memory: already marked in isDuplicate
}

const globalForWebhooks = globalThis as unknown as { processedWebhookIds?: Set<string> };
const localDedup = globalForWebhooks.processedWebhookIds ??= new Set<string>();

function verifySignature(payload: string, signature: string): boolean {
  if (!env.LEMONSQUEEZY_WEBHOOK_SECRET) {
    logger.error("LEMONSQUEEZY_WEBHOOK_SECRET not configured");
    return false;
  }
  const hmac = crypto.createHmac("sha256", env.LEMONSQUEEZY_WEBHOOK_SECRET);
  const digest = hmac.update(payload).digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(digest));
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    const signature = request.headers.get("x-signature");
    const payload = await request.text();

    if (!signature || !verifySignature(payload, signature)) {
      logger.error("Webhook signature verification failed");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    // Malformed JSON: return 400 so LemonSqueezy stops retrying.
    // A 500 would trigger retry storms for an unrecoverable client error.
    let event: LemonSqueezyWebhookEvent;
    try {
      event = JSON.parse(payload) as LemonSqueezyWebhookEvent;
    } catch {
      logger.error("Webhook payload is not valid JSON");
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }
    const eventName = event.meta?.event_name;
    const webhookId = event.meta?.webhook_id;

    // Guard against duplicate webhook delivery (LemonSqueezy retries on timeout)
    if (webhookId && await isDuplicate(webhookId)) {
      logger.info("Duplicate webhook skipped", { webhookId, eventName });
      return NextResponse.json({ received: true });
    }

    const customData = event.meta?.custom_data ?? {};
    let userId: string | null = customData.user_id ?? null;
    const customerEmail = event.data?.attributes?.user_email;

    // Validate user_id from custom_data against the LemonSqueezy customer email
    // to prevent subscription hijacking via tampered custom_data
    if (userId && customerEmail) {
      const matchingUser = await db
        .select({ id: user.id })
        .from(user)
        .where(eq(user.email, customerEmail))
        .limit(1);
      if (!matchingUser[0] || matchingUser[0].id !== userId) {
        logger.error("Webhook user_id does not match customer email", {
          userId,
          customerEmail,
          matchedUserId: matchingUser[0]?.id,
        });
        // Fall back to email-based lookup instead of trusting the spoofed user_id
        userId = matchingUser[0]?.id ?? null;
      }
    }

    switch (eventName) {
      case "subscription_created":
      case "subscription_updated": {
        const customerId = event.data?.attributes?.customer_id;
        const status = event.data?.attributes?.status;
        const endsAt = event.data?.attributes?.ends_at;
        const renewsAt = event.data?.attributes?.renews_at;

        if (!userId && !customerId) {
          logger.error("No user_id or customer_id in subscription event", {
            eventName,
          });
          return NextResponse.json(
            { error: "Missing user_id and customer_id" },
            { status: 400 }
          );
        }

        // Map LS status to subscription tier — keep access for active and trial only.
        // past_due means payment failed — downgrade immediately (checkIsPro grace period covers webhook delay)
        const tier = tierFromLemonSqueezyStatus(status);
        const subscriptionEndsAt = endsAt
          ? new Date(endsAt)
          : renewsAt
            ? new Date(renewsAt)
            : null;

        const updateData = {
          subscriptionTier: tier,
          ...(customerId ? { lemonsqueezyCustomerId: String(customerId) } : {}),
          subscriptionEndsAt,
        };

        let result: { id: string }[] = [];
        try {
          // Try user_id from custom_data first (available on initial checkout)
          if (userId) {
            result = await db
              .update(userProfiles)
              .set(updateData)
              .where(eq(userProfiles.id, userId))
              .returning({ id: userProfiles.id });
          }

          // Fall back to customer_id lookup (for renewals/updates without custom_data)
          if (result.length === 0 && customerId) {
            result = await db
              .update(userProfiles)
              .set(updateData)
              .where(eq(userProfiles.lemonsqueezyCustomerId, String(customerId)))
              .returning({ id: userProfiles.id });
          }

          if (result.length === 0) {
            logger.error("Subscription event matched zero users", {
              eventName,
              userId,
              customerId: String(customerId),
            });
          }
        } catch (error) {
          logger.error("Failed to update user profile", {
            error: error instanceof Error ? error.message : "Unknown",
            userId,
            customerId,
          });
          return NextResponse.json(
            { error: "Database update failed" },
            { status: 500 }
          );
        }

        logger.info("Subscription event processed", { eventName, userId, tier });

        // Send subscription confirmation email (non-blocking)
        if (eventName === "subscription_created" && tier === "pro" && result.length > 0 && env.POSTMARK_API_TOKEN) {
          const userRecord = await db
            .select({ email: user.email, name: user.name })
            .from(user)
            .where(eq(user.id, result[0].id))
            .limit(1);
          if (userRecord[0]?.email) {
            sendEmail({
              to: userRecord[0].email,
              subject: "Your PromptUI Pro subscription is active",
              react: SubscriptionConfirmedEmail({ name: userRecord[0].name || "there", plan: "pro" }),
            }).catch((err) => {
              logger.error("Failed to send subscription email", {
                error: err instanceof Error ? err.message : "Unknown",
              });
            });
          }
        }
        break;
      }

      case "subscription_cancelled":
      case "subscription_expired": {
        const customerId = event.data?.attributes?.customer_id;
        const cancelUserId = customData.user_id;
        const cancelEndsAt = event.data?.attributes?.ends_at;

        if (!customerId && !cancelUserId) {
          logger.error("No customer_id or user_id in cancellation event", { eventName });
          return NextResponse.json(
            { error: "Missing customer_id and user_id" },
            { status: 400 }
          );
        }

        // Use ends_at from LemonSqueezy to honor remaining paid period
        const actualEndDate = cancelEndsAt ? new Date(cancelEndsAt) : new Date();
        const shouldDowngradeNow = actualEndDate <= new Date();

        const updateData = {
          subscriptionTier: shouldDowngradeNow ? "free" as const : "pro" as const,
          subscriptionEndsAt: actualEndDate,
        };

        try {
          // Try by customer_id first, fallback to user_id from custom_data
          let result: { id: string }[] = [];

          if (customerId) {
            result = await db
              .update(userProfiles)
              .set(updateData)
              .where(eq(userProfiles.lemonsqueezyCustomerId, String(customerId)))
              .returning({ id: userProfiles.id });
          }

          // Fallback: if customer_id lookup matched nothing, try user_id
          if (result.length === 0 && cancelUserId) {
            logger.warn("customer_id lookup failed, falling back to user_id", {
              eventName,
              customerId,
              cancelUserId,
            });
            result = await db
              .update(userProfiles)
              .set(updateData)
              .where(eq(userProfiles.id, cancelUserId))
              .returning({ id: userProfiles.id });
          }

          if (result.length === 0) {
            logger.error(
              "Subscription cancellation matched zero users — neither customer_id nor user_id found",
              { eventName, customerId: String(customerId), cancelUserId }
            );
          }
        } catch (error) {
          logger.error("Failed to downgrade user", {
            error: error instanceof Error ? error.message : "Unknown",
            customerId,
          });
          return NextResponse.json(
            { error: "Database update failed" },
            { status: 500 }
          );
        }

        logger.info("Subscription cancelled/expired", { eventName, customerId });
        break;
      }

      default:
        logger.warn("Unhandled webhook event", { eventName });
    }

    // Mark as processed to prevent replay
    if (webhookId) {
      await markProcessed(webhookId);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    logger.error("Webhook processing error", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
