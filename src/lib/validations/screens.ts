import { z } from 'zod'

export const saveScreenSchema = z.object({
  screenId: z.string().uuid('Invalid screen ID'),
})

export const rateAppSchema = z.object({
  appId: z.string().uuid('Invalid app ID'),
  rating: z.number().int().min(1).max(5),
})

export const ratePromptSchema = z.object({
  promptId: z.string().uuid('Invalid prompt ID'),
  isPositive: z.boolean(),
})

export const browseFiltersSchema = z.object({
  platform: z.enum(['ios', 'web']),
  categories: z.array(z.string()).default([]),
  patterns: z.array(z.string()).default([]),
  elements: z.array(z.string()).default([]),
  flowActions: z.array(z.string()).default([]),
  sort: z.enum(['latest', 'popular', 'top', 'animations']).default('latest'),
})

export const searchParamsSchema = z.object({
  query: z.string().min(1).max(200),
  contentType: z.enum(['apps', 'screens', 'flows', 'elements']),
  platform: z.enum(['ios', 'web']).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

export type SaveScreenInput = z.infer<typeof saveScreenSchema>
export type RateAppInput = z.infer<typeof rateAppSchema>
export type RatePromptInput = z.infer<typeof ratePromptSchema>
export type BrowseFiltersInput = z.infer<typeof browseFiltersSchema>
export type SearchParamsInput = z.infer<typeof searchParamsSchema>
