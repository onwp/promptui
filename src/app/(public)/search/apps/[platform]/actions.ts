'use server'

import { searchApps } from '@/lib/queries/search'
import type { Platform, App } from '@/types'

const VALID_PLATFORMS = ['ios', 'web'] as const

export async function loadMoreSearchResults(
  platform: Platform,
  offset: number,
  query?: string,
  categories?: string[],
  patterns?: string[],
  elements?: string[]
): Promise<App[]> {
  // Runtime input validation
  if (!VALID_PLATFORMS.includes(platform as typeof VALID_PLATFORMS[number])) {
    return []
  }
  if (!Number.isInteger(offset) || offset < 0 || offset > 10000) {
    return []
  }
  if (query && query.length > 200) return []
  if (categories && categories.length > 20) return []
  if (patterns && patterns.length > 20) return []
  if (elements && elements.length > 20) return []

  return searchApps({
    platform,
    query: query?.slice(0, 200),
    categories: categories?.slice(0, 20),
    patterns: patterns?.slice(0, 20),
    elements: elements?.slice(0, 20),
    offset,
  })
}
