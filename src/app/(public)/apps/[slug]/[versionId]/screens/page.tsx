import { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq, and, inArray, desc } from 'drizzle-orm'
import { db } from '@/db'
import { screens as screensTable, appCategories, appVersions, savedScreens } from '@/db/schema'
import { Header } from '@/components/layout'
import { ScreenGrid } from '@/components/screens'
import { AppDetailHeader } from '@/components/apps'
import { getHeaderUser, getUser } from '@/lib/auth/server'
import { getAppBySlug } from '@/lib/queries/apps'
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
  const app = await getAppBySlug(slug)
  const appName = app?.name || 'App'

  return {
    title: appName,
    description: `Browse ${appName} UI screens and get AI prompts to recreate them.`,
  }
}

export default async function AppDetailPage({ params }: AppDetailPageProps) {
  const { slug, versionId } = await params
  const headerUser = await getHeaderUser()

  const app = await getAppBySlug(slug)
  if (!app) {
    notFound()
  }

  const platform = app.platform as Platform

  // Fetch screens for this app version
  let screens: Screen[] = []
  {
    // Resolve "latest" to actual version ID
    let resolvedVersionId = versionId
    if (versionId === 'latest') {
      const latestVersion = await db
        .select({ id: appVersions.id })
        .from(appVersions)
        .where(and(eq(appVersions.appId, app.id), eq(appVersions.isLatest, true)))
        .orderBy(desc(appVersions.uploadedAt))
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
  const categories = await db
    .select({ category: appCategories.category })
    .from(appCategories)
    .where(eq(appCategories.appId, app.id))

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
        <AppDetailHeader
          app={app}
          platform={platform}
          categories={categories}
          actions={
            <div className="flex gap-x-2">
              <AppActionButtons appId={app.id} />
            </div>
          }
        />

        {/* Filter Bar with Content Type Tabs */}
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
