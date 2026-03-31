import { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq, and, desc, sql, inArray } from 'drizzle-orm'
import { db } from '@/db'
import { collections, collectionScreens, userProfiles, screens, apps } from '@/db/schema'
import { Header } from '@/components/layout'
import { CollectionCard, type CollectionCardData } from '@/components/shared/collection-card'
import { getHeaderUser } from '@/lib/auth/server'
import type { Platform } from '@/types'

// Revalidate every 60s — community collections don't change frequently
export const revalidate = 60

type CommunityType = 'mobile' | 'web'
type CommunityFilter = 'featured' | 'popular' | 'latest'

interface CommunityPageProps {
  params: Promise<{
    type: CommunityType
    filter: CommunityFilter
  }>
}

export async function generateMetadata({ params }: CommunityPageProps): Promise<Metadata> {
  const { type, filter } = await params
  const typeLabel = type === 'mobile' ? 'Mobile' : 'Web'
  const filterLabel = filter.charAt(0).toUpperCase() + filter.slice(1)

  return {
    title: `${filterLabel} ${typeLabel} Collections - Community`,
    description: `Browse ${filter} community collections of ${typeLabel.toLowerCase()} UI designs.`,
  }
}

const filterOptions = [
  { value: 'featured', label: 'Featured' },
  { value: 'popular', label: 'Popular' },
  { value: 'latest', label: 'Latest' },
] as const

const VALID_TYPES = ['mobile', 'web'] as const
const VALID_FILTERS = ['featured', 'popular', 'latest'] as const

export default async function CommunityPage({ params }: CommunityPageProps) {
  const { type, filter } = await params
  if (!VALID_TYPES.includes(type as typeof VALID_TYPES[number]) || !VALID_FILTERS.includes(filter as typeof VALID_FILTERS[number])) {
    notFound()
  }
  const headerUser = await getHeaderUser()
  const platformFilter: Platform = type === 'web' ? 'web' : 'ios'

  // Step 1: Fetch public collections with owner info
  // Platform-filtered screen count subquery ensures sort order matches displayed counts
  const platformScreenCountSql = sql<number>`(
    SELECT count(*)::int FROM collection_screens cs
    INNER JOIN screens s ON cs.screen_id = s.id
    INNER JOIN apps a ON s.app_id = a.id
    WHERE cs.collection_id = ${collections.id} AND a.platform = ${platformFilter}
  )`

  const publicCollections = await db
    .select({
      id: collections.id,
      name: collections.name,
      description: collections.description,
      userId: collections.userId,
      createdAt: collections.createdAt,
      ownerDisplayName: userProfiles.displayName,
      ownerAvatarUrl: userProfiles.avatarUrl,
    })
    .from(collections)
    .leftJoin(userProfiles, eq(collections.userId, userProfiles.id))
    .where(eq(collections.isPublic, true))
    .orderBy(
      filter === 'latest'
        ? desc(collections.createdAt)
        : sql`${platformScreenCountSql} DESC`
    )
    .limit(24)

  if (publicCollections.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Header user={headerUser} />
        <div className="app-container py-8">
          <h1 className="text-2xl font-bold mb-6">Community Collections</h1>
          <NavigationBar type={type} filter={filter} />
          <div className="rounded-xl bg-secondary p-12 text-center">
            <p className="text-muted-foreground">
              No public collections yet. Be the first to share yours!
            </p>
          </div>
        </div>
      </div>
    )
  }

  // Step 2: Get screen counts and preview screens for each collection
  const collectionIds = publicCollections.map((c) => c.id)

  // Get screen counts per collection, filtered by platform
  const screenCounts = await db
    .select({
      collectionId: collectionScreens.collectionId,
      count: sql<number>`count(*)::int`,
    })
    .from(collectionScreens)
    .innerJoin(screens, eq(collectionScreens.screenId, screens.id))
    .innerJoin(apps, eq(screens.appId, apps.id))
    .where(
      and(
        inArray(collectionScreens.collectionId, collectionIds),
        eq(apps.platform, platformFilter)
      )
    )
    .groupBy(collectionScreens.collectionId)

  const countMap = new Map(screenCounts.map((sc) => [sc.collectionId, sc.count]))

  // Get up to 3 preview screens per collection, filtered by platform
  // We fetch all screens for these collections and pick first 3 per collection
  const previewScreensRaw = await db
    .select({
      collectionId: collectionScreens.collectionId,
      screenId: screens.id,
      thumbnailUrl: screens.thumbnailUrl,
      imageUrl: screens.imageUrl,
    })
    .from(collectionScreens)
    .innerJoin(screens, eq(collectionScreens.screenId, screens.id))
    .innerJoin(apps, eq(screens.appId, apps.id))
    .where(
      and(
        inArray(collectionScreens.collectionId, collectionIds),
        eq(apps.platform, platformFilter)
      )
    )
    .orderBy(collectionScreens.addedAt)
    .limit(Math.min(collectionIds.length * 10, 300))

  // Group preview screens by collection (max 3 each)
  const previewMap = new Map<string, { id: string; thumbnailUrl: string | null; imageUrl: string }[]>()
  for (const row of previewScreensRaw) {
    const existing = previewMap.get(row.collectionId) || []
    if (existing.length < 3) {
      existing.push({
        id: row.screenId,
        thumbnailUrl: row.thumbnailUrl,
        imageUrl: row.imageUrl,
      })
      previewMap.set(row.collectionId, existing)
    }
  }

  // Step 3: Build card data (already sorted by DB query)
  const collectionCards: CollectionCardData[] = publicCollections.map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    screenCount: countMap.get(c.id) || 0,
    owner: {
      displayName: c.ownerDisplayName,
      avatarUrl: c.ownerAvatarUrl,
    },
    previewScreens: previewMap.get(c.id) || [],
  }))

  return (
    <div className="min-h-screen bg-background">
      <Header user={headerUser} />

      <div className="app-container py-8">
        <h1 className="text-2xl font-bold mb-6">Community Collections</h1>

        <NavigationBar type={type} filter={filter} />

        {/* Collection Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {collectionCards.map((collection) => (
            <CollectionCard key={collection.id} collection={collection} />
          ))}
        </div>
      </div>
    </div>
  )
}

function NavigationBar({ type, filter }: { type: CommunityType; filter: CommunityFilter }) {
  return (
    <div className="flex items-center gap-6 mb-6">
      {/* Type Toggle - Pill Style */}
      <div className="flex items-center bg-secondary rounded-full p-1">
        <Link
          href={`/community/mobile/${filter}`}
          className={`px-3 py-1 text-compact-bold rounded-full transition-all ${
            type === 'mobile'
              ? 'bg-background text-foreground'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Mobile
        </Link>
        <Link
          href={`/community/web/${filter}`}
          className={`px-3 py-1 text-compact-bold rounded-full transition-all ${
            type === 'web'
              ? 'bg-background text-foreground'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Web
        </Link>
      </div>

      {/* Divider */}
      <div className="h-5 w-px bg-border" />

      {/* Filter Tabs - Underline Style */}
      <div className="flex items-center gap-6">
        {filterOptions.map((option) => (
          <Link
            key={option.value}
            href={`/community/${type}/${option.value}`}
            className={`tab-underline ${
              filter === option.value
                ? 'tab-underline-active'
                : 'tab-underline-inactive'
            }`}
          >
            {option.label}
          </Link>
        ))}
      </div>
    </div>
  )
}
