'use client'

import { useCallback } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { X } from 'lucide-react'
import { FilterDropdown } from './filter-dropdown'
import { Badge } from '@/components/ui/badge'
import {
  IOS_CATEGORIES,
  WEB_CATEGORIES,
  SCREEN_PATTERNS,
  UI_ELEMENTS,
} from '@/types'
import type { Platform } from '@/types'

interface FilterBarProps {
  platform: Platform
}

export function FilterBar({ platform }: FilterBarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const categories = platform === 'ios' ? IOS_CATEGORIES : WEB_CATEGORIES

  // Read current filter state from URL
  const selectedCategories = searchParams.get('category')?.split(',').filter(Boolean) || []
  const selectedPatterns = searchParams.get('pattern')?.split(',').filter(Boolean) || []
  const selectedElements = searchParams.get('element')?.split(',').filter(Boolean) || []

  const allActiveFilters = [
    ...selectedCategories.map((v) => ({ type: 'category' as const, value: v })),
    ...selectedPatterns.map((v) => ({ type: 'pattern' as const, value: v })),
    ...selectedElements.map((v) => ({ type: 'element' as const, value: v })),
  ]

  const updateParams = useCallback(
    (key: string, values: string[]) => {
      const params = new URLSearchParams(searchParams.toString())
      if (values.length === 0) {
        params.delete(key)
      } else {
        params.set(key, values.join(','))
      }
      // Keep query if it exists
      router.push(`${pathname}?${params.toString()}`, { scroll: false })
    },
    [router, pathname, searchParams]
  )

  const removeFilter = useCallback(
    (type: 'category' | 'pattern' | 'element', value: string) => {
      const paramKey = type
      const current = searchParams.get(paramKey)?.split(',').filter(Boolean) || []
      updateParams(paramKey, current.filter((v) => v !== value))
    },
    [searchParams, updateParams]
  )

  const clearAll = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('category')
    params.delete('pattern')
    params.delete('element')
    router.push(`${pathname}?${params.toString()}`, { scroll: false })
  }, [router, pathname, searchParams])

  return (
    <div className="space-y-3">
      {/* Filter Dropdowns */}
      <div className="flex flex-wrap items-center gap-2">
        <FilterDropdown
          label="Category"
          options={categories}
          selected={selectedCategories}
          onSelectionChange={(values) => updateParams('category', values)}
        />
        <FilterDropdown
          label="Screen Pattern"
          options={SCREEN_PATTERNS}
          selected={selectedPatterns}
          onSelectionChange={(values) => updateParams('pattern', values)}
        />
        <FilterDropdown
          label="UI Element"
          options={UI_ELEMENTS}
          selected={selectedElements}
          onSelectionChange={(values) => updateParams('element', values)}
        />
      </div>

      {/* Active Filter Pills */}
      {allActiveFilters.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {allActiveFilters.map(({ type, value }) => (
            <button
              key={`${type}-${value}`}
              type="button"
              onClick={() => removeFilter(type, value)}
              aria-label={`Remove filter: ${value}`}
              className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Badge variant="secondary" className="gap-1 pr-1">
                {value}
                <X className="h-3 w-3" aria-hidden="true" />
              </Badge>
            </button>
          ))}
          <button
            type="button"
            onClick={clearAll}
            className="text-caption text-muted-foreground hover:text-foreground transition-colors"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  )
}
