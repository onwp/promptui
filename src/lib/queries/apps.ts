import { cache } from "react";
import { eq, desc, inArray, and, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  apps as appsTable,
  appCategories,
  screens as screensTable,
} from "@/db/schema";
import { validatePlatform } from "@/lib/utils";
import type { Platform, App } from "@/types";

/**
 * Request-scoped cached app lookup by slug.
 * Shared between generateMetadata and the page component to avoid duplicate DB queries.
 * React.cache() deduplicates within a single server request.
 */
export const getAppBySlug = cache(async (slug: string) => {
  const result = await db
    .select()
    .from(appsTable)
    .where(eq(appsTable.slug, slug))
    .limit(1);
  return result[0] || null;
});

const VALID_SORTS: readonly string[] = ["latest", "popular", "top"];

interface FetchAppsOptions {
  platform: Platform;
  sort: string;
  limit: number;
  offset?: number;
  category?: string;
}

/**
 * Shared app-fetching logic used by both the SSR page and server action.
 * Fetches apps with their categories and preview images.
 */
export async function fetchAppsWithMeta({
  platform,
  sort,
  limit,
  offset = 0,
  category,
}: FetchAppsOptions): Promise<App[]> {
  // Validate sort
  if (!VALID_SORTS.includes(sort)) {
    sort = "latest";
  }

  // Clamp limit and offset to prevent abuse
  limit = Math.min(Math.max(limit, 1), 100);
  offset = Math.max(offset, 0);

  const orderBy =
    sort === "popular" || sort === "top"
      ? desc(appsTable.ratingCount)
      : desc(appsTable.createdAt);

  // If category filter, get matching app IDs first
  let filteredAppIds: string[] | null = null;
  if (category) {
    const matchingApps = await db
      .select({ appId: appCategories.appId })
      .from(appCategories)
      .innerJoin(appsTable, eq(appCategories.appId, appsTable.id))
      .where(
        and(
          eq(appCategories.category, category),
          eq(appsTable.platform, platform)
        )
      );
    filteredAppIds = matchingApps.map((a) => a.appId);
    if (filteredAppIds.length === 0) return [];
  }

  // Fetch apps
  const dbApps = await db
    .select()
    .from(appsTable)
    .where(
      filteredAppIds
        ? and(
            eq(appsTable.platform, platform),
            inArray(appsTable.id, filteredAppIds)
          )
        : eq(appsTable.platform, platform)
    )
    .orderBy(orderBy)
    .limit(limit)
    .offset(offset);

  if (dbApps.length === 0) return [];

  const appIds = dbApps.map((app) => app.id);

  // Fetch categories in one query
  const allCategories = await db
    .select({
      appId: appCategories.appId,
      category: appCategories.category,
    })
    .from(appCategories)
    .where(inArray(appCategories.appId, appIds));

  const categoriesByAppId = new Map<string, string[]>();
  for (const cat of allCategories) {
    const existing = categoriesByAppId.get(cat.appId) || [];
    existing.push(cat.category);
    categoriesByAppId.set(cat.appId, existing);
  }

  // Fetch preview screens (prefer highlight; fall back to any) and screen counts in parallel.
  // DISTINCT ON picks a single row per app; ordering by isHighlight DESC prefers highlights.
  const [previewScreens, screenCountsResult] = await Promise.all([
    db.execute<{ app_id: string; image_url: string }>(sql`
      SELECT DISTINCT ON (app_id) app_id, image_url
      FROM screens
      WHERE app_id = ANY(${appIds})
      ORDER BY app_id, is_highlight DESC NULLS LAST, upload_date ASC NULLS LAST
    `),
    db
      .select({
        appId: screensTable.appId,
        count: sql<number>`count(*)::int`,
      })
      .from(screensTable)
      .where(inArray(screensTable.appId, appIds))
      .groupBy(screensTable.appId),
  ]);

  const previewByAppId = new Map<string, string>();
  for (const row of previewScreens.rows) {
    previewByAppId.set(row.app_id, row.image_url);
  }

  const screensCountByAppId = new Map<string, number>();
  for (const row of screenCountsResult) {
    screensCountByAppId.set(row.appId, row.count);
  }

  // Map to App type
  return dbApps.map((app) => ({
    id: app.id,
    name: app.name,
    slug: app.slug,
    platform: validatePlatform(app.platform),
    tagline: app.tagline || "",
    iconUrl: app.iconUrl || "",
    rating: parseFloat(app.rating || "0"),
    ratingCount: app.ratingCount || 0,
    isNew: app.isNew || false,
    categories: categoriesByAppId.get(app.id) || [],
    screensCount: screensCountByAppId.get(app.id) || 0,
    previewUrl: previewByAppId.get(app.id),
  }));
}
