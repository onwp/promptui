'use client'

import Image from 'next/image'
import Link from 'next/link'
import type { UIElement } from '@/types'

interface UIElementCardProps {
  element: UIElement
}

export function UIElementCard({ element }: UIElementCardProps) {
  return (
    <div className="flex flex-col gap-y-3">
      <Link
        href={`/screens/${element.screenId}`}
        className="group relative rounded-xl overflow-hidden block"
        style={{ aspectRatio: '1 / 1' }}
      >
        {element.cropImageUrl ? (
          <Image
            src={element.cropImageUrl}
            alt={`${element.elementType} UI element`}
            fill
            className="rounded-xl size-full bg-secondary object-cover object-center"
            sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 20vw"
            unoptimized
          />
        ) : (
          <div className="rounded-xl size-full bg-secondary flex items-center justify-center">
            <span className="text-caption text-muted-foreground">No image</span>
          </div>
        )}

        {/* Hover Overlay */}
        <div className="absolute inset-0 z-0 hidden md:block rounded-xl bg-black/20 group-focus-within:opacity-100 group-hover:opacity-100 opacity-0 transition-opacity ease-out pointer-events-none" />

        {/* Inset border shadow */}
        <div className="absolute inset-0 rounded-xl pointer-events-none shadow-[inset_0_0_0_1px_rgba(0,0,0,0.1)]" />
      </Link>

      {/* Element Type Badge */}
      <div className="flex items-center gap-x-2">
        <span className="inline-flex items-center rounded-md bg-secondary px-2 py-0.5 text-compact-bold text-secondary-foreground">
          {element.elementType}
        </span>
      </div>
    </div>
  )
}
