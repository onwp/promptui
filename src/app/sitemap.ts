import type { MetadataRoute } from 'next'
import { db } from '@/db'
import { apps } from '@/db/schema'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://promptui.com'

  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    { url: baseUrl, changeFrequency: 'daily', priority: 1 },
    { url: `${baseUrl}/discover/apps/ios/latest`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/discover/apps/web/latest`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/discover/apps/ios/popular`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/discover/apps/web/popular`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/pricing`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/community/mobile/featured`, changeFrequency: 'daily', priority: 0.7 },
    { url: `${baseUrl}/community/web/featured`, changeFrequency: 'daily', priority: 0.7 },
  ]

  // Dynamic app pages
  let appPages: MetadataRoute.Sitemap = []
  try {
    const allApps = await db
      .select({ slug: apps.slug, updatedAt: apps.updatedAt })
      .from(apps)
      .limit(5000)

    appPages = allApps.map((app) => ({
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
