import { eq, and, ilike, inArray, desc, sql } from 'drizzle-orm'
import { db } from '@/db'
import {
  apps as appsTable,
  appCategories,
  screens as screensTable,
  screenPatterns,
  screenElements,
} from '@/db/schema'
import { MAX_SEARCH_FILTER_ITEMS } from '@/lib/constants'
import { validatePlatform } from '@/lib/utils'
import type { Platform, App } from '@/types'

export interface SearchAppsOptions {
  platform: Platform
  query?: string
  categories?: string[]
  patterns?: string[]
  elements?: string[]
  limit?: number
  offset?: number
}

/**
 * Shared search/filter logic for apps.
 * Used by the search page (SSR), search server action (pagination),
 * and discover page (inline search).
 */
export async function searchApps({
  platform,
  query,
  categories,
  patterns,
  elements,
  limit = 24,
  offset = 0,
}: SearchAppsOptions): Promise<App[]> {
  // Clamp limits
  limit = Math.min(Math.max(limit, 1), 100)
  offset = Math.max(offset, 0)

  // Clamp filter array lengths to prevent DoS via massive IN clauses
  if (patterns) patterns = patterns.slice(0, MAX_SEARCH_FILTER_ITEMS)
  if (elements) elements = elements.slice(0, MAX_SEARCH_FILTER_ITEMS)
  if (categories) categories = categories.slice(0, MAX_SEARCH_FILTER_ITEMS)

  // Run all filter queries in parallel, then intersect results
  const filterPromises: Promise<Set<string>>[] = []

  if (patterns && patterns.length > 0) {
    filterPromises.push(
      db
        .select({ appId: screensTable.appId })
        .from(screenPatterns)
        .innerJoin(screensTable, eq(screenPatterns.screenId, screensTable.id))
        .innerJoin(appsTable, eq(screensTable.appId, appsTable.id))
        .where(and(inArray(screenPatterns.pattern, patterns), eq(appsTable.platform, platform)))
        .then((rows) => new Set(rows.map((r) => r.appId)))
    )
  }

  if (elements && elements.length > 0) {
    filterPromises.push(
      db
        .select({ appId: screensTable.appId })
        .from(screenElements)
        .innerJoin(screensTable, eq(screenElements.screenId, screensTable.id))
        .innerJoin(appsTable, eq(screensTable.appId, appsTable.id))
        .where(and(inArray(screenElements.element, elements), eq(appsTable.platform, platform)))
        .then((rows) => new Set(rows.map((r) => r.appId)))
    )
  }

  if (categories && categories.length > 0) {
    filterPromises.push(
      db
        .select({ appId: appCategories.appId })
        .from(appCategories)
        .innerJoin(appsTable, eq(appCategories.appId, appsTable.id))
        .where(and(inArray(appCategories.category, categories), eq(appsTable.platform, platform)))
        .then((rows) => new Set(rows.map((r) => r.appId)))
    )
  }

  let candidateAppIds: Set<string> | null = null
  if (filterPromises.length > 0) {
    const filterResults = await Promise.all(filterPromises)
    // Intersect all filter results
    candidateAppIds = filterResults.reduce((acc, ids) =>
      new Set([...acc].filter((id) => ids.has(id)))
    )
    if (candidateAppIds.size === 0) return []
  }

  // Build final query conditions
  const whereConditions = [eq(appsTable.platform, platform)]

  if (candidateAppIds) {
    if (candidateAppIds.size === 0) return []
    whereConditions.push(inArray(appsTable.id, [...candidateAppIds]))
  }

  if (query) {
    const escapedQuery = query.replace(/[%_\\]/g, '\\$&')
    whereConditions.push(ilike(appsTable.name, `%${escapedQuery}%`))
  }

  // Fetch apps
  const dbApps = await db
    .select()
    .from(appsTable)
    .where(and(...whereConditions))
    .orderBy(desc(appsTable.ratingCount), desc(appsTable.id))
    .limit(limit)
    .offset(offset)

  if (dbApps.length === 0) return []

  const appIds = dbApps.map((app) => app.id)

  // Fetch categories, preview screens (prefer highlight; fall back to any), and screen counts in parallel.
  const [allCategories, previewScreens, screenCounts] = await Promise.all([
    db
      .select({
        appId: appCategories.appId,
        category: appCategories.category,
      })
      .from(appCategories)
      .where(inArray(appCategories.appId, appIds)),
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
  ])

  const categoriesByAppId = new Map<string, string[]>()
  for (const cat of allCategories) {
    const existing = categoriesByAppId.get(cat.appId) || []
    existing.push(cat.category)
    categoriesByAppId.set(cat.appId, existing)
  }

  const previewByAppId = new Map<string, string>()
  for (const row of previewScreens.rows) {
    previewByAppId.set(row.app_id, row.image_url)
  }

  const screenCountMap = new Map(screenCounts.map(sc => [sc.appId, sc.count]))

  return dbApps.map((app) => ({
    id: app.id,
    name: app.name,
    slug: app.slug,
    platform: validatePlatform(app.platform),
    tagline: app.tagline || '',
    iconUrl: app.iconUrl || '',
    rating: parseFloat(app.rating || '0'),
    ratingCount: app.ratingCount || 0,
    isNew: app.isNew || false,
    categories: categoriesByAppId.get(app.id) || [],
    screensCount: screenCountMap.get(app.id) || 0,
    previewUrl: previewByAppId.get(app.id),
  }))
}
