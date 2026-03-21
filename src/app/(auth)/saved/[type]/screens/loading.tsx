import { Skeleton } from '@/components/ui/skeleton'

export default function SavedScreensLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-50 w-full border-b border-border/40 bg-background">
        <div className="app-container flex h-[72px] items-center justify-between">
          <Skeleton className="h-8 w-8 rounded-lg" />
          <Skeleton className="h-10 w-64 rounded-full" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
      </div>
      <div className="app-container py-8">
        <Skeleton className="h-8 w-48 mb-6" />
        <div className="screens-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="rounded-[28px]" style={{ aspectRatio: '0.462544 / 1' }} />
          ))}
        </div>
      </div>
    </div>
  )
}
