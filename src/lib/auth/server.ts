import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { auth } from "./index";
import { db } from "@/db";
import { userProfiles } from "@/db/schema";
import { checkIsPro } from "@/lib/subscription";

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

  const profileResult = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.id, user.id))
    .limit(1);

  const profile = profileResult[0];

  return {
    email: user.email,
    avatarUrl: profile?.avatarUrl || user.image || undefined,
    displayName: profile?.displayName || user.name || undefined,
    isPro: checkIsPro(profile),
  };
}
