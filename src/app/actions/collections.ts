"use server";

import { revalidatePath } from "next/cache";
import { eq, and, sql } from "drizzle-orm";
import { db } from "@/db";
import { collections } from "@/db/schema";
import { getUser } from "@/lib/auth/server";
import {
  createCollectionSchema,
  updateCollectionSchema,
  addToCollectionSchema,
  removeFromCollectionSchema,
} from "@/lib/validations/collections";
import { rateLimit } from "@/lib/rate-limit";
import { MAX_COLLECTIONS_PER_USER, MAX_SCREENS_PER_COLLECTION } from "@/lib/constants";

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

  // Atomic: only insert if count is below limit (prevents concurrent requests exceeding quota)
  try {
    const result = await db.execute<{ id: string; name: string; description: string | null }>(sql`
      INSERT INTO collections (id, user_id, name, description, created_at)
      SELECT gen_random_uuid(), ${user.id}, ${validation.data.name}, ${validation.data.description || null}, NOW()
      WHERE (SELECT COUNT(*) FROM collections WHERE user_id = ${user.id}) < ${MAX_COLLECTIONS_PER_USER}
      RETURNING id, name, description
    `);

    if (result.rowCount === 0) {
      return { error: `You've reached the maximum number of collections (${MAX_COLLECTIONS_PER_USER})` };
    }

    revalidatePath("/saved");
    return { data: result.rows[0] };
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
    const result = await db
      .update(collections)
      .set(setData)
      .where(
        and(eq(collections.id, collectionId), eq(collections.userId, user.id))
      );
    if (result.rowCount === 0) {
      return { error: "Collection not found or access denied" };
    }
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
    const result = await db
      .delete(collections)
      .where(
        and(eq(collections.id, collectionId), eq(collections.userId, user.id))
      );
    if (result.rowCount === 0) {
      return { error: "Collection not found or access denied" };
    }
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

  // Atomic: verify ownership, check count limit, and insert in a single query
  try {
    const result = await db.execute(sql`
      INSERT INTO collection_screens (collection_id, screen_id, added_at)
      SELECT ${collectionId}, ${screenId}, NOW()
      WHERE EXISTS (SELECT 1 FROM collections WHERE id = ${collectionId} AND user_id = ${user.id})
        AND (SELECT COUNT(*) FROM collection_screens WHERE collection_id = ${collectionId}) < ${MAX_SCREENS_PER_COLLECTION}
      ON CONFLICT (collection_id, screen_id) DO NOTHING
    `);

    if (result.rowCount === 0) {
      // Distinguish between "not found" and "full/duplicate"
      const owns = await db
        .select({ id: collections.id })
        .from(collections)
        .where(and(eq(collections.id, collectionId), eq(collections.userId, user.id)))
        .limit(1);
      if (owns.length === 0) {
        return { error: "Collection not found" };
      }
      return { error: `Collection is full (max ${MAX_SCREENS_PER_COLLECTION} screens) or screen already added` };
    }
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

  // Atomic: verify ownership and delete in a single query
  try {
    const result = await db.execute(sql`
      DELETE FROM collection_screens
      WHERE collection_id = ${collectionId}
        AND screen_id = ${screenId}
        AND EXISTS (SELECT 1 FROM collections WHERE id = ${collectionId} AND user_id = ${user.id})
    `);

    if (result.rowCount === 0) {
      const owns = await db
        .select({ id: collections.id })
        .from(collections)
        .where(and(eq(collections.id, collectionId), eq(collections.userId, user.id)))
        .limit(1);
      if (owns.length === 0) {
        return { error: "Collection not found or you do not have permission" };
      }
      // Screen wasn't in collection — still success (idempotent)
    }
  } catch {
    return { error: "Failed to remove from collection" };
  }

  revalidatePath("/saved");
  return { success: true };
}
