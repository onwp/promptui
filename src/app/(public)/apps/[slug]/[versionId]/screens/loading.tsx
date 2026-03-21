import { Skeleton } from '@/components/ui/skeleton'

export default function AppScreensLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-50 w-full border-b border-border/40 bg-background">
        <div className="app-container flex h-[72px] items-center justify-between">
          <Skeleton className="h-8 w-8 rounded-lg" />
          <Skeleton className="h-10 w-64 rounded-full" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
      </div>
      <div className="app-container">
        <section className="flex flex-col gap-y-4 pt-5 md:gap-y-6 md:pt-8">
          <Skeleton className="size-24 rounded-[30%]" />
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </section>
        <div className="mt-8 screens-grid">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="rounded-[28px]" style={{ aspectRatio: '0.462544 / 1' }} />
          ))}
        </div>
      </div>
    </div>
  )
}
