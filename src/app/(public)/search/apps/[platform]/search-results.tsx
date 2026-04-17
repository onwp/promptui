'use client'

import { useState, useTransition } from 'react'
import { useSearchParams } from 'next/navigation'
import { AppGrid } from '@/components/apps'
import { loadMoreSearchResults } from './actions'
import { APPS_PAGE_SIZE } from '@/lib/constants'
import type { App, Platform } from '@/types'

interface SearchResultsProps {
  initialApps: App[]
  platform: Platform
}

/**
 * "Load more" for search results. The parent remounts us with a `key` derived
 * from the search parameters, so state reset is handled by React instead of
 * an effect comparing prop shapes.
 */
export function SearchResults({ initialApps, platform }: SearchResultsProps) {
  const searchParams = useSearchParams()
  const [apps, setApps] = useState(initialApps)
  const [hasMore, setHasMore] = useState(initialApps.length === APPS_PAGE_SIZE)
  const [isPending, startTransition] = useTransition()

  const query = searchParams.get('q') || undefined
  const categories = searchParams.get('category')?.split(',').filter(Boolean)
  const patterns = searchParams.get('pattern')?.split(',').filter(Boolean)
  const elements = searchParams.get('element')?.split(',').filter(Boolean)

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
