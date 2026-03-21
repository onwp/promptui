"use server";

import { revalidatePath } from "next/cache";
import { eq, and, count } from "drizzle-orm";
import { db } from "@/db";
import { collections, collectionScreens } from "@/db/schema";
import { getUser } from "@/lib/auth/server";
import {
  createCollectionSchema,
  updateCollectionSchema,
  addToCollectionSchema,
  removeFromCollectionSchema,
} from "@/lib/validations/collections";
import { rateLimit } from "@/lib/rate-limit";

export async function createCollection(name: string, description?: string) {
  const validation = createCollectionSchema.safeParse({ name, description });
  if (!validation.success) {
    return { error: validation.error.issues[0]?.message || "Invalid input" };
  }

  const user = await getUser();

  if (!user) {
    return { error: "You must be logged in" };
  }

  const rl = await rateLimit(`collection:${user.id}`, { maxRequests: 15, windowMs: 60_000 });
  if (!rl.allowed) {
    return { error: "Too many requests. Please try again later." };
  }

  // Enforce per-user collection limit
  const MAX_COLLECTIONS_PER_USER = 100;
  const collectionCount = await db
    .select({ count: count() })
    .from(collections)
    .where(eq(collections.userId, user.id));

  if (Number(collectionCount[0]?.count ?? 0) >= MAX_COLLECTIONS_PER_USER) {
    return { error: "You've reached the maximum number of collections (100)" };
  }

  try {
    const result = await db
      .insert(collections)
      .values({
        userId: user.id,
        name: validation.data.name,
        description: validation.data.description || null,
      })
      .returning();

    revalidatePath("/saved");
    return { data: result[0] };
  } catch {
    return { error: "Failed to create collection" };
  }
}

export async function updateCollection(
  collectionId: string,
  updates: { name?: string; description?: string; isPublic?: boolean }
) {
  const validation = updateCollectionSchema.safeParse({
    id: collectionId,
    ...updates,
  });
  if (!validation.success) {
    return { error: validation.error.issues[0]?.message || "Invalid input" };
  }

  const user = await getUser();

  if (!user) {
    return { error: "You must be logged in" };
  }

  const rl = await rateLimit(`collection:${user.id}`, { maxRequests: 15, windowMs: 60_000 });
  if (!rl.allowed) {
    return { error: "Too many requests. Please try again later." };
  }

  // Only include fields that were explicitly provided to avoid clearing existing values
  const setData: Partial<{ name: string; description: string | null; isPublic: boolean }> = {};
  if (validation.data.name !== undefined) setData.name = validation.data.name;
  if (validation.data.description !== undefined) setData.description = validation.data.description;
  if (validation.data.isPublic !== undefined) setData.isPublic = validation.data.isPublic;

  if (Object.keys(setData).length === 0) {
    return { error: "No fields to update" };
  }

  try {
    await db
      .update(collections)
      .set(setData)
      .where(
        and(eq(collections.id, collectionId), eq(collections.userId, user.id))
      );
  } catch {
    return { error: "Failed to update collection" };
  }

  revalidatePath("/saved");
  return { success: true };
}

export async function deleteCollection(collectionId: string) {
  const validation = updateCollectionSchema
    .pick({ id: true })
    .safeParse({ id: collectionId });
  if (!validation.success) {
    return {
      error: validation.error.issues[0]?.message || "Invalid collection ID",
    };
  }

  const user = await getUser();

  if (!user) {
    return { error: "You must be logged in" };
  }

  const rl = await rateLimit(`collection:${user.id}`, { maxRequests: 15, windowMs: 60_000 });
  if (!rl.allowed) {
    return { error: "Too many requests. Please try again later." };
  }

  try {
    await db
      .delete(collections)
      .where(
        and(eq(collections.id, collectionId), eq(collections.userId, user.id))
      );
  } catch {
    return { error: "Failed to delete collection" };
  }

  revalidatePath("/saved");
  return { success: true };
}

export async function addToCollection(collectionId: string, screenId: string) {
  const validation = addToCollectionSchema.safeParse({ collectionId, screenId });
  if (!validation.success) {
    return { error: validation.error.issues[0]?.message || "Invalid input" };
  }

  const user = await getUser();

  if (!user) {
    return { error: "You must be logged in" };
  }

  const rl = await rateLimit(`collection:${user.id}`, { maxRequests: 30, windowMs: 60_000 });
  if (!rl.allowed) {
    return { error: "Too many requests. Please try again later." };
  }

  // Verify user owns collection
  const collection = await db
    .select()
    .from(collections)
    .where(
      and(eq(collections.id, collectionId), eq(collections.userId, user.id))
    )
    .limit(1);

  if (collection.length === 0) {
    return { error: "Collection not found" };
  }

  // Enforce per-collection screen limit to prevent unbounded growth
  const MAX_SCREENS_PER_COLLECTION = 500;
  const screenCount = await db
    .select({ count: count() })
    .from(collectionScreens)
    .where(eq(collectionScreens.collectionId, collectionId));

  if (Number(screenCount[0]?.count ?? 0) >= MAX_SCREENS_PER_COLLECTION) {
    return { error: "Collection is full (max 500 screens)" };
  }

  try {
    await db.insert(collectionScreens).values({
      collectionId,
      screenId,
    });
  } catch {
    return { error: "Failed to add to collection" };
  }

  revalidatePath("/saved");
  return { success: true };
}

export async function removeFromCollection(
  collectionId: string,
  screenId: string
) {
  const validation = removeFromCollectionSchema.safeParse({
    collectionId,
    screenId,
  });
  if (!validation.success) {
    return { error: validation.error.issues[0]?.message || "Invalid input" };
  }

  const user = await getUser();

  if (!user) {
    return { error: "You must be logged in" };
  }

  const rl = await rateLimit(`collection:${user.id}`, { maxRequests: 30, windowMs: 60_000 });
  if (!rl.allowed) {
    return { error: "Too many requests. Please try again later." };
  }

  // Verify user owns collection before allowing removal
  const collection = await db
    .select()
    .from(collections)
    .where(
      and(eq(collections.id, collectionId), eq(collections.userId, user.id))
    )
    .limit(1);

  if (collection.length === 0) {
    return { error: "Collection not found or you do not have permission" };
  }

  try {
    await db
      .delete(collectionScreens)
      .where(
        and(
          eq(collectionScreens.collectionId, collectionId),
          eq(collectionScreens.screenId, screenId)
        )
      );
  } catch {
    return { error: "Failed to remove from collection" };
  }

  revalidatePath("/saved");
  return { success: true };
}
