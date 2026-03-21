'use client'

import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { X, ChevronLeft, ChevronRight, Heart, Copy, Check } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { Screen, Prompt } from '@/types'

interface ScreenModalProps {
  screen: Screen | null
  isOpen: boolean
  onClose: () => void
  onPrev?: () => void
  onNext?: () => void
  hasPrev?: boolean
  hasNext?: boolean
  isPro?: boolean
}

export function ScreenModal({
  screen,
  isOpen,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  isPro = false,
}: ScreenModalProps) {
  const [copiedPrompt, setCopiedPrompt] = useState<string | null>(null)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  // Keyboard navigation (ArrowLeft/Right)
  useEffect(() => {
    if (!isOpen) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && hasPrev) onPrev?.()
      if (e.key === 'ArrowRight' && hasNext) onNext?.()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isOpen, hasPrev, hasNext, onPrev, onNext])

  // Cleanup copy timer on unmount
  useEffect(() => () => clearTimeout(copyTimerRef.current), [])

  if (!screen) return null

  const handleCopyPrompt = async (prompt: Prompt) => {
    try {
      await navigator.clipboard.writeText(prompt.promptText)
      setCopiedPrompt(prompt.id)
      clearTimeout(copyTimerRef.current)
      copyTimerRef.current = setTimeout(() => setCopiedPrompt(null), 2000)
    } catch {
      // Clipboard API can fail if page isn't focused or permissions denied
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[95vw] w-[1400px] h-[90vh] p-0">
        <div className="flex h-full">
          {/* Left: Image Panel */}
          <div className="flex-1 relative bg-muted flex items-center justify-center p-4">
            {/* Navigation Arrows */}
            {hasPrev && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Previous screen"
                className="absolute left-2 top-1/2 -translate-y-1/2 bg-background/80 backdrop-blur-sm"
                onClick={onPrev}
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
            )}
            {hasNext && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Next screen"
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-background/80 backdrop-blur-sm"
                onClick={onNext}
              >
                <ChevronRight className="h-5 w-5" />
              </Button>
            )}

            {/* Screen Image */}
            <div className="relative max-h-full" style={{ aspectRatio: '9/16' }}>
              {screen.imageUrl ? (
                <Image
                  src={screen.imageUrl}
                  alt={`${screen.app?.name || 'App'} screen screenshot`}
                  fill
                  className="object-contain rounded-lg"
                  sizes="50vw"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  No image
                </div>
              )}
            </div>
          </div>

          {/* Right: Info & Prompts Panel */}
          <div className="w-[480px] border-l flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b">
              <div className="flex items-center gap-3">
                {screen.app?.iconUrl ? (
                  <Image
                    src={screen.app.iconUrl}
                    alt={screen.app.name}
                    width={32}
                    height={32}
                    className="rounded-lg"
                  />
                ) : (
                  <div className="h-8 w-8 rounded-lg bg-muted" />
                )}
                <div>
                  <h3 className="font-medium">{screen.app?.name || 'Unknown App'}</h3>
                  <p className="text-xs text-muted-foreground">
                    {screen.width}x{screen.height}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" aria-label="Favorite">
                  <Heart className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" aria-label="Close" onClick={onClose}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Metadata */}
            <div className="p-4 border-b space-y-3">
              {screen.patterns && screen.patterns.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Screen Patterns</p>
                  <div className="flex flex-wrap gap-1">
                    {screen.patterns.map((pattern) => (
                      <Badge key={pattern} variant="secondary" className="text-xs">
                        {pattern}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              {screen.elements && screen.elements.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">UI Elements</p>
                  <div className="flex flex-wrap gap-1">
                    {screen.elements.map((element) => (
                      <Badge key={element} variant="outline" className="text-xs">
                        {element}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Prompt Panel */}
            <div className="flex-1 flex flex-col min-h-0">
              <div className="p-4 border-b">
                <h4 className="font-medium">AI Prompts</h4>
                <p className="text-xs text-muted-foreground">
                  Copy prompts to recreate this screen
                </p>
              </div>

              {isPro ? (
                <ProPromptPanel
                  prompts={screen.prompts || []}
                  copiedPrompt={copiedPrompt}
                  onCopy={handleCopyPrompt}
                />
              ) : (
                <FreePromptPaywall />
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function ProPromptPanel({
  prompts,
  copiedPrompt,
  onCopy,
}: {
  prompts: Prompt[]
  copiedPrompt: string | null
  onCopy: (prompt: Prompt) => void
}) {
  const promptTypes = ['v0', 'claude_cli', 'cursor', 'react_native', 'swift'] as const
  const promptLabels: Record<(typeof promptTypes)[number], string> = {
    v0: 'v0 / Lovable',
    claude_cli: 'Claude CLI',
    cursor: 'Cursor',
    react_native: 'React Native',
    swift: 'Swift',
  }

  if (prompts.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <p className="text-muted-foreground text-sm">No prompts available yet.</p>
      </div>
    )
  }

  return (
    <Tabs defaultValue={prompts[0]?.promptType || 'v0'} className="flex-1 flex flex-col">
      <TabsList className="mx-4 mt-2 h-auto flex-wrap justify-start">
        {promptTypes.map((type) => {
          const hasPrompt = prompts.some((p) => p.promptType === type)
          return (
            <TabsTrigger
              key={type}
              value={type}
              disabled={!hasPrompt}
              className="text-xs"
            >
              {promptLabels[type]}
            </TabsTrigger>
          )
        })}
      </TabsList>

      {promptTypes.map((type) => {
        const typePrompts = prompts.filter((p) => p.promptType === type)
        if (typePrompts.length === 0) return null
        // Use the first prompt of this type for display
        const prompt = typePrompts[0]
        return (
          <TabsContent
            key={type}
            value={type}
            className="flex-1 flex flex-col m-0 data-[state=active]:flex"
          >
            <ScrollArea className="flex-1">
              <div className="p-4">
                <pre className="text-xs font-mono whitespace-pre-wrap bg-muted rounded-lg p-4">
                  {prompt.promptText}
                </pre>
              </div>
            </ScrollArea>
            <div className="p-4 border-t flex items-center justify-between">
              <Button
                size="sm"
                onClick={() => onCopy(prompt)}
                className="gap-2"
              >
                {copiedPrompt === prompt.id ? (
                  <>
                    <Check className="h-4 w-4" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy Prompt
                  </>
                )}
              </Button>
            </div>
          </TabsContent>
        )
      })}
    </Tabs>
  )
}

function FreePromptPaywall() {
  return (
    <div className="flex-1 relative">
      {/* Blurred Preview */}
      <div className="absolute inset-0 p-4 blur-sm opacity-50">
        <div className="bg-muted rounded-lg p-4 h-full">
          <div className="space-y-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-3 bg-muted-foreground/20 rounded" />
            ))}
          </div>
        </div>
      </div>

      {/* Paywall Overlay */}
      <div className="absolute inset-0 flex items-center justify-center frosted-glass">
        <div className="text-center p-6">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">🔒</span>
          </div>
          <h3 className="font-semibold text-lg mb-2">Unlock AI Prompts</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Get one-shot prompts to recreate this screen
          </p>
          <Link href="/pricing">
            <Button>Upgrade to Pro - from $10/mo</Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
