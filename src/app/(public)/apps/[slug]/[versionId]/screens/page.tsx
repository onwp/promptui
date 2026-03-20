import { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { eq, and, inArray } from 'drizzle-orm'
import { db } from '@/db'
import { apps, screens as screensTable, appCategories, appVersions, savedScreens } from '@/db/schema'
import { Header } from '@/components/layout'
import { ScreenGrid } from '@/components/screens'
import { getHeaderUser, getUser } from '@/lib/auth/server'
import { AppActionButtons } from './app-actions'
import type { Screen, Platform } from '@/types'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface AppDetailPageProps {
  params: Promise<{
    slug: string
    versionId: string
  }>
}

export async function generateMetadata({ params }: AppDetailPageProps): Promise<Metadata> {
  const { slug } = await params

  // Fetch app from database
  const app = await db
    .select({ name: apps.name, tagline: apps.tagline })
    .from(apps)
    .where(eq(apps.slug, slug))
    .limit(1)

  const appName = app[0]?.name || slug.split('-').slice(0, -2).join(' ')

  return {
    title: appName,
    description: `Browse ${appName} UI screens and get AI prompts to recreate them.`,
  }
}

// Star rating component
function RatingStars({ rating }: { rating: number }) {
  const fullStars = Math.floor(rating)
  const hasHalf = rating % 1 >= 0.5

  return (
    <div className="flex gap-x-[2px]">
      {[...Array(5)].map((_, i) => (
        <svg
          key={i}
          xmlns="http://www.w3.org/2000/svg"
          width="12"
          height="12"
          viewBox="0 0 20 20"
          className={`size-3 ${
            i < fullStars
              ? 'fill-foreground'
              : i === fullStars && hasHalf
                ? 'fill-foreground/50'
                : 'fill-muted'
          }`}
        >
          <path d="M10.0024 15.9827L16.2622 19L14.5531 12.5059L19 6.88096H12.8148L10.0024 1L7.1899 6.88096H1L5.45167 12.5105L3.74716 19L10.0024 15.9827Z" />
        </svg>
      ))}
    </div>
  )
}

export default async function AppDetailPage({ params }: AppDetailPageProps) {
  const { slug, versionId } = await params
  const headerUser = await getHeaderUser()

  // Fetch app from database
  const appResult = await db
    .select()
    .from(apps)
    .where(eq(apps.slug, slug))
    .limit(1)

  const app = appResult[0]

  // Parse slug for fallback
  const parts = slug.split('-')
  const platform = (app?.platform || parts[parts.length - 2]) as Platform
  const appName = app?.name || parts.slice(0, -2).join(' ')
  const isWeb = platform === 'web'

  // Fetch screens for this app version
  let screens: Screen[] = []
  if (app) {
    // Resolve "latest" to actual version ID
    let resolvedVersionId = versionId
    if (versionId === 'latest') {
      const latestVersion = await db
        .select({ id: appVersions.id })
        .from(appVersions)
        .where(and(eq(appVersions.appId, app.id), eq(appVersions.isLatest, true)))
        .limit(1)
      resolvedVersionId = latestVersion[0]?.id || versionId
    }

    // Only query if resolvedVersionId is a valid UUID
    if (UUID_REGEX.test(resolvedVersionId)) {
      const dbScreens = await db
        .select()
        .from(screensTable)
        .where(
          and(
            eq(screensTable.appId, app.id),
            eq(screensTable.versionId, resolvedVersionId)
          )
        )
        .limit(100)

      screens = dbScreens.map(s => ({
        id: s.id,
        appId: s.appId,
        imageUrl: s.imageUrl,
        thumbnailUrl: s.thumbnailUrl || s.imageUrl,
        blurDataUrl: s.blurDataUrl || undefined,
        isHighlight: s.isHighlight || false,
        patterns: [],
        elements: [],
      }))
    }
  }

  // Fetch categories
  const categories = app
    ? await db
        .select({ category: appCategories.category })
        .from(appCategories)
        .where(eq(appCategories.appId, app.id))
    : []

  // Check which screens the user has saved
  const user = await getUser()
  let savedScreenIds: string[] = []
  if (user && screens.length > 0) {
    const screenIds = screens.map(s => s.id)
    const saved = await db
      .select({ screenId: savedScreens.screenId })
      .from(savedScreens)
      .where(and(eq(savedScreens.userId, user.id), inArray(savedScreens.screenId, screenIds)))
    savedScreenIds = saved.map(s => s.screenId)
  }

  // Separate highlight screens from non-highlight screens
  const highlightScreens = screens.filter(s => s.isHighlight)
  const nonHighlightScreens = screens.filter(s => !s.isHighlight)

  return (
    <div className="min-h-screen bg-background">
      <Header user={headerUser} platform={platform} />

      <main className="app-container">
        {/* App Header Section - AppSource Exact Style: gap-y-16/24, pt-20/32 */}
        <section className="flex flex-col gap-y-4 pt-5 md:gap-y-6 md:pt-8">
          {/* App Icon - 96px desktop, 64px mobile with 30% border radius */}
          <div className="w-fit">
            <div className="hidden md:block">
              <div className="size-24 relative flex-shrink-0 rounded-[30%] overflow-hidden after:absolute after:inset-0 after:rounded-[30%] after:shadow-[inset_0_0_0_1px_rgba(0,0,0,0.1)]">
                {app?.iconUrl ? (
                  <Image
                    src={app.iconUrl}
                    alt={`${appName} icon`}
                    fill
                    className="rounded-[30%] object-cover"
                    unoptimized
                  />
                ) : (
                  <div className="size-full bg-muted flex items-center justify-center">
                    <span className="text-title-3 text-muted-foreground">
                      {appName[0]?.toUpperCase()}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div className="block md:hidden">
              <div className="size-16 relative flex-shrink-0 rounded-[30%] overflow-hidden after:absolute after:inset-0 after:rounded-[30%] after:shadow-[inset_0_0_0_1px_rgba(0,0,0,0.1)]">
                {app?.iconUrl ? (
                  <Image
                    src={app.iconUrl}
                    alt={`${appName} icon`}
                    fill
                    className="rounded-[30%] object-cover"
                    unoptimized
                  />
                ) : (
                  <div className="size-full bg-muted flex items-center justify-center">
                    <span className="text-feature-bold text-muted-foreground">
                      {appName[0]?.toUpperCase()}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* App Title - AppSource style: text-title-2 mobile, text-title-1 desktop */}
          <h1 className="text-title-2 md:text-title-1">
            {appName}
            {app?.tagline && (
              <span className="hidden md:inline">
                &nbsp;—<br />
                <span className="inline-block max-w-[35ch] text-balance">{app.tagline}</span>
              </span>
            )}
          </h1>

          {/* PRO Banner - AppSource Exact Style */}
          <aside className="pro-banner">
            <div className="pro-banner-text">
              <span className="badge-pro">PRO</span>
              <span>
                Upgrade for full access to {appName} and 1,000 other apps and sites —{' '}
                <Link href="/pricing" className="underline hover:no-underline">
                  Get Pro
                </Link>
              </span>
            </div>
          </aside>

          {/* Metadata Row - AppSource Exact Style with gap-x-24 (6rem) */}
          <div className="flex gap-x-6 scrollbar-none overflow-x-auto -mx-4 -my-1 px-4 py-1 md:gap-x-8">
            {/* Platform */}
            <div className="flex shrink-0 flex-col gap-y-0.5">
              <p className="metadata-label">Platform</p>
              <div className="metadata-value">{isWeb ? 'Web' : 'iOS'}</div>
            </div>

            {/* Rating */}
            <div className="flex shrink-0 flex-col gap-y-0.5">
              <p className="metadata-label">Rating</p>
              <button className="flex items-center gap-x-2 metadata-value hover:underline">
                <RatingStars rating={parseFloat(app?.rating || '0')} />
                {app?.rating || '0'} ({app?.ratingCount || 0})
              </button>
            </div>

            {/* Category */}
            {categories.length > 0 && (
              <div className="flex shrink-0 flex-col gap-y-0.5">
                <p className="metadata-label">Category</p>
                <div className="flex gap-x-1">
                  {categories.slice(0, 2).map((cat, i) => (
                    <span key={cat.category}>
                      <Link
                        href={`/discover/apps/${platform}/latest?category=${encodeURIComponent(cat.category)}`}
                        className="metadata-value hover:underline"
                      >
                        {cat.category}
                      </Link>
                      {i < Math.min(categories.length, 2) - 1 && ', '}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-x-2">
            {app && <AppActionButtons appId={app.id} />}
          </div>
        </section>

        {/* Filter Bar with Content Type Tabs - AppSource Exact Style */}
        <div className="flex flex-col gap-y-2 mt-8">
          {/* Mobile Tabs */}
          <div className="flex md:hidden">
            <div className="scrollbar-none flex overflow-x-auto -mx-4 px-4 -my-1 py-1">
              <div className="flex gap-x-6">
                <span className="tab-underline tab-underline-active">
                  Screens
                </span>
                <Link href={`/apps/${slug}/${versionId}/ui-elements`} className="tab-underline tab-underline-inactive">
                  UI Elements
                </Link>
                <Link href={`/apps/${slug}/${versionId}/flows`} className="tab-underline tab-underline-inactive">
                  Flows
                </Link>
              </div>
            </div>
          </div>

          {/* Desktop Filter Bar */}
          <section className="hidden md:flex h-9 w-full items-center">
            <div className="flex items-center gap-x-6">
              {/* Sort Dropdown */}
              <button className="flex h-9 items-center justify-center gap-x-1.5 text-compact-bold">
                <span>Latest</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 20 20" fill="none">
                  <path d="M4.67822 7.73486L9.99971 12.6434L15.3212 7.73486" stroke="currentColor" strokeWidth="2" />
                </svg>
              </button>

              <div className="h-7 w-px bg-border" />

              {/* Content Type Tabs */}
              <div className="flex gap-x-6">
                <span className="tab-underline tab-underline-active">
                  Screens
                </span>
                <Link href={`/apps/${slug}/${versionId}/ui-elements`} className="tab-underline tab-underline-inactive">
                  UI Elements
                </Link>
                <Link href={`/apps/${slug}/${versionId}/flows`} className="tab-underline tab-underline-inactive">
                  Flows
                </Link>
              </div>
            </div>
          </section>
        </div>

        {/* Highlights Section */}
        {highlightScreens.length > 0 && (
          <div className="mt-6">
            <ScreenGrid screens={highlightScreens} isLoading={false} platform={platform} showHighlightBadge savedScreenIds={savedScreenIds} />
          </div>
        )}

        {/* All Screens Divider */}
        {highlightScreens.length > 0 && nonHighlightScreens.length > 0 && (
          <div className="flex items-center gap-x-8 py-10 md:py-16 md:mt-10">
            <hr className="h-px grow border-border" />
            <span className="text-xs font-bold text-muted-foreground">All screens</span>
            <hr className="h-px grow border-border" />
          </div>
        )}

        {/* All Screens Grid */}
        <div className={highlightScreens.length > 0 ? '' : 'mt-6'}>
          <ScreenGrid
            screens={highlightScreens.length > 0 ? nonHighlightScreens : screens}
            isLoading={false}
            platform={platform}
            savedScreenIds={savedScreenIds}
          />
        </div>

        {/* Bottom Padding */}
        <div className="h-16 md:h-24" />
      </main>
    </div>
  )
}
