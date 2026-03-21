import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { auth } from "./index";
import { db } from "@/db";
import { userProfiles } from "@/db/schema";

export async function getSession() {
  const headersList = await headers();
  return auth.api.getSession({
    headers: headersList,
  });
}

export async function getUser() {
  const session = await getSession();
  return session?.user ?? null;
}

/**
 * Returns user data shaped for the Header component,
 * including profile info and subscription status.
 */
export async function getHeaderUser() {
  const session = await getSession();
  const user = session?.user;
  if (!user) return null;

  // Ensure profile exists (self-healing if databaseHooks.user.create.after failed)
  await db
    .insert(userProfiles)
    .values({
      id: user.id,
      displayName: user.name || null,
      avatarUrl: user.image || null,
    })
    .onConflictDoNothing();

  const profile = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.id, user.id))
    .limit(1);

  const tier = profile[0]?.subscriptionTier
  const isPro =
    (tier === "pro" || tier === "max") &&
    (!profile[0]?.subscriptionEndsAt ||
      new Date(profile[0].subscriptionEndsAt) > new Date());

  return {
    email: user.email,
    avatarUrl: profile[0]?.avatarUrl || user.image || undefined,
    displayName: profile[0]?.displayName || user.name || undefined,
    isPro,
  };
}
