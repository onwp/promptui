import { headers } from "next/headers";
import { eq, sql } from "drizzle-orm";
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

  // Self-healing profile upsert + fetch in a single DB round-trip (CTE)
  const result = await db.execute<{
    id: string
    display_name: string | null
    avatar_url: string | null
    subscription_tier: string | null
    subscription_ends_at: Date | null
  }>(sql`
    WITH ensure_profile AS (
      INSERT INTO user_profiles (id, display_name, avatar_url)
      VALUES (${user.id}, ${user.name || null}, ${user.image || null})
      ON CONFLICT (id) DO NOTHING
    )
    SELECT * FROM user_profiles WHERE id = ${user.id} LIMIT 1
  `);

  const profile = result.rows[0];
  const tier = profile?.subscription_tier;
  const isPro =
    (tier === "pro" || tier === "max") &&
    (!profile?.subscription_ends_at ||
      new Date(profile.subscription_ends_at) > new Date());

  return {
    email: user.email,
    avatarUrl: profile?.avatar_url || user.image || undefined,
    displayName: profile?.display_name || user.name || undefined,
    isPro,
  };
}
