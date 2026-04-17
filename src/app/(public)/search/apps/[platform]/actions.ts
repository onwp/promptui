'use server'

import { searchApps } from '@/lib/queries/search'
import { MAX_SEARCH_FILTER_ITEMS, MAX_SEARCH_QUERY_LENGTH } from '@/lib/constants'
import type { Platform, App } from '@/types'

const VALID_PLATFORMS: readonly string[] = ['ios', 'web']
const MAX_OFFSET = 10_000

export async function loadMoreSearchResults(
  platform: Platform,
  offset: number,
  query?: string,
  categories?: string[],
  patterns?: string[],
  elements?: string[]
): Promise<App[]> {
  if (!VALID_PLATFORMS.includes(platform)) return []
  if (!Number.isInteger(offset) || offset < 0 || offset > MAX_OFFSET) return []
  if (query && query.length > MAX_SEARCH_QUERY_LENGTH) return []
  if (categories && categories.length > MAX_SEARCH_FILTER_ITEMS) return []
  if (patterns && patterns.length > MAX_SEARCH_FILTER_ITEMS) return []
  if (elements && elements.length > MAX_SEARCH_FILTER_ITEMS) return []

  return searchApps({
    platform,
    query: query?.slice(0, MAX_SEARCH_QUERY_LENGTH),
    categories: categories?.slice(0, MAX_SEARCH_FILTER_ITEMS),
    patterns: patterns?.slice(0, MAX_SEARCH_FILTER_ITEMS),
    elements: elements?.slice(0, MAX_SEARCH_FILTER_ITEMS),
    offset,
  })
}
