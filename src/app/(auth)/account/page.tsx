import { Metadata } from "next";
import { eq, count } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { userProfiles, savedScreens, collections } from "@/db/schema";
import { Header } from "@/components/layout";
import { getHeaderUser, getUser } from "@/lib/auth/server";
import { AccountActions } from "./account-actions";

export const metadata: Metadata = {
  title: "Account Settings",
  description: "Manage your PromptUI account settings and subscription.",
};

export default async function AccountPage() {
  const headerUser = await getHeaderUser();
  const user = await getUser();

  if (!user) {
    redirect("/auth/login?callbackUrl=/account");
  }

  // Fetch full profile
  const profileResult = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.id, user.id))
    .limit(1);

  const profile = profileResult[0];

  // Fetch stats
  const [savedCount, collectionCount] = await Promise.all([
    db
      .select({ count: count() })
      .from(savedScreens)
      .where(eq(savedScreens.userId, user.id)),
    db
      .select({ count: count() })
      .from(collections)
      .where(eq(collections.userId, user.id)),
  ]);

  const tier = profile?.subscriptionTier
  const isPro =
    (tier === "pro" || tier === "max") &&
    (!profile?.subscriptionEndsAt ||
      new Date(profile.subscriptionEndsAt) > new Date());

  return (
    <div className="min-h-screen bg-background">
      <Header user={headerUser} />
      <div className="app-container py-8 max-w-2xl">
        <h1 className="text-2xl font-bold mb-8">Account Settings</h1>

        {/* Profile Section */}
        <section className="rounded-xl border bg-card p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">Profile</h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Email</span>
              <span className="text-sm">{user.email}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Display Name</span>
              <span className="text-sm">{profile?.displayName || "Not set"}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Member Since</span>
              <span className="text-sm">
                {profile?.createdAt
                  ? new Date(profile.createdAt).toLocaleDateString()
                  : "Unknown"}
              </span>
            </div>
          </div>
        </section>

        {/* Subscription Section */}
        <section className="rounded-xl border bg-card p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">Subscription</h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Plan</span>
              <span className={`text-sm font-medium ${isPro ? "text-blue-500" : ""}`}>
                {isPro ? "Pro" : "Free"}
              </span>
            </div>
            {isPro && profile?.subscriptionEndsAt && (
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Renews</span>
                <span className="text-sm">
                  {new Date(profile.subscriptionEndsAt).toLocaleDateString()}
                </span>
              </div>
            )}
          </div>
          <AccountActions
            isPro={isPro}
            customerId={profile?.lemonsqueezyCustomerId || null}
          />
        </section>

        {/* Usage Stats */}
        <section className="rounded-xl border bg-card p-6">
          <h2 className="text-lg font-semibold mb-4">Usage</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg bg-secondary p-4 text-center">
              <p className="text-2xl font-bold">
                {Number(savedCount[0]?.count ?? 0)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">Saved Screens</p>
              {!isPro && (
                <p className="text-xs text-muted-foreground">/ 50 limit</p>
              )}
            </div>
            <div className="rounded-lg bg-secondary p-4 text-center">
              <p className="text-2xl font-bold">
                {Number(collectionCount[0]?.count ?? 0)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">Collections</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
