'use client'

import Image from 'next/image'
import Link from 'next/link'
import type { App } from '@/types'

interface AppCardProps {
  app: App
  screenUrl?: string
}

export function AppCard({ app, screenUrl }: AppCardProps) {
  const appUrl = `/apps/${app.slug}/${app.versions?.[0]?.id || 'latest'}/screens`
  const isWeb = app.platform === 'web'

  return (
    <Link href={appUrl} className="group/cell relative flex flex-col gap-y-4">
      {/* Card Container - AppSource exact: gray rounded container with aspect ratio */}
      <div className={`relative overflow-hidden rounded-[28px] bg-[#1a1a1a] transition-colors duration-200 group-hover/cell:bg-[#222] ${isWeb ? 'aspect-square' : 'aspect-[11/14] 2xl:aspect-[10/14]'}`}>
        {/* New Badge - AppSource style: top-left with 16px offset */}
        {app.isNew && (
          <div className="pointer-events-none absolute left-4 top-4 z-10">
            <div className="inline-flex items-center justify-center rounded-lg px-2 py-1 bg-[#27272a] text-foreground backdrop-blur-sm text-caption-bold">
              New
            </div>
          </div>
        )}

        {/* Screenshot Container */}
        {isWeb ? (
          /* Web: Square card with centered landscape screenshot */
          <div className="flex size-full items-center justify-center px-[9%]">
            {screenUrl ? (
              <div className="relative rounded-lg overflow-hidden shadow-sm" style={{ height: '51%', aspectRatio: '1.6016 / 1' }}>
                <Image
                  src={screenUrl}
                  alt={`${app.name} screenshot`}
                  fill
                  className="object-cover object-top"
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  unoptimized
                />
              </div>
            ) : (
              <div className="rounded-lg bg-muted/50 flex items-center justify-center" style={{ height: '51%', aspectRatio: '1.6016 / 1' }}>
                <span className="text-caption text-muted-foreground">No preview</span>
              </div>
            )}
          </div>
        ) : (
          /* iOS: Phone inside gray container - AppSource exact: 85% height, 25% horizontal padding */
          <div className="flex size-full items-center justify-center px-[25%] 2xl:px-[22.5%]">
            <div className="relative overflow-hidden rounded-[28px]" style={{ height: '85%', aspectRatio: '0.462544 / 1' }}>
              {screenUrl ? (
                <Image
                  src={screenUrl}
                  alt={`${app.name} screenshot`}
                  fill
                  className="object-cover object-top rounded-[28px]"
                  sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  unoptimized
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-muted/30 rounded-[28px]">
                  <span className="text-caption text-muted-foreground">No preview</span>
                </div>
              )}
              {/* Inset border for phone screen */}
              <div className="absolute inset-0 rounded-[28px] pointer-events-none shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]" />
            </div>
          </div>
        )}
      </div>

      {/* App Info - AppSource exact: gap-x-2 (8px), 40px icon */}
      <section className="flex w-full items-center gap-x-2">
        {/* App Icon - 40px with 30% border radius */}
        <div className="relative flex-shrink-0">
          {app.iconUrl ? (
            <Image
              src={app.iconUrl}
              alt={`${app.name} icon`}
              width={40}
              height={40}
              className="rounded-[30%]"
              unoptimized
            />
          ) : (
            <div className="h-10 w-10 rounded-[30%] bg-muted flex items-center justify-center">
              <span className="text-compact-bold">{app.name[0]}</span>
            </div>
          )}
        </div>

        {/* Text - AppSource typography */}
        <div className="flex min-w-0 grow flex-col">
          <h3 className="truncate text-compact-bold">{app.name}</h3>
          {app.tagline && (
            <p className="truncate text-caption text-muted-foreground">{app.tagline}</p>
          )}
        </div>
      </section>
    </Link>
  )
}
