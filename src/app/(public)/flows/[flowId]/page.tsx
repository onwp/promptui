import { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db } from '@/db'
import { apps, flows, flowScreens, screens as screensTable } from '@/db/schema'
import { Header } from '@/components/layout'
import { getHeaderUser } from '@/lib/auth/server'
import type { Platform } from '@/types'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface FlowDetailPageProps {
  params: Promise<{ flowId: string }>
}

export async function generateMetadata({ params }: FlowDetailPageProps): Promise<Metadata> {
  const { flowId } = await params

  if (!UUID_REGEX.test(flowId)) {
    return { title: 'Flow Not Found' }
  }

  try {
    const flow = await db
      .select({ name: flows.name, appId: flows.appId })
      .from(flows)
      .where(eq(flows.id, flowId))
      .limit(1)

    if (!flow[0]) {
      return { title: 'Flow Not Found' }
    }

    const app = await db
      .select({ name: apps.name })
      .from(apps)
      .where(eq(apps.id, flow[0].appId))
      .limit(1)

    return {
      title: `${flow[0].name} - ${app[0]?.name || 'Flow'}`,
      description: `View the ${flow[0].name} user flow and get AI prompts to recreate it.`,
    }
  } catch {
    return { title: 'Flow Not Found' }
  }
}

export default async function FlowDetailPage({ params }: FlowDetailPageProps) {
  const { flowId } = await params
  const headerUser = await getHeaderUser()

  if (!UUID_REGEX.test(flowId)) {
    notFound()
  }

  // Fetch flow
  const flowResult = await db
    .select()
    .from(flows)
    .where(eq(flows.id, flowId))
    .limit(1)

  const flow = flowResult[0]
  if (!flow) {
    notFound()
  }

  // Fetch app
  const appResult = await db
    .select()
    .from(apps)
    .where(eq(apps.id, flow.appId))
    .limit(1)

  const app = appResult[0]
  const platform = (app?.platform || 'ios') as Platform
  const isWeb = platform === 'web'

  // Fetch flow screens in order
  const flowScreensList = await db
    .select({
      screenId: flowScreens.screenId,
      orderIndex: flowScreens.orderIndex,
      imageUrl: screensTable.imageUrl,
      thumbnailUrl: screensTable.thumbnailUrl,
    })
    .from(flowScreens)
    .innerJoin(screensTable, eq(flowScreens.screenId, screensTable.id))
    .where(eq(flowScreens.flowId, flowId))
    .orderBy(flowScreens.orderIndex)

  // Fetch parent flow if exists
  let parentFlow: { id: string; name: string } | null = null
  if (flow.parentFlowId && UUID_REGEX.test(flow.parentFlowId)) {
    const parent = await db
      .select({ id: flows.id, name: flows.name })
      .from(flows)
      .where(eq(flows.id, flow.parentFlowId))
      .limit(1)
    parentFlow = parent[0] || null
  }

  // Fetch child flows
  const childFlows = await db
    .select({ id: flows.id, name: flows.name, flowAction: flows.flowAction })
    .from(flows)
    .where(eq(flows.parentFlowId, flowId))

  return (
    <div className="min-h-screen bg-background">
      <Header user={headerUser} platform={platform} />

      <main className="app-container">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 pt-5 text-caption text-muted-foreground">
          {app && (
            <>
              <Link href={`/apps/${app.slug}/latest/screens`} className="hover:text-foreground transition-colors">
                {app.name}
              </Link>
              <span>/</span>
              <Link href={`/apps/${app.slug}/latest/flows`} className="hover:text-foreground transition-colors">
                Flows
              </Link>
              <span>/</span>
            </>
          )}
          {parentFlow && (
            <>
              <Link href={`/flows/${parentFlow.id}`} className="hover:text-foreground transition-colors">
                {parentFlow.name}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="text-foreground">{flow.name}</span>
        </div>

        {/* Flow Header */}
        <section className="flex flex-col gap-y-4 pt-4 md:gap-y-6 md:pt-6">
          {/* App icon + flow name */}
          <div className="flex items-center gap-4">
            {app?.iconUrl && (
              <div className="size-12 relative flex-shrink-0 rounded-[30%] overflow-hidden after:absolute after:inset-0 after:rounded-[30%] after:shadow-[inset_0_0_0_1px_rgba(0,0,0,0.1)]">
                <Image
                  src={app.iconUrl}
                  alt={`${app.name} icon`}
                  fill
                  className="rounded-[30%] object-cover"
                  unoptimized
                />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-title-2 md:text-title-1 truncate">{flow.name}</h1>
              {app && (
                <Link
                  href={`/apps/${app.slug}/latest/screens`}
                  className="text-compact text-muted-foreground hover:underline"
                >
                  {app.name}
                </Link>
              )}
            </div>
          </div>

          {/* Flow metadata */}
          <div className="flex gap-x-6 scrollbar-none overflow-x-auto -mx-4 -my-1 px-4 py-1 md:gap-x-8">
            {flow.flowAction && (
              <div className="flex shrink-0 flex-col gap-y-0.5">
                <p className="metadata-label">Action</p>
                <div className="metadata-value">{flow.flowAction}</div>
              </div>
            )}
            <div className="flex shrink-0 flex-col gap-y-0.5">
              <p className="metadata-label">Screens</p>
              <div className="metadata-value">{flowScreensList.length}</div>
            </div>
            {parentFlow && (
              <div className="flex shrink-0 flex-col gap-y-0.5">
                <p className="metadata-label">Parent Flow</p>
                <Link href={`/flows/${parentFlow.id}`} className="metadata-value hover:underline">
                  {parentFlow.name}
                </Link>
              </div>
            )}
            {childFlows.length > 0 && (
              <div className="flex shrink-0 flex-col gap-y-0.5">
                <p className="metadata-label">Sub-flows</p>
                <div className="metadata-value">{childFlows.length}</div>
              </div>
            )}
          </div>
        </section>

        {/* Screen Sequence - Horizontal scrollable strip */}
        <div className="mt-8">
          <h2 className="text-compact-bold mb-4">Screen Sequence</h2>

          {flowScreensList.length === 0 ? (
            <div className="rounded-lg border bg-card p-12 text-center">
              <p className="text-muted-foreground">No screens in this flow yet.</p>
            </div>
          ) : (
            <div className="flex gap-x-3 overflow-x-auto pb-4 -mx-4 px-4 scrollbar-none">
              {flowScreensList.map((fs, i) => (
                <div key={fs.screenId} className="flex items-center gap-x-3 flex-shrink-0">
                  <Link
                    href={`/screens/${fs.screenId}`}
                    className="flex flex-col items-center gap-y-2 group"
                  >
                    <div
                      className={`relative overflow-hidden ${isWeb ? 'rounded-lg' : 'rounded-[20px]'} transition-shadow group-hover:shadow-lg`}
                      style={{
                        width: isWeb ? 240 : 120,
                        aspectRatio: isWeb ? '1.6 / 1' : '0.462544 / 1',
                      }}
                    >
                      <Image
                        src={fs.thumbnailUrl || fs.imageUrl}
                        alt={`Step ${i + 1}`}
                        fill
                        className="object-cover object-top"
                        sizes={isWeb ? '240px' : '120px'}
                        unoptimized
                      />
                      {/* Inset border */}
                      <div className={`absolute inset-0 ${isWeb ? 'rounded-lg' : 'rounded-[20px]'} pointer-events-none shadow-[inset_0_0_0_1px_rgba(0,0,0,0.1)]`} />
                    </div>
                    <span className="text-caption text-muted-foreground group-hover:text-foreground transition-colors">
                      Step {i + 1}
                    </span>
                  </Link>

                  {/* Arrow between screens */}
                  {i < flowScreensList.length - 1 && (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="text-muted-foreground flex-shrink-0 -mt-6"
                    >
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Child Flows Section */}
        {childFlows.length > 0 && (
          <div className="mt-10">
            <h2 className="text-compact-bold mb-4">Sub-flows</h2>
            <div className="flex flex-col gap-y-3">
              {childFlows.map(child => (
                <Link
                  key={child.id}
                  href={`/flows/${child.id}`}
                  className="flex items-center justify-between rounded-xl border border-border bg-card p-4 transition-shadow hover:shadow-md"
                >
                  <div className="min-w-0">
                    <h3 className="text-compact-bold truncate">{child.name}</h3>
                    {child.flowAction && (
                      <span className="text-caption text-muted-foreground">{child.flowAction}</span>
                    )}
                  </div>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="text-muted-foreground flex-shrink-0 ml-3"
                  >
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Padding */}
        <div className="h-16 md:h-24" />
      </main>
    </div>
  )
}
