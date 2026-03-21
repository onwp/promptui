import { z } from 'zod'

export const createCollectionSchema = z.object({
  name: z.string().min(1, 'Collection name is required').max(100),
  description: z.string().max(500).optional(),
})

export const updateCollectionSchema = z.object({
  id: z.string().uuid('Invalid collection ID'),
  name: z.string().min(1, 'Collection name is required').max(100).optional(),
  description: z.string().max(500).optional(),
  isPublic: z.boolean().optional(),
})

export const addToCollectionSchema = z.object({
  collectionId: z.string().uuid('Invalid collection ID'),
  screenId: z.string().uuid('Invalid screen ID'),
})

export const removeFromCollectionSchema = z.object({
  collectionId: z.string().uuid('Invalid collection ID'),
  screenId: z.string().uuid('Invalid screen ID'),
})

export type CreateCollectionInput = z.infer<typeof createCollectionSchema>
export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>
export type AddToCollectionInput = z.infer<typeof addToCollectionSchema>
export type RemoveFromCollectionInput = z.infer<typeof removeFromCollectionSchema>
