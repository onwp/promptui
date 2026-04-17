import { cache } from "react";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { auth } from "./index";
import { db } from "@/db";
import { userProfiles, type UserProfile } from "@/db/schema";
import { checkIsPro } from "@/lib/subscription";

// React.cache() deduplicates the session lookup across a single server request,
// so multiple server components can call getUser()/getHeaderUser() without
// hitting better-auth's internal DB session check more than once.
export const getSession = cache(async () => {
  const headersList = await headers();
  return auth.api.getSession({ headers: headersList });
});

export async function getUser() {
  const session = await getSession();
  return session?.user ?? null;
}

/** Request-scoped profile fetch. Safe to call from multiple components. */
export const getUserProfile = cache(
  async (userId: string): Promise<UserProfile | undefined> => {
    const rows = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.id, userId))
      .limit(1);
    return rows[0];
  }
);

/**
 * Returns user data shaped for the Header component, including profile info
 * and subscription status. Dedup'd by React.cache so multiple Header mounts
 * per request share one DB round trip.
 */
export async function getHeaderUser() {
  const session = await getSession();
  const user = session?.user;
  if (!user) return null;

  const profile = await getUserProfile(user.id);

  return {
    email: user.email,
    avatarUrl: profile?.avatarUrl || user.image || undefined,
    displayName: profile?.displayName || user.name || undefined,
    isPro: checkIsPro(profile),
  };
}
