import { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq, inArray } from 'drizzle-orm'
import { db } from '@/db'
import { appCategories, flows, flowScreens, screens as screensTable } from '@/db/schema'
import { Header } from '@/components/layout'
import { AppDetailHeader } from '@/components/apps'
import { FlowCard } from '@/components/flows'
import { getHeaderUser } from '@/lib/auth/server'
import { getAppBySlug } from '@/lib/queries/apps'
import type { Platform, Screen } from '@/types'

interface FlowsPageProps {
  params: Promise<{
    slug: string
    versionId: string
  }>
}

export async function generateMetadata({ params }: FlowsPageProps): Promise<Metadata> {
  const { slug } = await params
  const app = await getAppBySlug(slug)
  const appName = app?.name || 'App'

  return {
    title: `${appName} - Flows`,
    description: `Browse ${appName} user flows and get AI prompts to recreate them.`,
  }
}

export default async function FlowsPage({ params }: FlowsPageProps) {
  const { slug, versionId } = await params
  const headerUser = await getHeaderUser()

  const app = await getAppBySlug(slug)
  if (!app) {
    notFound()
  }

  const platform = app.platform as Platform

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

  const dbFlows = await db
    .select()
    .from(flows)
    .where(eq(flows.appId, app.id))
    .limit(200)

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

  // Fetch categories
  const categories = await db
    .select({ category: appCategories.category })
    .from(appCategories)
    .where(eq(appCategories.appId, app.id))

  // Separate top-level and child flows for tree display
  const topLevelFlows = appFlows.filter(f => !f.parentFlowId)
  const topLevelIds = new Set(topLevelFlows.map(f => f.id))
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
        <AppDetailHeader
          app={app}
          platform={platform}
          categories={categories}
          extraMetadata={
            <div className="flex shrink-0 flex-col gap-y-0.5">
              <p className="metadata-label">Flows</p>
              <div className="metadata-value">{appFlows.length}</div>
            </div>
          }
        />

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
                .filter(f => f.parentFlowId && !topLevelIds.has(f.parentFlowId))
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
