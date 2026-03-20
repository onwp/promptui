'use client'

import { useState } from 'react'
import { ChevronDown, Check } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'

interface FilterDropdownProps {
  label: string
  options: readonly string[]
  selected: string[]
  onSelectionChange: (selected: string[]) => void
}

export function FilterDropdown({
  label,
  options,
  selected,
  onSelectionChange,
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false)

  const toggleOption = (option: string) => {
    if (selected.includes(option)) {
      onSelectionChange(selected.filter((s) => s !== option))
    } else {
      onSelectionChange([...selected, option])
    }
  }

  const triggerLabel =
    selected.length === 0
      ? label
      : `${label} (${selected.length})`

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-compact-bold transition-colors',
            selected.length > 0
              ? 'border-foreground/30 bg-foreground/5 text-foreground'
              : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/30'
          )}
        >
          {triggerLabel}
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-56 p-0">
        <ScrollArea className="max-h-64">
          <div className="p-2">
            {options.map((option) => {
              const isSelected = selected.includes(option)
              return (
                <button
                  key={option}
                  onClick={() => toggleOption(option)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-compact transition-colors',
                    isSelected
                      ? 'text-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                  )}
                >
                  <div
                    className={cn(
                      'flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
                      isSelected
                        ? 'border-foreground bg-foreground'
                        : 'border-muted-foreground/40'
                    )}
                  >
                    {isSelected && <Check className="h-3 w-3 text-background" />}
                  </div>
                  <span className="truncate">{option}</span>
                </button>
              )
            })}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  )
}
