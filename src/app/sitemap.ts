import type { MetadataRoute } from 'next'
import { sql, asc } from 'drizzle-orm'
import { db } from '@/db'
import { apps } from '@/db/schema'

const APPS_PER_SITEMAP = 5000
const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://promptui.com'

/**
 * Generate sitemap index entries. Next.js calls this to discover
 * how many sitemap files exist: /sitemap/0.xml, /sitemap/1.xml, etc.
 */
export async function generateSitemaps() {
  try {
    const result = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(apps)
    const totalApps = result[0]?.count || 0
    const sitemapCount = Math.max(1, Math.ceil(totalApps / APPS_PER_SITEMAP))

    return Array.from({ length: sitemapCount }, (_, i) => ({ id: i }))
  } catch {
    return [{ id: 0 }]
  }
}

export default async function sitemap({ id }: { id: number }): Promise<MetadataRoute.Sitemap> {
  // Static pages only in the first sitemap
  const staticPages: MetadataRoute.Sitemap = id === 0
    ? [
        { url: baseUrl, changeFrequency: 'daily', priority: 1 },
        { url: `${baseUrl}/discover/apps/ios/latest`, changeFrequency: 'daily', priority: 0.9 },
        { url: `${baseUrl}/discover/apps/web/latest`, changeFrequency: 'daily', priority: 0.9 },
        { url: `${baseUrl}/discover/apps/ios/popular`, changeFrequency: 'daily', priority: 0.8 },
        { url: `${baseUrl}/discover/apps/web/popular`, changeFrequency: 'daily', priority: 0.8 },
        { url: `${baseUrl}/pricing`, changeFrequency: 'monthly', priority: 0.5 },
        { url: `${baseUrl}/community/mobile/featured`, changeFrequency: 'daily', priority: 0.7 },
        { url: `${baseUrl}/community/web/featured`, changeFrequency: 'daily', priority: 0.7 },
      ]
    : []

  // Dynamic app pages — paginated
  let appPages: MetadataRoute.Sitemap = []
  try {
    const pageApps = await db
      .select({ slug: apps.slug, updatedAt: apps.updatedAt })
      .from(apps)
      .orderBy(asc(apps.id))
      .limit(APPS_PER_SITEMAP)
      .offset(id * APPS_PER_SITEMAP)

    appPages = pageApps.map((app) => ({
      url: `${baseUrl}/apps/${app.slug}/latest/screens`,
      lastModified: app.updatedAt ?? undefined,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    }))
  } catch {
    // DB unavailable during build — return static pages only
  }

  return [...staticPages, ...appPages]
}
