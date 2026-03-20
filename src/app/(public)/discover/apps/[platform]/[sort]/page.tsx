import { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq, and, ilike } from 'drizzle-orm'
import { db } from '@/db'
import { apps as appsTable, appCategories } from '@/db/schema'
import { Header } from '@/components/layout'
import { GetProLink } from '@/components/pricing'
import { getHeaderUser } from '@/lib/auth/server'
import { fetchAppsWithMeta } from '@/lib/queries/apps'
import { AppGridWithPagination } from './app-grid-with-pagination'
import type { Platform, App } from '@/types'

interface DiscoverPageProps {
  params: Promise<{
    platform: Platform
    sort: string
  }>
  searchParams: Promise<{
    category?: string
    search?: string
  }>
}

export async function generateMetadata({ params }: DiscoverPageProps): Promise<Metadata> {
  const { platform, sort } = await params
  const platformLabel = platform === 'ios' ? 'iOS' : 'Web'
  const sortLabel = sort.charAt(0).toUpperCase() + sort.slice(1)

  return {
    title: `${platformLabel} Apps - ${sortLabel}`,
    description: `Browse ${platformLabel.toLowerCase()} app UI designs sorted by ${sort}. Get AI prompts to recreate any screen.`,
  }
}

const sortOptions = [
  { value: 'latest', label: 'Latest' },
  { value: 'popular', label: 'Popular' },
]

