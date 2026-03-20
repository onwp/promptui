'use client'

import Image from 'next/image'
import Link from 'next/link'
import type { Flow, Screen } from '@/types'

interface FlowCardProps {
  flow: Flow & { screens?: Screen[]; screenCount: number }
  appSlug?: string
}

export function FlowCard({ flow, appSlug }: FlowCardProps) {
  const previewScreens = flow.screens?.slice(0, 4) || []

  return (
    <Link
      href={`/flows/${flow.id}`}
      className="group flex flex-col gap-y-3"
    >
      {/* Preview Thumbnails Strip */}
      <div className="relative rounded-2xl overflow-hidden bg-secondary p-3">
        {previewScreens.length > 0 ? (
          <div className="flex gap-x-2 overflow-hidden">
            {previewScreens.map((screen) => (
              <div
                key={screen.id}
                className="relative flex-shrink-0 rounded-xl overflow-hidden bg-muted"
                style={{ width: 80, aspectRatio: '0.462544 / 1' }}
              >
                {screen.thumbnailUrl || screen.imageUrl ? (
                  <Image
                    src={screen.thumbnailUrl || screen.imageUrl}
                    alt=""
                    fill
                    className="object-cover object-top"
                    sizes="80px"
                    unoptimized
                  />
                ) : (
                  <div className="size-full bg-muted" />
                )}
                <div className="absolute inset-0 rounded-xl pointer-events-none shadow-[inset_0_0_0_1px_rgba(0,0,0,0.1)]" />
              </div>
            ))}
            {flow.screenCount > 4 && (
              <div
                className="flex-shrink-0 rounded-xl bg-muted flex items-center justify-center"
                style={{ width: 80, aspectRatio: '0.462544 / 1' }}
              >
                <span className="text-caption text-muted-foreground">
                  +{flow.screenCount - 4}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div
            className="flex items-center justify-center rounded-xl bg-muted"
            style={{ aspectRatio: '2.5 / 1' }}
          >
            <span className="text-caption text-muted-foreground">No screens</span>
          </div>
        )}

        {/* Hover Overlay */}
        <div className="absolute inset-0 z-0 hidden md:block rounded-2xl bg-black/10 group-focus-within:opacity-100 group-hover:opacity-100 opacity-0 transition-opacity ease-out pointer-events-none" />
      </div>

      {/* Flow Info */}
      <div className="flex flex-col gap-y-0.5 px-1">
        <h3 className="text-compact-bold text-foreground truncate group-hover:underline">
          {flow.name}
        </h3>
        <div className="flex items-center gap-x-2 text-caption text-muted-foreground">
          {flow.flowAction && (
            <>
              <span className="truncate">{flow.flowAction}</span>
              <span className="shrink-0">·</span>
            </>
          )}
          <span className="shrink-0">
            {flow.screenCount} {flow.screenCount === 1 ? 'screen' : 'screens'}
          </span>
        </div>
      </div>
    </Link>
  )
}
