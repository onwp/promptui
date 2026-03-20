import { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { eq, inArray } from 'drizzle-orm'
import { db } from '@/db'
import { apps, appCategories, flows, flowScreens, screens as screensTable } from '@/db/schema'
import { Header } from '@/components/layout'
import { FlowCard } from '@/components/flows'
import { getHeaderUser } from '@/lib/auth/server'
import type { Platform, Screen } from '@/types'

interface FlowsPageProps {
  params: Promise<{
    slug: string
    versionId: string
  }>
}

export async function generateMetadata({ params }: FlowsPageProps): Promise<Metadata> {
  const { slug } = await params

  const app = await db
    .select({ name: apps.name, tagline: apps.tagline })
    .from(apps)
    .where(eq(apps.slug, slug))
    .limit(1)

  const appName = app[0]?.name || slug.split('-').slice(0, -2).join(' ')

  return {
    title: `${appName} - Flows`,
    description: `Browse ${appName} user flows and get AI prompts to recreate them.`,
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

export default async function FlowsPage({ params }: FlowsPageProps) {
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

  // Fetch flows for this app with screen counts and preview thumbnails
  let appFlows: {
    id: string
    appId: string
    name: string
    flowAction: string | null
    parentFlowId: string | null
    createdAt: string
    screenCount: number
    screens: Screen[]
  }[] = []

  if (app) {
    const dbFlows = await db
      .select()
      .from(flows)
      .where(eq(flows.appId, app.id))

    if (dbFlows.length > 0) {
      const flowIds = dbFlows.map(f => f.id)

      // Batch fetch all flow-screen associations with screen data
      const allFlowScreens = await db
        .select({
          flowId: flowScreens.flowId,
          screenId: flowScreens.screenId,
          orderIndex: flowScreens.orderIndex,
          imageUrl: screensTable.imageUrl,
          thumbnailUrl: screensTable.thumbnailUrl,
          blurDataUrl: screensTable.blurDataUrl,
          appId: screensTable.appId,
          isHighlight: screensTable.isHighlight,
        })
        .from(flowScreens)
        .innerJoin(screensTable, eq(flowScreens.screenId, screensTable.id))
        .where(inArray(flowScreens.flowId, flowIds))

      // Group by flow
      const flowDataMap = new Map<string, { count: number; screens: Screen[] }>()
      for (const fs of allFlowScreens) {
        const existing = flowDataMap.get(fs.flowId) || { count: 0, screens: [] }
        existing.count++
        if (existing.screens.length < 4) {
          existing.screens.push({
            id: fs.screenId,
            appId: fs.appId,
            imageUrl: fs.imageUrl,
            thumbnailUrl: fs.thumbnailUrl || fs.imageUrl,
            blurDataUrl: fs.blurDataUrl || undefined,
            isHighlight: fs.isHighlight || false,
            patterns: [],
            elements: [],
          })
        }
        flowDataMap.set(fs.flowId, existing)
      }

      appFlows = dbFlows.map(f => ({
        id: f.id,
        appId: f.appId,
        name: f.name,
        flowAction: f.flowAction,
        parentFlowId: f.parentFlowId,
        createdAt: f.createdAt?.toISOString() || new Date().toISOString(),
        screenCount: flowDataMap.get(f.id)?.count || 0,
        screens: flowDataMap.get(f.id)?.screens || [],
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

  // Separate top-level and child flows for tree display
  const topLevelFlows = appFlows.filter(f => !f.parentFlowId)
  const childFlowsByParent = new Map<string, typeof appFlows>()
  for (const f of appFlows.filter(f => f.parentFlowId)) {
    const children = childFlowsByParent.get(f.parentFlowId!) || []
    children.push(f)
    childFlowsByParent.set(f.parentFlowId!, children)
  }

  return (
    <div className="min-h-screen bg-background">
      <Header user={headerUser} platform={platform} />

      <main className="app-container">
        {/* App Header Section - Matches screens page pattern */}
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
                Upgrade for full access to {appName} and 1,000 other apps and sites &mdash;{' '}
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

            {/* Flows count */}
            <div className="flex shrink-0 flex-col gap-y-0.5">
              <p className="metadata-label">Flows</p>
              <div className="metadata-value">{appFlows.length}</div>
            </div>
          </div>
        </section>

        {/* Filter Bar with Content Type Tabs */}
        <div className="flex flex-col gap-y-2 mt-8">
          {/* Mobile Tabs */}
          <div className="flex md:hidden">
            <div className="scrollbar-none flex overflow-x-auto -mx-4 px-4 -my-1 py-1">
              <div className="flex gap-x-6">
                <Link href={`/apps/${slug}/${versionId}/screens`} className="tab-underline tab-underline-inactive">
                  Screens
                </Link>
                <span className="tab-underline tab-underline-inactive cursor-not-allowed">
                  UI Elements
                </span>
                <span className="tab-underline tab-underline-active">
                  Flows
                </span>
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
                <Link href={`/apps/${slug}/${versionId}/screens`} className="tab-underline tab-underline-inactive">
                  Screens
                </Link>
                <span className="tab-underline tab-underline-inactive cursor-not-allowed">
                  UI Elements
                </span>
                <span className="tab-underline tab-underline-active">
                  Flows
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Flows Grid */}
        <div className="mt-6">
          {appFlows.length === 0 ? (
            <div className="rounded-lg border bg-card p-12 text-center">
              <p className="text-muted-foreground">No flows found for this app.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-8">
              {topLevelFlows.map(flow => (
                <div key={flow.id} className="flex flex-col gap-y-4">
                  <FlowCard flow={flow} appSlug={slug} />
                  {/* Child flows indented */}
                  {childFlowsByParent.get(flow.id)?.map(child => (
                    <div key={child.id} className="ml-6">
                      <FlowCard flow={child} appSlug={slug} />
                    </div>
                  ))}
                </div>
              ))}
              {/* Orphan child flows (parent not in this set) */}
              {appFlows
                .filter(f => f.parentFlowId && !topLevelFlows.find(p => p.id === f.parentFlowId))
                .map(flow => (
                  <FlowCard key={flow.id} flow={flow} appSlug={slug} />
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
