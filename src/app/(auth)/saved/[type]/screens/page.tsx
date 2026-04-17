import { Metadata } from "next";
import { redirect } from "next/navigation";
import { eq, and, inArray } from "drizzle-orm";
import { db } from "@/db";
import { savedScreens, screens, apps } from "@/db/schema";
import { Header } from "@/components/layout";
import { ScreenGrid } from "@/components/screens";
import { getHeaderUser, getUser } from "@/lib/auth/server";
import { validatePlatform } from "@/lib/utils";
import type { Screen, Platform } from "@/types";

// Note: (auth)/layout.tsx already redirects unauthenticated users to /auth/login.
// The getUser() call here is still needed to get the user ID for the saved screens query.

interface SavedScreensPageProps {
  params: Promise<{
    type: "mobile" | "web";
  }>;
}

export async function generateMetadata({
  params,
}: SavedScreensPageProps): Promise<Metadata> {
  const { type } = await params;
  return {
    title: `Saved ${type === "mobile" ? "Mobile" : "Web"} Screens`,
    description: `Your saved ${type} screen designs.`,
  };
}

export default async function SavedScreensPage({
  params,
}: SavedScreensPageProps) {
  const { type } = await params;
  if (type !== "mobile" && type !== "web") {
    redirect("/saved/mobile/screens");
  }
  const headerUser = await getHeaderUser();
  const user = await getUser();
  if (!user) {
    redirect("/auth/login?callbackUrl=/saved/" + type + "/screens");
  }

  const platformFilter: Platform = type === "web" ? "web" : "ios";

  let userScreens: Screen[] = [];

  // Fetch saved screen IDs for this user
  const saved = await db
    .select({ screenId: savedScreens.screenId })
    .from(savedScreens)
    .where(eq(savedScreens.userId, user.id))
    .limit(500);

  if (saved.length > 0) {
    const screenIds = saved.map((s) => s.screenId);

    // Fetch screen details with app info, filtered by platform
    const results = await db
      .select({
        screen: screens,
        appName: apps.name,
        appSlug: apps.slug,
        appPlatform: apps.platform,
        appIconUrl: apps.iconUrl,
      })
      .from(screens)
      .innerJoin(apps, eq(screens.appId, apps.id))
      .where(
        and(
          inArray(screens.id, screenIds),
          eq(apps.platform, platformFilter)
        )
      )
      .limit(100);

    userScreens = results.map((r) => ({
      id: r.screen.id,
      appId: r.screen.appId,
      imageUrl: r.screen.imageUrl,
      thumbnailUrl: r.screen.thumbnailUrl || r.screen.imageUrl,
      blurDataUrl: r.screen.blurDataUrl || undefined,
      isHighlight: r.screen.isHighlight || false,
      patterns: [],
      elements: [],
      app: {
        id: r.screen.appId,
        name: r.appName,
        slug: r.appSlug,
        platform: validatePlatform(r.appPlatform),
        tagline: null,
        iconUrl: r.appIconUrl,
        rating: 0,
        ratingCount: 0,
        isNew: false,
      },
    }));
  }

  return (
    <div className="min-h-screen bg-background">
      <Header user={headerUser} />
      <div className="app-container py-8">
        <h1 className="text-2xl font-bold mb-6">
          Saved {type === "mobile" ? "Mobile" : "Web"} Screens
        </h1>

        {userScreens.length > 0 ? (
          <ScreenGrid
            screens={userScreens}
            isLoading={false}
            platform={platformFilter}
            savedScreenIds={userScreens.map((s) => s.id)}
          />
        ) : (
          <div className="rounded-xl bg-secondary p-12 text-center">
            <p className="text-muted-foreground">
              No saved screens yet. Browse apps to save your favorites.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
