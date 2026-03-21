"use server";

import { revalidatePath } from "next/cache";
import { eq, and, count, sql } from "drizzle-orm";
import { db } from "@/db";
import { savedScreens, userProfiles, appRatings, promptRatings } from "@/db/schema";
import { getUser } from "@/lib/auth/server";
import {
  saveScreenSchema,
  rateAppSchema,
  ratePromptSchema,
} from "@/lib/validations/screens";
import { rateLimit } from "@/lib/rate-limit";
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

  // Check if already saved
  const existing = await db
    .select()
    .from(savedScreens)
    .where(
      and(
        eq(savedScreens.userId, user.id),
        eq(savedScreens.screenId, screenId)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    return { error: "Screen already saved" };
  }

  // Check save limit for free users
  const profile = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.id, user.id))
    .limit(1);

  if (profile[0]?.subscriptionTier === "free") {
    const savedCount = await db
      .select({ count: count() })
      .from(savedScreens)
      .where(eq(savedScreens.userId, user.id));

    if (Number(savedCount[0]?.count ?? 0) >= FREE_SAVES_LIMIT) {
      return {
        error:
          `Free users can save up to ${FREE_SAVES_LIMIT} screens. Upgrade to Pro for unlimited saves.`,
      };
    }
  }

  try {
    await db.insert(savedScreens).values({
      userId: user.id,
      screenId,
    });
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
    await db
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

    // Atomically recalculate and update app aggregate rating in a single statement
    await db.execute(sql`
      UPDATE apps SET
        rating = COALESCE((SELECT ROUND(AVG(rating)::numeric, 1)::text FROM app_ratings WHERE app_id = ${appId}), '0'),
        rating_count = COALESCE((SELECT COUNT(*)::int FROM app_ratings WHERE app_id = ${appId}), 0)
      WHERE id = ${appId}
    `)
  } catch {
    return { error: "Failed to rate app" };
  }

  revalidatePath("/apps");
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
    await db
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
  } catch {
    return { error: "Failed to rate prompt" };
  }

  return { success: true };
}
