import { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { eq, and } from 'drizzle-orm'
import { db } from '@/db'
import { apps, screens as screensTable, appCategories, appVersions, uiElements } from '@/db/schema'
import { Header } from '@/components/layout'
import { UIElementCard } from '@/components/screens'
import { getHeaderUser } from '@/lib/auth/server'
import type { UIElement, Platform } from '@/types'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface UIElementsPageProps {
  params: Promise<{
    slug: string
    versionId: string
  }>
}

export async function generateMetadata({ params }: UIElementsPageProps): Promise<Metadata> {
  const { slug } = await params

  const app = await db
    .select({ name: apps.name, tagline: apps.tagline })
    .from(apps)
    .where(eq(apps.slug, slug))
    .limit(1)

  const appName = app[0]?.name || slug.split('-').slice(0, -2).join(' ')

  return {
    title: `${appName} — UI Elements`,
    description: `Browse ${appName} UI element crops and find design inspiration.`,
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

export default async function UIElementsPage({ params }: UIElementsPageProps) {
  const { slug, versionId } = await params
  const headerUser = await getHeaderUser()

  // Fetch app from database
  const appResult = await db
    .select()
    .from(apps)
    .where(eq(apps.slug, slug))
    .limit(1)

  const app = appResult[0]
  if (!app) {
    notFound()
  }

  const platform = app.platform as Platform
  const appName = app.name
  const isWeb = platform === 'web'

  // Fetch UI elements for this app version
  let elements: UIElement[] = []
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
      // Join through screens to filter by app + version
      const dbElements = await db
        .select({
          id: uiElements.id,
          screenId: uiElements.screenId,
          elementType: uiElements.elementType,
          cropX: uiElements.cropX,
          cropY: uiElements.cropY,
          cropWidth: uiElements.cropWidth,
          cropHeight: uiElements.cropHeight,
          cropImageUrl: uiElements.cropImageUrl,
        })
        .from(uiElements)
        .innerJoin(screensTable, eq(uiElements.screenId, screensTable.id))
        .where(
          and(
            eq(screensTable.appId, app.id),
            eq(screensTable.versionId, resolvedVersionId)
          )
        )
        .limit(200)

      elements = dbElements.map(e => ({
        id: e.id,
        screenId: e.screenId,
        elementType: e.elementType,
        cropX: e.cropX,
        cropY: e.cropY,
        cropWidth: e.cropWidth,
        cropHeight: e.cropHeight,
        cropImageUrl: e.cropImageUrl,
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

  // Build tab links
  const screenLink = `/apps/${slug}/${versionId}/screens`
  const flowsLink = `/apps/${slug}/${versionId}/flows`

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

          {/* App Title */}
          <h1 className="text-title-2 md:text-title-1">
            {appName}
            {app?.tagline && (
              <span className="hidden md:inline">
                &nbsp;&mdash;<br />
                <span className="inline-block max-w-[35ch] text-balance">{app.tagline}</span>
              </span>
            )}
          </h1>

          {/* PRO Banner */}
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

          {/* Metadata Row */}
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
        </section>

        {/* Filter Bar with Content Type Tabs */}
        <div className="flex flex-col gap-y-2 mt-8">
          {/* Mobile Tabs */}
          <div className="flex md:hidden">
            <div className="scrollbar-none flex overflow-x-auto -mx-4 px-4 -my-1 py-1">
              <div className="flex gap-x-6">
                <Link href={screenLink} className="tab-underline tab-underline-inactive">
                  Screens
                </Link>
                <span className="tab-underline tab-underline-active">
                  UI Elements
                </span>
                <Link href={flowsLink} className="tab-underline tab-underline-inactive cursor-not-allowed">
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
                <Link href={screenLink} className="tab-underline tab-underline-inactive">
                  Screens
                </Link>
                <span className="tab-underline tab-underline-active">
                  UI Elements
                </span>
                <Link href={flowsLink} className="tab-underline tab-underline-inactive cursor-not-allowed">
                  Flows
                </Link>
              </div>
            </div>
          </section>
        </div>

        {/* UI Elements Grid */}
        <div className="mt-6">
          {elements.length === 0 ? (
            <div className="rounded-lg border bg-card p-12 text-center">
              <p className="text-muted-foreground">No UI elements found.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-4 gap-y-8">
              {elements.map((element) => (
                <UIElementCard key={element.id} element={element} />
              ))}
            </div>
          )}
        </div>

        {/* Bottom Padding */}
        <div className="h-16 md:h-24" />
      </main>
    </div>
  )
}
