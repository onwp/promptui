import Link from 'next/link'
import Image from 'next/image'
import { RatingStars } from '@/components/shared'
import type { Platform } from '@/types'
import type { ReactNode } from 'react'

interface AppDetailHeaderProps {
  app: {
    id: string
    name: string
    slug: string
    platform: string
    tagline?: string | null
    iconUrl?: string | null
    rating?: string | null
    ratingCount?: number | null
  }
  platform: Platform
  categories: { category: string }[]
  /** Extra metadata items rendered after Platform/Rating/Category */
  extraMetadata?: ReactNode
  /** Rendered after the metadata row (e.g. action buttons) */
  actions?: ReactNode
}

function AppIcon({ iconUrl, appName, size }: { iconUrl?: string | null; appName: string; size: 'sm' | 'lg' }) {
  const dimension = size === 'lg' ? 'size-24' : 'size-16'
  const textClass = size === 'lg' ? 'text-title-3' : 'text-feature-bold'

  return (
    <div className={`${dimension} relative flex-shrink-0 rounded-[30%] overflow-hidden after:absolute after:inset-0 after:rounded-[30%] after:shadow-[inset_0_0_0_1px_rgba(0,0,0,0.1)]`}>
      {iconUrl ? (
        <Image
          src={iconUrl}
          alt={`${appName} icon`}
          fill
          sizes={size === 'lg' ? '96px' : '64px'}
          className="rounded-[30%] object-cover"
        />
      ) : (
        <div className="size-full bg-muted flex items-center justify-center">
          <span className={`${textClass} text-muted-foreground`}>
            {appName[0]?.toUpperCase() || '?'}
          </span>
        </div>
      )}
    </div>
  )
}

export function AppDetailHeader({ app, platform, categories, extraMetadata, actions }: AppDetailHeaderProps) {
  const appName = app.name
  const isWeb = platform === 'web'

  return (
    <section className="flex flex-col gap-y-4 pt-5 md:gap-y-6 md:pt-8">
      {/* App Icon */}
      <div className="w-fit">
        <div className="hidden md:block">
          <AppIcon iconUrl={app.iconUrl} appName={appName} size="lg" />
        </div>
        <div className="block md:hidden">
          <AppIcon iconUrl={app.iconUrl} appName={appName} size="sm" />
        </div>
      </div>

      {/* App Title */}
      <h1 className="text-title-2 md:text-title-1">
        {appName}
        {app.tagline && (
          <span className="hidden md:inline">
            &nbsp;&mdash;<br />
            <span className="inline-block max-w-[35ch] text-balance">{app.tagline}</span>
          </span>
        )}
      </h1>

      {/* PRO Banner */}
      <aside className="pro-banner">
        <div className="pro-banner-text">
          <span className="badge-pro">PRO</span>
          <span>
            Upgrade for full access to {appName} and 1,000 other apps and sites &mdash;{' '}
            <Link href="/pricing" className="underline hover:no-underline">
              Get Pro
            </Link>
          </span>
        </div>
      </aside>

      {/* Metadata Row */}
      <div className="flex gap-x-6 scrollbar-none overflow-x-auto -mx-4 -my-1 px-4 py-1 md:gap-x-8">
        <div className="flex shrink-0 flex-col gap-y-0.5">
          <p className="metadata-label">Platform</p>
          <div className="metadata-value">{isWeb ? 'Web' : 'iOS'}</div>
        </div>

        <div className="flex shrink-0 flex-col gap-y-0.5">
          <p className="metadata-label">Rating</p>
          <button className="flex items-center gap-x-2 metadata-value hover:underline">
            <RatingStars rating={parseFloat(app.rating || '0')} />
            {app.rating || '0'} ({app.ratingCount || 0})
          </button>
        </div>

        {categories.length > 0 && (
          <div className="flex shrink-0 flex-col gap-y-0.5">
            <p className="metadata-label">Category</p>
            <div className="flex gap-x-1">
              {categories.slice(0, 2).map((cat, i) => (
                <span key={cat.category}>
                  <Link
                    href={`/discover/apps/${platform}/latest?category=${encodeURIComponent(cat.category)}`}
                    className="metadata-value hover:underline"
                  >
                    {cat.category}
                  </Link>
                  {i < Math.min(categories.length, 2) - 1 && ', '}
                </span>
              ))}
            </div>
          </div>
        )}

        {extraMetadata}
      </div>

      {/* Actions (e.g. rate button, more button) */}
      {actions}
    </section>
  )
}
