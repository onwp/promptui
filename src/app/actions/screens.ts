"use server";

import { revalidatePath } from "next/cache";
import { eq, and, sql } from "drizzle-orm";
import { db } from "@/db";
import { savedScreens, userProfiles, appRatings, promptRatings } from "@/db/schema";
import { getUser } from "@/lib/auth/server";
import {
  saveScreenSchema,
  rateAppSchema,
  ratePromptSchema,
} from "@/lib/validations/screens";
import { rateLimit } from "@/lib/rate-limit";
import { checkIsPro } from "@/lib/subscription";
import { FREE_SAVES_LIMIT } from "@/lib/constants";

export async function saveScreen(screenId: string) {
  const validation = saveScreenSchema.safeParse({ screenId });
  if (!validation.success) {
    return { error: validation.error.issues[0]?.message || "Invalid screen ID" };
  }

  const user = await getUser();

  if (!user) {
    return { error: "You must be logged in to save screens" };
  }

  const rl = await rateLimit(`save:${user.id}`, { maxRequests: 30, windowMs: 60_000 });
  if (!rl.allowed) {
    return { error: "Too many requests. Please try again later." };
  }

  // Check save limit for free users using atomic INSERT...SELECT to prevent TOCTOU races
  // Pro users use onConflictDoNothing to handle concurrent duplicate saves gracefully
  const profile = await db
    .select({ subscriptionTier: userProfiles.subscriptionTier, subscriptionEndsAt: userProfiles.subscriptionEndsAt })
    .from(userProfiles)
    .where(eq(userProfiles.id, user.id))
    .limit(1);

  const isFreeUser = !checkIsPro(profile[0]);

  try {
    if (isFreeUser) {
      // Atomic: insert only if under quota AND not already saved.
      // Run both INSERT and the dedup lookup in one round trip to distinguish
      // the "already saved" outcome from the "quota exceeded" outcome without
      // a TOCTOU window.
      const result = await db.execute<{ already_saved: boolean | null }>(sql`
        WITH attempt AS (
          INSERT INTO saved_screens (id, user_id, screen_id, saved_at)
          SELECT gen_random_uuid(), ${user.id}, ${screenId}, NOW()
          WHERE (SELECT COUNT(*) FROM saved_screens WHERE user_id = ${user.id}) < ${FREE_SAVES_LIMIT}
          ON CONFLICT (user_id, screen_id) DO NOTHING
          RETURNING 1
        )
        SELECT
          CASE
            WHEN EXISTS (SELECT 1 FROM attempt) THEN false
            WHEN EXISTS (
              SELECT 1 FROM saved_screens WHERE user_id = ${user.id} AND screen_id = ${screenId}
            ) THEN true
            ELSE NULL
          END AS already_saved
      `);
      const alreadySaved = result.rows[0]?.already_saved;
      if (alreadySaved === true) {
        return { error: "Screen already saved" };
      }
      if (alreadySaved === null || alreadySaved === undefined) {
        return {
          error: `Free users can save up to ${FREE_SAVES_LIMIT} screens. Upgrade to Pro for unlimited saves.`,
        };
      }
    } else {
      const result = await db.insert(savedScreens).values({
        userId: user.id,
        screenId,
      }).onConflictDoNothing();
      if (result.rowCount === 0) {
        return { error: "Screen already saved" };
      }
    }
  } catch {
    return { error: "Failed to save screen" };
  }

  revalidatePath("/saved");
  return { success: true };
}

export async function unsaveScreen(screenId: string) {
  const validation = saveScreenSchema.safeParse({ screenId });
  if (!validation.success) {
    return { error: validation.error.issues[0]?.message || "Invalid screen ID" };
  }

  const user = await getUser();

  if (!user) {
    return { error: "You must be logged in" };
  }

  const rl = await rateLimit(`unsave:${user.id}`, { maxRequests: 30, windowMs: 60_000 });
  if (!rl.allowed) {
    return { error: "Too many requests. Please try again later." };
  }

  try {
    await db
      .delete(savedScreens)
      .where(
        and(
          eq(savedScreens.userId, user.id),
          eq(savedScreens.screenId, screenId)
        )
      );
  } catch {
    return { error: "Failed to unsave screen" };
  }

  revalidatePath("/saved");
  return { success: true };
}

export async function rateApp(appId: string, rating: number) {
  const validation = rateAppSchema.safeParse({ appId, rating });
  if (!validation.success) {
    return { error: validation.error.issues[0]?.message || "Invalid input" };
  }

  const user = await getUser();

  if (!user) {
    return { error: "You must be logged in to rate apps" };
  }

  const rl = await rateLimit(`rate-app:${user.id}`, { maxRequests: 20, windowMs: 60_000 });
  if (!rl.allowed) {
    return { error: "Too many requests. Please try again later." };
  }

  try {
    await db.transaction(async (tx) => {
      await tx
        .insert(appRatings)
        .values({
          userId: user.id,
          appId,
          rating,
        })
        .onConflictDoUpdate({
          target: [appRatings.userId, appRatings.appId],
          set: { rating },
        });

      await tx.execute(sql`
        UPDATE apps SET
          rating = COALESCE((SELECT ROUND(AVG(rating)::numeric, 2) FROM app_ratings WHERE app_id = ${appId}), 0),
          rating_count = COALESCE((SELECT COUNT(*)::int FROM app_ratings WHERE app_id = ${appId}), 0)
        WHERE id = ${appId}
      `);
    });
  } catch {
    return { error: "Failed to rate app" };
  }

  revalidatePath("/discover", "layout");
  revalidatePath("/apps", "layout");
  return { success: true };
}

export async function ratePrompt(promptId: string, isPositive: boolean) {
  const validation = ratePromptSchema.safeParse({ promptId, isPositive });
  if (!validation.success) {
    return { error: validation.error.issues[0]?.message || "Invalid input" };
  }

  const user = await getUser();

  if (!user) {
    return { error: "You must be logged in to rate prompts" };
  }

  const rl = await rateLimit(`rate-prompt:${user.id}`, { maxRequests: 20, windowMs: 60_000 });
  if (!rl.allowed) {
    return { error: "Too many requests. Please try again later." };
  }

  try {
    await db.transaction(async (tx) => {
      await tx
        .insert(promptRatings)
        .values({
          userId: user.id,
          promptId,
          isPositive,
        })
        .onConflictDoUpdate({
          target: [promptRatings.userId, promptRatings.promptId],
          set: { isPositive },
        });

      await tx.execute(sql`
        UPDATE prompts SET
          positive_votes = COALESCE((SELECT COUNT(*)::int FROM prompt_ratings WHERE prompt_id = ${promptId} AND is_positive = true), 0),
          negative_votes = COALESCE((SELECT COUNT(*)::int FROM prompt_ratings WHERE prompt_id = ${promptId} AND is_positive = false), 0)
        WHERE id = ${promptId}
      `);
    });
  } catch {
    return { error: "Failed to rate prompt" };
  }

  return { success: true };
}
