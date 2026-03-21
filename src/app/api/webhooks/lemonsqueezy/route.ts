import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userProfiles, user } from "@/db/schema";
import { logger } from "@/lib/logger";
import { env } from "@/lib/env";
import { sendEmail, SubscriptionConfirmedEmail } from "@/lib/email";
import type { SubscriptionTier } from "@/types/database";

// In-memory dedup set for webhook replay protection (capped to prevent memory leak).
// For multi-instance production, replace with a DB table or Redis key.
const MAX_DEDUP_ENTRIES = 5_000
const globalForWebhooks = globalThis as unknown as { processedWebhookIds?: Set<string> }
const processedWebhookIds = globalForWebhooks.processedWebhookIds ??= new Set<string>()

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

    const event = JSON.parse(payload);
    const eventName = event.meta?.event_name;
    const webhookId = event.meta?.webhook_id;

    // Guard against duplicate webhook delivery (LemonSqueezy retries on timeout)
    if (webhookId && processedWebhookIds.has(webhookId)) {
      logger.info("Duplicate webhook skipped", { webhookId, eventName });
      return NextResponse.json({ received: true });
    }

    const customData = event.meta?.custom_data || {};
    const userId = customData.user_id;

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

        // Map LS status to subscription tier — keep access for active, trial, and grace period
        const tier: SubscriptionTier = (status === "active" || status === "on_trial" || status === "past_due")
          ? "pro"
          : "free";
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

    // Mark as processed to prevent replay (evict oldest when cap reached)
    if (webhookId) {
      if (processedWebhookIds.size >= MAX_DEDUP_ENTRIES) {
        const oldest = processedWebhookIds.values().next().value
        if (oldest) processedWebhookIds.delete(oldest)
      }
      processedWebhookIds.add(webhookId)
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
