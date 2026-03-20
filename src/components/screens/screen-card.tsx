'use client'

import Image from 'next/image'
import Link from 'next/link'
import type { Screen } from '@/types'

interface ScreenCardProps {
  screen: Screen
  onClick?: () => void
  onSave?: () => void
  isSaved?: boolean
  showHighlightBadge?: boolean
  platform?: 'ios' | 'web'
}

export function ScreenCard({ screen, onClick, onSave, isSaved, showHighlightBadge, platform = 'ios' }: ScreenCardProps) {
  const isWeb = platform === 'web'
  const borderRadius = isWeb ? 'rounded-lg' : 'rounded-[28px]'

  return (
    <div className="flex flex-col gap-y-4">
      <div
        className={`group relative ${borderRadius} overflow-hidden`}
        onClick={onClick}
      >
        {/* Screen Image - AppSource exact style: aspect 10/14 container */}
        <Link
          href={`/screens/${screen.id}`}
          className={`${borderRadius} relative block overflow-hidden`}
          style={{ aspectRatio: isWeb ? '1.6 / 1' : '0.462544 / 1' }}
        >
          {screen.imageUrl ? (
            <Image
              src={screen.imageUrl}
              alt="Screen screenshot"
              fill
              className={`${borderRadius} size-full bg-secondary object-cover object-top`}
              sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 20vw"
              unoptimized
            />
          ) : (
            <div className={`${borderRadius} size-full bg-secondary flex items-center justify-center`}>
              <span className="text-caption text-muted-foreground">No image</span>
            </div>
          )}
        </Link>

        {/* Hover Overlay */}
        <div className={`absolute inset-0 z-0 hidden md:block ${borderRadius} bg-black/20 group-focus-within:opacity-100 group-hover:opacity-100 opacity-0 transition-opacity ease-out pointer-events-none`} />

        {/* Highlight Badge - AppSource glass morphism style */}
        {showHighlightBadge && screen.isHighlight && (
          <div className="absolute left-4 top-4 group-focus-within:opacity-0 group-hover:opacity-0 opacity-100 transition-opacity ease-out">
            <div className="badge-highlight">
              Highlight
            </div>
          </div>
        )}

        {/* Selection Circle - Shows on hover (top left) - AppSource exact */}
        <button
          type="button"
          aria-pressed={isSaved}
          data-state={isSaved ? 'on' : 'off'}
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onSave?.()
          }}
          className={`absolute left-4 top-4 hidden md:flex size-8 items-center justify-center shadow-sm rounded-full border-[3px] ${
            isSaved ? 'border-blue-500 bg-blue-500' : 'border-white'
          } focus-visible:ring-4 focus-visible:ring-blue-500/50 group-focus-within:opacity-100 group-hover:opacity-100 opacity-0 transition-opacity ease-out`}
        >
          {isSaved && (
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="white" strokeWidth="2">
              <path d="M3.73145 9.78036L8.09272 14.4652L16.2701 5.68115" />
            </svg>
          )}
        </button>

        {/* More Button - Shows on hover (top right) - AppSource exact */}
        <div className="absolute right-4 top-5 hidden md:flex group-focus-within:opacity-100 group-hover:opacity-100 opacity-0 transition-opacity ease-out">
          <button className="size-6 focus-visible:ring-4 focus-visible:ring-blue-500/50">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none" className="size-full text-white drop-shadow-sm">
              <rect x="3" y="8.5" width="3" height="3" fill="currentColor" />
              <path d="M8.5 8.5H11.5V11.5H8.5V8.5Z" fill="currentColor" />
              <rect x="14" y="8.5" width="3" height="3" fill="currentColor" />
            </svg>
          </button>
        </div>

        {/* Bottom Action Buttons - AppSource slide up animation */}
        <div className="absolute bottom-4 left-4 right-4 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 translate-y-4 opacity-0 transition-all duration-300 ease-out">
          <div className="hidden grid-cols-2 justify-items-stretch gap-x-2 md:grid">
            {/* Save Button - AppSource exact */}
            <button
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onSave?.()
              }}
              className="btn-primary cursor-pointer"
            >
              <span className="flex items-center justify-center gap-x-2">
                <span className="truncate">Save</span>
              </span>
            </button>

            {/* Copy Button - AppSource ghost style */}
            <button className="btn-ghost cursor-pointer">
              <span className="flex items-center justify-center gap-x-2">
                <span className="truncate">Copy</span>
              </span>
            </button>
          </div>
        </div>

        {/* Inset border shadow for mobile screens - AppSource exact */}
        {!isWeb && (
          <div className="absolute inset-0 rounded-[28px] pointer-events-none shadow-[inset_0_0_0_1px_rgba(0,0,0,0.1)]" />
        )}
      </div>
    </div>
  )
}
