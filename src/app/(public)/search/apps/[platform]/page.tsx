import { Metadata } from 'next'
import Link from 'next/link'
import { eq, and, ilike, inArray, desc, sql } from 'drizzle-orm'
import { db } from '@/db'
import {
  apps as appsTable,
  appCategories,
  screens as screensTable,
  screenPatterns,
  screenElements,
} from '@/db/schema'
import { notFound } from 'next/navigation'
import { Header } from '@/components/layout'
import { GetProLink } from '@/components/pricing'
import { getHeaderUser } from '@/lib/auth/server'
import { FilterBar } from '@/components/filters/filter-bar'
import { SearchResults } from './search-results'
import type { Platform, App } from '@/types'

interface SearchPageProps {
  params: Promise<{
    platform: Platform
  }>
  searchParams: Promise<{
    q?: string
    category?: string
    pattern?: string
    element?: string
  }>
}

/** Strip characters that could break HTML attribute context in meta tags */
function sanitizeForMeta(str: string): string {
  return str.replace(/[<>"'&]/g, '').slice(0, 200)
}

export async function generateMetadata({ params, searchParams }: SearchPageProps): Promise<Metadata> {
  const { platform } = await params
  const { q: rawQ } = await searchParams
  const q = rawQ ? sanitizeForMeta(rawQ) : undefined
  const platformLabel = platform === 'ios' ? 'iOS' : 'Web'

  return {
    title: q
      ? `"${q}" - ${platformLabel} Search Results`
      : `Search ${platformLabel} Apps`,
    description: q
      ? `Search results for "${q}" in ${platformLabel.toLowerCase()} app UI designs.`
      : `Search and filter ${platformLabel.toLowerCase()} app UI designs by category, screen pattern, and UI element.`,
  }
}

export default async function SearchPage({ params, searchParams }: SearchPageProps) {
  const { platform } = await params
  if (platform !== 'ios' && platform !== 'web') {
    notFound()
  }
  const { q: rawQuery, category, pattern, element } = await searchParams
  const query = rawQuery?.slice(0, 200)
  const headerUser = await getHeaderUser()

  const categories = category?.split(',').filter(Boolean).slice(0, 20)
  const patterns = pattern?.split(',').filter(Boolean).slice(0, 20)
  const elements = element?.split(',').filter(Boolean).slice(0, 20)

  const hasQuery = query && query.trim().length > 0
  const hasFilters =
    (categories && categories.length > 0) ||
    (patterns && patterns.length > 0) ||
    (elements && elements.length > 0)
  const hasAnything = hasQuery || hasFilters

  let apps: App[] = []

  if (hasAnything) {
    // Narrow down candidate app IDs through junction tables
    let candidateAppIds: Set<string> | null = null

    // Filter by screen patterns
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
    }

    // Filter by UI elements
    if (elements && elements.length > 0 && (candidateAppIds === null || candidateAppIds.size > 0)) {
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
    }

    // Filter by categories
    if (categories && categories.length > 0 && (candidateAppIds === null || candidateAppIds.size > 0)) {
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
    }

    // Only query if we still have candidates (or no junction filters were applied)
    if (candidateAppIds === null || candidateAppIds.size > 0) {
      const whereConditions = [eq(appsTable.platform, platform)]

      if (candidateAppIds) {
        whereConditions.push(inArray(appsTable.id, [...candidateAppIds]))
      }

      if (hasQuery) {
        const escapedQuery = query!.replace(/[%_\\]/g, '\\$&')
        whereConditions.push(ilike(appsTable.name, `%${escapedQuery}%`))
      }

      const dbApps = await db
        .select()
        .from(appsTable)
        .where(and(...whereConditions))
        .orderBy(desc(appsTable.ratingCount))
        .limit(24)

      if (dbApps.length > 0) {
        const appIds = dbApps.map((app) => app.id)

        // Fetch categories, preview screens, and screen counts in parallel
        const [allCategories, allScreens, screenCounts] = await Promise.all([
          db
            .select({
              appId: appCategories.appId,
              category: appCategories.category,
            })
            .from(appCategories)
            .where(inArray(appCategories.appId, appIds)),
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

        const categoriesByAppId = new Map<string, string[]>()
        for (const cat of allCategories) {
          const existing = categoriesByAppId.get(cat.appId) || []
          existing.push(cat.category)
          categoriesByAppId.set(cat.appId, existing)
        }

        const previewByAppId = new Map<string, string>()
        for (const screen of allScreens) {
          if (!previewByAppId.has(screen.appId)) {
            previewByAppId.set(screen.appId, screen.imageUrl)
          }
        }

        const screenCountMap = new Map(screenCounts.map(sc => [sc.appId, sc.count]))

        apps = dbApps.map((app) => ({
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
    }
  }

  const platformLabel = platform === 'ios' ? 'iOS' : 'Web'

  return (
    <div className="min-h-screen bg-background">
      <Header user={headerUser} platform={platform} />

      <div className="app-container py-8">
        {/* Page Title */}
        <div className="mb-6">
          {hasQuery ? (
            <h1 className="text-title-3">
              Results for &ldquo;{query}&rdquo; on {platformLabel}
            </h1>
          ) : (
            <h1 className="text-title-3">Search {platformLabel} Apps</h1>
          )}
        </div>

        {/* Platform Toggle */}
        <div className="flex items-center gap-4 mb-6">
          <div className="flex items-center bg-secondary rounded-full p-1">
            <Link
              href={`/search/apps/ios${buildQueryString({ q: query, category, pattern, element })}`}
              className={`px-3 py-1 text-compact-bold rounded-full transition-all ${
                platform === 'ios'
                  ? 'bg-background text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              iOS
            </Link>
            <Link
              href={`/search/apps/web${buildQueryString({ q: query, category, pattern, element })}`}
              className={`px-3 py-1 text-compact-bold rounded-full transition-all ${
                platform === 'web'
                  ? 'bg-background text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Web
            </Link>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mb-6">
          <FilterBar platform={platform} />
        </div>

        {/* Pro Banner */}
        <aside className="flex items-center gap-3 rounded-xl p-3 bg-secondary mb-6">
          <span className="badge-pro">PRO</span>
          <span className="text-compact">
            Upgrade for full access beyond the latest apps —{' '}
            <GetProLink className="underline hover:no-underline">
              Get Pro
            </GetProLink>
          </span>
        </aside>

        {/* Results */}
        {!hasAnything ? (
          <div className="rounded-xl bg-secondary p-12 text-center">
            <p className="text-compact text-muted-foreground">
              Use the search bar above or select filters to find apps.
            </p>
          </div>
        ) : apps.length === 0 ? (
          <div className="rounded-xl bg-secondary p-12 text-center">
            <p className="text-compact text-muted-foreground">
              No apps found matching your search. Try different keywords or filters.
            </p>
            <Link
              href={`/discover/apps/${platform}/latest`}
              className="text-compact text-muted-foreground hover:text-foreground underline mt-2 inline-block"
            >
              Browse all apps
            </Link>
          </div>
        ) : (
          <>
            <p className="text-caption text-muted-foreground mb-4">
              {apps.length}
              {apps.length === 24 ? '+' : ''} results
            </p>
            <SearchResults initialApps={apps} platform={platform} />
          </>
        )}
      </div>
    </div>
  )
}

/** Build a query string from non-empty params */
function buildQueryString(params: Record<string, string | undefined>): string {
  const sp = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value) sp.set(key, value)
  }
  const qs = sp.toString()
  return qs ? `?${qs}` : ''
}
