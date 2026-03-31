import { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq, and, desc } from 'drizzle-orm'
import { db } from '@/db'
import { screens as screensTable, appCategories, appVersions, uiElements } from '@/db/schema'
import { Header } from '@/components/layout'
import { AppDetailHeader } from '@/components/apps'
import { UIElementCard } from '@/components/screens'
import { getHeaderUser } from '@/lib/auth/server'
import { getAppBySlug } from '@/lib/queries/apps'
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
  const app = await getAppBySlug(slug)
  const appName = app?.name || 'App'

  return {
    title: `${appName} — UI Elements`,
    description: `Browse ${appName} UI element crops and find design inspiration.`,
  }
}

export default async function UIElementsPage({ params }: UIElementsPageProps) {
  const { slug, versionId } = await params
  const headerUser = await getHeaderUser()

  const app = await getAppBySlug(slug)
  if (!app) {
    notFound()
  }

  const platform = app.platform as Platform

  // Fetch UI elements for this app version
  let elements: UIElement[] = []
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
  const categories = await db
    .select({ category: appCategories.category })
    .from(appCategories)
    .where(eq(appCategories.appId, app.id))

  // Build tab links
  const screenLink = `/apps/${slug}/${versionId}/screens`
  const flowsLink = `/apps/${slug}/${versionId}/flows`

  return (
    <div className="min-h-screen bg-background">
      <Header user={headerUser} platform={platform} />

      <main className="app-container">
        <AppDetailHeader
          app={app}
          platform={platform}
          categories={categories}
        />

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
              <button className="flex h-9 items-center justify-center gap-x-1.5 text-compact-bold">
                <span>Latest</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 20 20" fill="none">
                  <path d="M4.67822 7.73486L9.99971 12.6434L15.3212 7.73486" stroke="currentColor" strokeWidth="2" />
                </svg>
              </button>

              <div className="h-7 w-px bg-border" />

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
