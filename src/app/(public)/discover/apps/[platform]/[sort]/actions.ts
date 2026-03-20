'use server'

import { fetchAppsWithMeta } from '@/lib/queries/apps'
import type { Platform, App } from '@/types'

const PAGE_SIZE = 24
const VALID_PLATFORMS = ['ios', 'web'] as const
const VALID_SORTS = ['latest', 'popular', 'top'] as const

export async function loadMoreApps(
  platform: Platform,
  sort: string,
  offset: number,
  category?: string
): Promise<App[]> {
  // Runtime input validation
  if (!VALID_PLATFORMS.includes(platform as typeof VALID_PLATFORMS[number])) {
    return []
  }
  if (!VALID_SORTS.includes(sort as typeof VALID_SORTS[number])) {
    sort = 'latest'
  }
  if (!Number.isInteger(offset) || offset < 0 || offset > 10000) {
    return []
  }
  if (category && category.length > 100) {
    return []
  }

  return fetchAppsWithMeta({
    platform,
    sort,
    limit: PAGE_SIZE,
    offset,
    category,
  })
}
