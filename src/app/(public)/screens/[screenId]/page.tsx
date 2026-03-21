import { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { eq, and, or, gt, lt, desc } from 'drizzle-orm'
import { X, MoreHorizontal } from 'lucide-react'
import { db } from '@/db'
import { screens, apps, screenPatterns, screenElements, savedScreens } from '@/db/schema'
import { getUser } from '@/lib/auth/server'
import { SaveButton, CopyButton, ShareButton, NavigationArrows } from './screen-actions'
import type { Platform } from '@/types'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface ScreenDetailPageProps {
  params: Promise<{
    screenId: string
  }>
}

export async function generateMetadata({ params }: ScreenDetailPageProps): Promise<Metadata> {
  const { screenId } = await params

  if (!UUID_REGEX.test(screenId)) {
    return { title: 'Screen Not Found' }
  }

  try {
    const screen = await db
      .select({
        id: screens.id,
        appName: apps.name,
      })
      .from(screens)
      .innerJoin(apps, eq(screens.appId, apps.id))
      .where(eq(screens.id, screenId))
      .limit(1)

    if (!screen[0]) {
      return { title: 'Screen Not Found' }
    }

    return {
      title: `${screen[0].appName} Screen`,
      description: `View ${screen[0].appName} UI screen and get AI prompts to recreate it.`,
    }
  } catch {
    return { title: 'Screen Not Found' }
  }
}

export default async function ScreenDetailPage({ params }: ScreenDetailPageProps) {
  const { screenId } = await params

  if (!UUID_REGEX.test(screenId)) {
    notFound()
  }

  // Fetch screen with app info
  const screenResult = await db
    .select({
      screen: screens,
      app: apps,
    })
    .from(screens)
    .innerJoin(apps, eq(screens.appId, apps.id))
    .where(eq(screens.id, screenId))
    .limit(1)

  if (!screenResult[0]) {
    notFound()
  }

  const { screen, app } = screenResult[0]
  const platform = app.platform as Platform

  // Fetch patterns for this screen
  const patterns = await db
    .select({ pattern: screenPatterns.pattern })
    .from(screenPatterns)
    .where(eq(screenPatterns.screenId, screenId))

  // Fetch elements for this screen
  const elements = await db
    .select({ element: screenElements.element })
    .from(screenElements)
    .where(eq(screenElements.screenId, screenId))

  // Get all tags (patterns + elements combined)
  const allTags = [
    ...patterns.map(p => p.pattern),
    ...elements.map(e => e.element),
  ]

  // Check if user has saved this screen
  const user = await getUser()
  let isSaved = false
  if (user) {
    const saved = await db
      .select({ id: savedScreens.id })
      .from(savedScreens)
      .where(and(eq(savedScreens.userId, user.id), eq(savedScreens.screenId, screenId)))
      .limit(1)
    isSaved = saved.length > 0
  }

  // Fetch prev/next screens from the same app for navigation
  // Use (uploadDate, id) compound ordering to handle ties deterministically
  const currentDate = screen.uploadDate ?? new Date()
  const [prevScreen, nextScreen] = await Promise.all([
    db
      .select({ id: screens.id })
      .from(screens)
      .where(
        and(
          eq(screens.appId, app.id),
          or(
            lt(screens.uploadDate, currentDate),
            and(eq(screens.uploadDate, currentDate), lt(screens.id, screenId))
          )
        )
      )
      .orderBy(desc(screens.uploadDate), desc(screens.id))
      .limit(1),
    db
      .select({ id: screens.id })
      .from(screens)
      .where(
        and(
          eq(screens.appId, app.id),
          or(
            gt(screens.uploadDate, currentDate),
            and(eq(screens.uploadDate, currentDate), gt(screens.id, screenId))
          )
        )
      )
      .orderBy(screens.uploadDate, screens.id)
      .limit(1),
  ])

  return (
    <div className="fixed inset-0 z-50 bg-[#1a1a1a]">
      {/* Top Header Bar */}
      <header className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-4 py-3 md:px-6">
        {/* Left: App Info */}
        <Link
          href={`/apps/${app.slug}/latest/screens`}
          className="flex items-center gap-3 group"
        >
          <div className="size-10 relative flex-shrink-0 rounded-[22%] overflow-hidden bg-white/10">
            {app.iconUrl ? (
              <Image
                src={app.iconUrl}
                alt={app.name}
                fill
                className="object-cover"
              />
            ) : (
              <div className="size-full flex items-center justify-center">
                <span className="text-white/60 text-sm font-medium">
                  {app.name[0]?.toUpperCase()}
                </span>
              </div>
            )}
          </div>
          <span className="text-white text-sm font-medium group-hover:underline">
            {app.name}
          </span>
        </Link>

        {/* Right: Action Buttons */}
        <div className="flex items-center gap-1">
          <ShareButton screenId={screenId} />
          <Link
            href={`/apps/${app.slug}/latest/screens`}
            className="flex items-center justify-center size-10 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="size-5" />
          </Link>
        </div>
      </header>

      {/* Navigation Arrows */}
      <NavigationArrows
        prevScreenId={prevScreen[0]?.id || null}
        nextScreenId={nextScreen[0]?.id || null}
      />

      {/* Main Content - Screen Image */}
      <main className="h-full flex items-center justify-center px-20 py-20">
        <div
          className="relative h-full max-h-[85vh]"
          style={{ aspectRatio: platform === 'web' ? '1.6 / 1' : '0.462544 / 1' }}
        >
          {/* Screen Frame */}
          <div className={`relative h-full w-full ${platform === 'web' ? 'rounded-xl' : 'rounded-[40px]'} overflow-hidden bg-black shadow-2xl ring-1 ring-white/10`}>
            {screen.imageUrl ? (
              <Image
                src={screen.imageUrl}
                alt={`${app.name} screen`}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 80vw, 40vw"
                priority
              />
            ) : (
              <div className="size-full flex items-center justify-center bg-neutral-800">
                <span className="text-white/40">No image</span>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Bottom Bar */}
      <footer className="absolute bottom-0 left-0 right-0 z-10 px-4 py-4 md:px-6">
        <div className="flex items-center justify-between">
          {/* Left: Tags */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
            <span className="text-white/50 text-sm shrink-0">Found in</span>
            {allTags.length > 0 ? (
              allTags.slice(0, 5).map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1.5 rounded-full bg-white/10 text-white text-sm whitespace-nowrap"
                >
                  {tag}
                </span>
              ))
            ) : (
              <span className="px-3 py-1.5 rounded-full bg-white/10 text-white text-sm">
                {platform === 'ios' ? 'iOS App' : 'Web App'}
              </span>
            )}
          </div>

          {/* Right: Action Buttons */}
          <div className="flex items-center gap-2 shrink-0 ml-4">
            <SaveButton screenId={screenId} imageUrl={screen.imageUrl} isSaved={isSaved} />
            <CopyButton imageUrl={screen.imageUrl} />
            <button className="flex items-center justify-center size-10 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors">
              <MoreHorizontal className="size-5" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}
