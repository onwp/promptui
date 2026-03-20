'use client'

import { useState, useTransition, useEffect, useMemo } from 'react'
import { AppGrid } from '@/components/apps'
import { loadMoreApps } from './actions'
import type { App, Platform } from '@/types'

interface AppGridWithPaginationProps {
  initialApps: App[]
  platform: Platform
  sort: string
  category?: string
}

export function AppGridWithPagination({
  initialApps,
  platform,
  sort,
  category
}: AppGridWithPaginationProps) {
  const [apps, setApps] = useState(initialApps)
  const [hasMore, setHasMore] = useState(initialApps.length === 24)
  const [isPending, startTransition] = useTransition()

  // Stable key for detecting actual data changes (not reference changes)
  const initialAppsKey = useMemo(
    () => initialApps.map(a => a.id).join(','),
    [initialApps]
  )

  // Reset when initialApps actually changes (e.g., category filter changed)
  useEffect(() => {
    setApps(initialApps)
    setHasMore(initialApps.length === 24)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAppsKey])

  const handleLoadMore = () => {
    startTransition(async () => {
      const newApps = await loadMoreApps(platform, sort, apps.length, category)
      if (newApps.length === 0) {
        setHasMore(false)
      } else {
        setApps(prev => {
          const existingIds = new Set(prev.map(app => app.id))
          const uniqueNewApps = newApps.filter(app => !existingIds.has(app.id))
          return [...prev, ...uniqueNewApps]
        })
        if (newApps.length < 24) {
          setHasMore(false)
        }
      }
    })
  }

  return (
    <>
      <AppGrid apps={apps} isLoading={false} platform={platform} />

      {hasMore && apps.length > 0 && (
        <div className="flex justify-center mt-8">
          <button
            onClick={handleLoadMore}
            disabled={isPending}
            className="px-6 py-2 text-sm font-medium text-muted-foreground hover:text-foreground border rounded-lg transition-colors disabled:opacity-50"
          >
            {isPending ? 'Loading...' : 'Load more'}
          </button>
        </div>
      )}
    </>
  )
}
