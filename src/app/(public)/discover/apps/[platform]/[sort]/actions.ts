'use server'

import { fetchAppsWithMeta } from '@/lib/queries/apps'
import { APPS_PAGE_SIZE } from '@/lib/constants'
import type { Platform, App } from '@/types'

const VALID_PLATFORMS: readonly string[] = ['ios', 'web']
const VALID_SORTS: readonly string[] = ['latest', 'popular', 'top']
const MAX_OFFSET = 10_000
const MAX_CATEGORY_LENGTH = 100

export async function loadMoreApps(
  platform: Platform,
  sort: string,
  offset: number,
  category?: string
): Promise<App[]> {
  if (!VALID_PLATFORMS.includes(platform)) return []
  if (!VALID_SORTS.includes(sort)) {
    sort = 'latest'
  }
  if (!Number.isInteger(offset) || offset < 0 || offset > MAX_OFFSET) return []
  if (category && category.length > MAX_CATEGORY_LENGTH) return []

  return fetchAppsWithMeta({
    platform,
    sort,
    limit: APPS_PAGE_SIZE,
    offset,
    category,
  })
}
