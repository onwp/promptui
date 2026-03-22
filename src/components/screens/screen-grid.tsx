'use client'

import { useMemo } from 'react'
import { ScreenCard } from './screen-card'
import { Skeleton } from '@/components/ui/skeleton'
import type { Screen, Platform } from '@/types'

interface ScreenGridProps {
  screens: Screen[]
  appName?: string
  isLoading?: boolean
  onScreenClick?: (screenId: string) => void
  onSaveScreen?: (screenId: string) => void
  savedScreenIds?: string[]
  platform?: Platform
  showHighlightBadge?: boolean
}

export function ScreenGrid({
  screens,
  appName,
  isLoading,
  onScreenClick,
  onSaveScreen,
  savedScreenIds = [],
  platform = 'ios',
  showHighlightBadge = false,
}: ScreenGridProps) {
  const savedSet = useMemo(() => new Set(savedScreenIds), [savedScreenIds])
  const isWeb = platform === 'web'

  // Responsive grid for screens - exact CSS custom properties approach
  const gridClass = isWeb
    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-12'
    : 'screens-grid'

  if (isLoading) {
    return (
      <div className={gridClass}>
        {Array.from({ length: isWeb ? 6 : 12 }).map((_, i) => (
          <ScreenCardSkeleton key={i} platform={platform} />
        ))}
      </div>
    )
  }

  if (screens.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-12 text-center">
        <p className="text-muted-foreground">No screens found.</p>
      </div>
    )
  }

  return (
    <div className={gridClass}>
      {screens.map((screen) => (
        <ScreenCard
          key={screen.id}
          screen={screen}
          appName={appName || screen.app?.name}
          onClick={() => onScreenClick?.(screen.id)}
          onSave={() => onSaveScreen?.(screen.id)}
          isSaved={savedSet.has(screen.id)}
          showHighlightBadge={showHighlightBadge}
          platform={platform}
        />
      ))}
    </div>
  )
}

function ScreenCardSkeleton({ platform = 'ios' }: { platform?: Platform }) {
  const isWeb = platform === 'web'
  const aspectRatio = isWeb ? '1.6 / 1' : '10 / 14'
  const borderRadius = isWeb ? 'rounded-lg' : 'rounded-[28px]'

  return (
    <div className="flex flex-col gap-y-4">
      <Skeleton className={`${borderRadius}`} style={{ aspectRatio }} />
    </div>
  )
}
