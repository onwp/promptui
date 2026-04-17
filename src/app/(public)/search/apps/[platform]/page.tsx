import { Suspense } from 'react'
import { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Header } from '@/components/layout'
import { GetProLink } from '@/components/pricing'
import { getHeaderUser } from '@/lib/auth/server'
import { FilterBar } from '@/components/filters/filter-bar'
import { SearchResults } from './search-results'
import { searchApps } from '@/lib/queries/search'
import { APPS_PAGE_SIZE, MAX_SEARCH_FILTER_ITEMS, MAX_SEARCH_QUERY_LENGTH } from '@/lib/constants'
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
  return str.replace(/[<>"'&]/g, '').slice(0, MAX_SEARCH_QUERY_LENGTH)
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
  const query = rawQuery?.slice(0, MAX_SEARCH_QUERY_LENGTH)
  const headerUser = await getHeaderUser()

  const categories = category?.split(',').filter(Boolean).slice(0, MAX_SEARCH_FILTER_ITEMS)
  const patterns = pattern?.split(',').filter(Boolean).slice(0, MAX_SEARCH_FILTER_ITEMS)
  const elements = element?.split(',').filter(Boolean).slice(0, MAX_SEARCH_FILTER_ITEMS)

  const hasQuery = query && query.trim().length > 0
  const hasFilters =
    (categories && categories.length > 0) ||
    (patterns && patterns.length > 0) ||
    (elements && elements.length > 0)
  const hasAnything = hasQuery || hasFilters

  let apps: App[] = []

  if (hasAnything) {
    apps = await searchApps({
      platform,
      query: hasQuery ? query : undefined,
      categories,
      patterns,
      elements,
    })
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
              {apps.length === APPS_PAGE_SIZE ? '+' : ''} results
            </p>
            <Suspense>
              <SearchResults
                key={`${platform}|${query ?? ''}|${categories?.join(',') ?? ''}|${patterns?.join(',') ?? ''}|${elements?.join(',') ?? ''}`}
                initialApps={apps}
                platform={platform}
              />
            </Suspense>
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
