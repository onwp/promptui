'use client'

import { useState, useTransition, useEffect, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { AppGrid } from '@/components/apps'
import { loadMoreSearchResults } from './actions'
import type { App, Platform } from '@/types'

interface SearchResultsProps {
  initialApps: App[]
  platform: Platform
}

export function SearchResults({ initialApps, platform }: SearchResultsProps) {
  const searchParams = useSearchParams()
  const [apps, setApps] = useState(initialApps)
  const [hasMore, setHasMore] = useState(initialApps.length === 24)
  const [isPending, startTransition] = useTransition()

  // Read filters from URL so we can pass them to loadMore
  const query = searchParams.get('q') || undefined
  const categories = searchParams.get('category')?.split(',').filter(Boolean)
  const patterns = searchParams.get('pattern')?.split(',').filter(Boolean)
  const elements = searchParams.get('element')?.split(',').filter(Boolean)

  // Stable key to detect when initial data changes (filters changed server-side)
  const initialAppsKey = useMemo(
    () => initialApps.map((a) => a.id).join(','),
    [initialApps]
  )

  useEffect(() => {
    setApps(initialApps)
    setHasMore(initialApps.length === 24)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAppsKey])

  const handleLoadMore = () => {
    startTransition(async () => {
      const newApps = await loadMoreSearchResults(
        platform,
        apps.length,
        query,
        categories,
        patterns,
        elements
      )
      if (newApps.length === 0) {
        setHasMore(false)
      } else {
        setApps((prev) => {
          const existingIds = new Set(prev.map((app) => app.id))
          const uniqueNewApps = newApps.filter((app) => !existingIds.has(app.id))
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
