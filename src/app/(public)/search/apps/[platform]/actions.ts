'use server'

import { eq, and, ilike, inArray, desc, sql } from 'drizzle-orm'
import { db } from '@/db'
import {
  apps as appsTable,
  appCategories,
  screens as screensTable,
  screenPatterns,
  screenElements,
} from '@/db/schema'
import type { Platform, App } from '@/types'

const PAGE_SIZE = 24
const VALID_PLATFORMS = ['ios', 'web'] as const

interface SearchOptions {
  platform: Platform
  query?: string
  categories?: string[]
  patterns?: string[]
  elements?: string[]
  offset: number
}

async function searchApps({
  platform,
  query,
  categories,
  patterns,
  elements,
  offset,
}: SearchOptions): Promise<App[]> {
  // Start with all apps on this platform
  let candidateAppIds: Set<string> | null = null

  // Filter by screen patterns — find apps that have screens matching the patterns
  if (patterns && patterns.length > 0) {
    const matchingScreens = await db
      .select({ appId: screensTable.appId })
      .from(screenPatterns)
      .innerJoin(screensTable, eq(screenPatterns.screenId, screensTable.id))
      .innerJoin(appsTable, eq(screensTable.appId, appsTable.id))
      .where(
        and(
          inArray(screenPatterns.pattern, patterns),
          eq(appsTable.platform, platform)
        )
      )

    const ids = new Set(matchingScreens.map((r) => r.appId))
    candidateAppIds = candidateAppIds
      ? new Set([...candidateAppIds].filter((id) => ids.has(id)))
      : ids

    if (candidateAppIds.size === 0) return []
  }

  // Filter by UI elements — find apps that have screens with matching elements
  if (elements && elements.length > 0) {
    const matchingScreens = await db
      .select({ appId: screensTable.appId })
      .from(screenElements)
      .innerJoin(screensTable, eq(screenElements.screenId, screensTable.id))
      .innerJoin(appsTable, eq(screensTable.appId, appsTable.id))
      .where(
        and(
          inArray(screenElements.element, elements),
          eq(appsTable.platform, platform)
        )
      )

    const ids = new Set(matchingScreens.map((r) => r.appId))
    candidateAppIds = candidateAppIds
      ? new Set([...candidateAppIds].filter((id) => ids.has(id)))
      : ids

    if (candidateAppIds.size === 0) return []
  }

  // Filter by categories
  if (categories && categories.length > 0) {
    const matchingApps = await db
      .select({ appId: appCategories.appId })
      .from(appCategories)
      .innerJoin(appsTable, eq(appCategories.appId, appsTable.id))
      .where(
        and(
          inArray(appCategories.category, categories),
          eq(appsTable.platform, platform)
        )
      )

    const ids = new Set(matchingApps.map((r) => r.appId))
    candidateAppIds = candidateAppIds
      ? new Set([...candidateAppIds].filter((id) => ids.has(id)))
      : ids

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
    .orderBy(desc(appsTable.ratingCount))
    .limit(PAGE_SIZE)
    .offset(offset)

  if (dbApps.length === 0) return []

  const appIds = dbApps.map((app) => app.id)

  // Fetch categories in one query
  const allCategories = await db
    .select({
      appId: appCategories.appId,
      category: appCategories.category,
    })
    .from(appCategories)
    .where(inArray(appCategories.appId, appIds))

  const categoriesByAppId = new Map<string, string[]>()
  for (const cat of allCategories) {
    const existing = categoriesByAppId.get(cat.appId) || []
    existing.push(cat.category)
    categoriesByAppId.set(cat.appId, existing)
  }

  // Fetch preview screens and screen counts in parallel
  const [allScreens, screenCounts] = await Promise.all([
    db
      .select({
        appId: screensTable.appId,
        imageUrl: screensTable.imageUrl,
      })
      .from(screensTable)
      .where(
        and(
          inArray(screensTable.appId, appIds),
          eq(screensTable.isHighlight, true)
        )
      ),
    db
      .select({
        appId: screensTable.appId,
        count: sql<number>`count(*)::int`,
      })
      .from(screensTable)
      .where(inArray(screensTable.appId, appIds))
      .groupBy(screensTable.appId),
  ])

  const previewByAppId = new Map<string, string>()
  for (const screen of allScreens) {
    if (!previewByAppId.has(screen.appId)) {
      previewByAppId.set(screen.appId, screen.imageUrl)
    }
  }

  const screenCountMap = new Map(screenCounts.map(sc => [sc.appId, sc.count]))

  return dbApps.map((app) => ({
    id: app.id,
    name: app.name,
    slug: app.slug,
    platform: app.platform as Platform,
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

export async function loadMoreSearchResults(
  platform: Platform,
  offset: number,
  query?: string,
  categories?: string[],
  patterns?: string[],
  elements?: string[]
): Promise<App[]> {
  // Runtime input validation
  if (!VALID_PLATFORMS.includes(platform as typeof VALID_PLATFORMS[number])) {
    return []
  }
  if (!Number.isInteger(offset) || offset < 0 || offset > 10000) {
    return []
  }
  // Bound input sizes to prevent expensive queries
  if (query && query.length > 200) return []
  if (categories && categories.length > 20) return []
  if (patterns && patterns.length > 20) return []
  if (elements && elements.length > 20) return []

  return searchApps({
    platform,
    query: query?.slice(0, 200),
    categories: categories?.slice(0, 20),
    patterns: patterns?.slice(0, 20),
    elements: elements?.slice(0, 20),
    offset,
  })
}
