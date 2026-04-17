'use client'

import { useState, useTransition } from 'react'
import { AppGrid } from '@/components/apps'
import { loadMoreApps } from './actions'
import { APPS_PAGE_SIZE } from '@/lib/constants'
import type { App, Platform } from '@/types'

interface AppGridWithPaginationProps {
  initialApps: App[]
  platform: Platform
  sort: string
  category?: string
}

/**
 * Wraps <AppGrid> with a "Load more" button driven by a server action.
 *
 * The parent is expected to mount this with a `key` derived from the filter
 * (platform/sort/category), so changing filters remounts and resets state —
 * that avoids `useEffect`-based resets and stale-initialApps bugs.
 */
export function AppGridWithPagination({
  initialApps,
  platform,
  sort,
  category,
}: AppGridWithPaginationProps) {
  const [apps, setApps] = useState(initialApps)
  const [hasMore, setHasMore] = useState(initialApps.length === APPS_PAGE_SIZE)
  const [isPending, startTransition] = useTransition()

  const handleLoadMore = () => {
    startTransition(async () => {
      const newApps = await loadMoreApps(platform, sort, apps.length, category)
      if (newApps.length === 0) {
        setHasMore(false)
        return
      }
      setApps(prev => {
        const existingIds = new Set(prev.map(app => app.id))
        const unique = newApps.filter(app => !existingIds.has(app.id))
        return [...prev, ...unique]
      })
      if (newApps.length < APPS_PAGE_SIZE) {
        setHasMore(false)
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
