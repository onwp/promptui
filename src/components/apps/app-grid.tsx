'use client'

import { AppCard } from './app-card'
import { Skeleton } from '@/components/ui/skeleton'
import type { App, Platform } from '@/types'

interface AppGridProps {
  apps: App[]
  isLoading?: boolean
  platform?: Platform
}

export function AppGrid({ apps, isLoading, platform = 'ios' }: AppGridProps) {
  // AppSource exact grid: 4 columns on desktop, 24px gap
  // iOS: 4 -> 3 -> 2 -> 1 columns
  // Web: 3 -> 2 -> 1 columns
  const gridClass = platform === 'web'
    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
    : 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6'

  if (isLoading) {
    return (
      <div className={gridClass}>
        {Array.from({ length: platform === 'web' ? 6 : 8 }).map((_, i) => (
          <AppCardSkeleton key={i} platform={platform} />
        ))}
      </div>
    )
  }

  if (apps.length === 0) {
    return (
      <div className="rounded-xl bg-secondary p-12 text-center">
        <p className="text-compact text-muted-foreground">No apps found. Try adjusting your filters.</p>
      </div>
    )
  }

  return (
    <div className={gridClass}>
      {apps.map((app) => (
        <AppCard key={app.id} app={app} screenUrl={app.previewUrl} />
      ))}
    </div>
  )
}

function AppCardSkeleton({ platform = 'ios' }: { platform?: Platform }) {
  return (
    <div className="flex flex-col gap-y-4">
      {/* Card skeleton - AppSource style gray container with aspect ratio */}
      <div className={`rounded-[28px] bg-[#1a1a1a] overflow-hidden ${platform === 'web' ? 'aspect-square' : 'aspect-[11/14] 2xl:aspect-[10/14]'}`}>
        <div className="flex size-full items-center justify-center px-[25%] 2xl:px-[22.5%]">
          <Skeleton
            className={platform === 'web' ? 'aspect-[16/10] rounded-lg' : 'rounded-[28px]'}
            style={platform === 'ios' ? { height: '85%', aspectRatio: '0.462544 / 1' } : undefined}
          />
        </div>
      </div>
      {/* Info skeleton */}
      <div className="flex items-center gap-x-2">
        <Skeleton className="h-10 w-10 rounded-[30%]" />
        <div className="flex-1 space-y-1">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-3 w-32" />
        </div>
      </div>
    </div>
  )
}