export default async function DiscoverPage({ params, searchParams }: DiscoverPageProps) {
  const { platform, sort } = await params
  if (platform !== 'ios' && platform !== 'web') {
    notFound()
  }
  if (!['latest', 'popular'].includes(sort)) {
    notFound()
  }
  const { category: selectedCategory, search: searchQuery } = await searchParams
  const headerUser = await getHeaderUser()

  // Fetch unique categories for this platform from the database
  const uniqueCategories = await db
    .selectDistinct({ category: appCategories.category })
    .from(appCategories)
    .innerJoin(appsTable, eq(appCategories.appId, appsTable.id))
    .where(eq(appsTable.platform, platform))
    .orderBy(appCategories.category)

  const categories = uniqueCategories.map(c => c.category)

  // Fetch apps — use shared query for standard browse, inline for search
  let apps: App[]
  if (searchQuery) {
    // Search requires ilike which the shared function doesn't support
    const { desc, inArray } = await import('drizzle-orm')
    const orderBy = sort === 'popular' || sort === 'top'
      ? desc(appsTable.ratingCount)
      : desc(appsTable.createdAt)

    const whereConditions = [eq(appsTable.platform, platform)]
    const escapedQuery = searchQuery.replace(/[%_\\]/g, '\\$&')
    whereConditions.push(ilike(appsTable.name, `%${escapedQuery}%`))

    const dbApps = await db
      .select()
      .from(appsTable)
      .where(and(...whereConditions))
      .orderBy(orderBy)
      .limit(24)

    if (dbApps.length > 0) {
      const { sql } = await import('drizzle-orm')
      const { screens: screensTable } = await import('@/db/schema')
      const appIds = dbApps.map(a => a.id)

      const [cats, counts] = await Promise.all([
        db.select({ appId: appCategories.appId, category: appCategories.category })
          .from(appCategories).where(inArray(appCategories.appId, appIds)),
        db.select({ appId: screensTable.appId, count: sql<number>`count(*)::int` })
          .from(screensTable).where(inArray(screensTable.appId, appIds)).groupBy(screensTable.appId),
      ])

      const catMap = new Map<string, string[]>()
      for (const c of cats) {
        const arr = catMap.get(c.appId) || []
        arr.push(c.category)
        catMap.set(c.appId, arr)
      }
      const countMap = new Map(counts.map(c => [c.appId, c.count]))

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
        categories: catMap.get(app.id) || [],
        screensCount: countMap.get(app.id) || 0,
      }))
    } else {
      apps = []
    }
  } else {
    apps = await fetchAppsWithMeta({
      platform,
      sort,
      limit: 24,
      category: selectedCategory,
    })

    if (selectedCategory && apps.length === 0) {
      return (
        <div className="min-h-screen bg-background">
          <Header user={headerUser} platform={platform} />
          <div className="app-container py-8">
            <div className="rounded-xl bg-secondary p-12 text-center">
              <p className="text-compact text-muted-foreground">No apps found for this category.</p>
            </div>
          </div>
        </div>
      )
    }
  }

  // Add "All" as first option, limit to 5 per column (20 total max)
  const categoryList = ['All', ...categories]
  const maxPerColumn = 5
  const categoryColumns = [
    categoryList.slice(0, maxPerColumn),
    categoryList.slice(maxPerColumn, maxPerColumn * 2),
    categoryList.slice(maxPerColumn * 2, maxPerColumn * 3),
    categoryList.slice(maxPerColumn * 3, maxPerColumn * 4),
  ]

  return (
    <div className="min-h-screen bg-background">
      <Header user={headerUser} platform={platform} />

      <div className="app-container py-8">
        {/* Navigation Grid - 4-Column Categories Layout */}
        <div className="hidden lg:grid grid-cols-4 gap-x-10 mb-20">
          {categoryColumns.map((columnCategories, colIndex) => (
            <div key={colIndex} className="flex flex-col gap-y-2">
              {/* Only show label on first column */}
              {colIndex === 0 ? (
                <h3 className="text-compact text-muted-foreground">Categories</h3>
              ) : (
                <div className="h-5" />
              )}
              <ul className="flex flex-col">
                {columnCategories.map((cat) => (
                  <li key={cat} className="w-fit py-[1px]">
                    <Link
                      href={cat === 'All'
                        ? `/discover/apps/${platform}/${sort}`
                        : `/discover/apps/${platform}/${sort}?category=${encodeURIComponent(cat)}`
                      }
                      className={`text-title-3 transition-colors duration-300 ${
                        (cat === 'All' && !selectedCategory) || selectedCategory === cat
                          ? 'text-foreground'
                          : 'text-foreground hover:text-muted-foreground'
                      }`}
                    >
                      {cat}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Platform Toggle + Sort Tabs - AppSource Exact Style */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-6">
            {/* Platform Toggle - Pill Style */}
            <div className="flex items-center bg-secondary rounded-full p-1">
              <Link
                href={`/discover/apps/ios/${sort}${selectedCategory ? `?category=${encodeURIComponent(selectedCategory)}` : ''}`}
                className={`px-3 py-1 text-compact-bold rounded-full transition-all ${
                  platform === 'ios'
                    ? 'bg-background text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                iOS
              </Link>
              <Link
                href={`/discover/apps/web/${sort}${selectedCategory ? `?category=${encodeURIComponent(selectedCategory)}` : ''}`}
                className={`px-3 py-1 text-compact-bold rounded-full transition-all ${
                  platform === 'web'
                    ? 'bg-background text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Web
              </Link>
            </div>

            {/* Divider */}
            <div className="h-5 w-px bg-border" />

            {/* Sort Tabs - Underline Style */}
            <div className="flex items-center gap-6">
              {sortOptions.map((option) => (
                <Link
                  key={option.value}
                  href={`/discover/apps/${platform}/${option.value}${selectedCategory ? `?category=${encodeURIComponent(selectedCategory)}` : ''}`}
                  className={`tab-underline ${
                    sort === option.value
                      ? 'tab-underline-active'
                      : 'tab-underline-inactive'
                  }`}
                >
                  {option.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Filter Button - AppSource style */}
          <button className="hidden md:flex items-center gap-2 text-compact-bold text-foreground">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M3 5H17M6 10H14M9 15H11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            Filter
          </button>
        </div>

        {/* Pro Banner - AppSource Exact Style */}
        <aside className="flex items-center gap-3 rounded-xl p-3 bg-secondary mb-6">
          <span className="badge-pro">PRO</span>
          <span className="text-compact">
            Upgrade for full access beyond the latest apps —{' '}
            <GetProLink className="underline hover:no-underline">
              Get Pro
            </GetProLink>
          </span>
        </aside>

        {/* App Grid with Pagination */}
        <AppGridWithPagination
          initialApps={apps}
          platform={platform}
          sort={sort}
          category={selectedCategory}
        />
      </div>
    </div>
  )
}
