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

export type SaveScreenInput = z.infer<typeof saveScreenSchema>
export type RateAppInput = z.infer<typeof rateAppSchema>
export type RatePromptInput = z.infer<typeof ratePromptSchema>
