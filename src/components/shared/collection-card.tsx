'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

export interface CollectionCardData {
  id: string
  name: string
  description: string | null
  screenCount: number
  owner: {
    displayName: string | null
    avatarUrl: string | null
  }
  previewScreens: {
    id: string
    thumbnailUrl: string | null
    imageUrl: string
  }[]
}

interface CollectionCardProps {
  collection: CollectionCardData
}

export function CollectionCard({ collection }: CollectionCardProps) {
  const ownerName = collection.owner.displayName || 'Anonymous'
  const ownerInitial = ownerName[0]?.toUpperCase() || 'A'

  return (
    <Link
      href={`/community/${collection.id}`}
      className="group flex flex-col gap-3"
    >
      {/* Preview Grid - 2x2 layout with first image larger */}
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-secondary">
        {collection.previewScreens.length > 0 ? (
          <div className="grid h-full w-full grid-cols-3 grid-rows-2 gap-1 p-1">
            {/* Large preview - spans 2 cols and 2 rows */}
            <div className="relative col-span-2 row-span-2 overflow-hidden rounded-lg">
              <Image
                src={collection.previewScreens[0].thumbnailUrl || collection.previewScreens[0].imageUrl}
                alt={`${collection.name} preview`}
                fill
                className="object-cover object-top bg-secondary"
                sizes="(max-width: 768px) 60vw, (max-width: 1024px) 30vw, 20vw"
                unoptimized
              />
            </div>
            {/* Small previews - right column */}
            {collection.previewScreens.slice(1, 3).map((screen, i) => (
              <div key={screen.id} className="relative overflow-hidden rounded-lg">
                <Image
                  src={screen.thumbnailUrl || screen.imageUrl}
                  alt={`${collection.name} preview ${i + 2}`}
                  fill
                  className="object-cover object-top bg-secondary"
                  sizes="(max-width: 768px) 30vw, (max-width: 1024px) 15vw, 10vw"
                  unoptimized
                />
              </div>
            ))}
            {/* Fill empty slots */}
            {collection.previewScreens.length < 3 &&
              Array.from({ length: 3 - collection.previewScreens.length }).map((_, i) => (
                <div key={`empty-${i}`} className="rounded-lg bg-muted" />
              ))
            }
          </div>
        ) : (
          <div className="flex h-full items-center justify-center">
            <span className="text-caption text-muted-foreground">No screens</span>
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 rounded-xl bg-black/10 opacity-0 transition-opacity group-hover:opacity-100 pointer-events-none" />
      </div>

      {/* Collection Info */}
      <div className="flex flex-col gap-1.5">
        <h3 className="text-compact-bold text-foreground line-clamp-1 group-hover:text-muted-foreground transition-colors">
          {collection.name}
        </h3>
        <div className="flex items-center gap-2">
          <Avatar className="h-5 w-5">
            <AvatarImage src={collection.owner.avatarUrl || undefined} />
            <AvatarFallback className="text-[10px] bg-muted">
              {ownerInitial}
            </AvatarFallback>
          </Avatar>
          <span className="text-caption text-muted-foreground truncate">
            {ownerName}
          </span>
          <span className="text-caption text-muted-foreground">
            &middot;
          </span>
          <span className="text-caption text-muted-foreground whitespace-nowrap">
            {collection.screenCount} {collection.screenCount === 1 ? 'screen' : 'screens'}
          </span>
        </div>
      </div>
    </Link>
  )
}
