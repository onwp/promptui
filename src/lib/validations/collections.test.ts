import { describe, it, expect } from 'vitest'
import {
  createCollectionSchema,
  updateCollectionSchema,
  addToCollectionSchema,
  removeFromCollectionSchema,
} from './collections'

const validUUID = '550e8400-e29b-41d4-a716-446655440000'

describe('createCollectionSchema', () => {
  it('accepts valid name', () => {
    const result = createCollectionSchema.safeParse({ name: 'My Collection' })
    expect(result.success).toBe(true)
  })

  it('accepts name with description', () => {
    const result = createCollectionSchema.safeParse({
      name: 'Test',
      description: 'A test collection',
    })
    expect(result.success).toBe(true)
  })

  it('rejects empty name', () => {
    const result = createCollectionSchema.safeParse({ name: '' })
    expect(result.success).toBe(false)
  })

  it('rejects name over 100 chars', () => {
    const result = createCollectionSchema.safeParse({ name: 'a'.repeat(101) })
    expect(result.success).toBe(false)
  })

  it('rejects description over 500 chars', () => {
    const result = createCollectionSchema.safeParse({
      name: 'Valid',
      description: 'a'.repeat(501),
    })
    expect(result.success).toBe(false)
  })

  it('accepts name at exactly 100 chars', () => {
    const result = createCollectionSchema.safeParse({ name: 'a'.repeat(100) })
    expect(result.success).toBe(true)
  })
})

describe('updateCollectionSchema', () => {
  it('accepts valid update', () => {
    const result = updateCollectionSchema.safeParse({
      id: validUUID,
      name: 'Updated Name',
    })
    expect(result.success).toBe(true)
  })

  it('accepts isPublic toggle', () => {
    const result = updateCollectionSchema.safeParse({
      id: validUUID,
      isPublic: true,
    })
    expect(result.success).toBe(true)
  })

  it('rejects non-UUID id', () => {
    const result = updateCollectionSchema.safeParse({
      id: 'not-uuid',
      name: 'Test',
    })
    expect(result.success).toBe(false)
  })

  it('rejects missing id', () => {
    const result = updateCollectionSchema.safeParse({ name: 'Test' })
    expect(result.success).toBe(false)
  })
})

describe('addToCollectionSchema', () => {
  it('accepts valid UUIDs', () => {
    const result = addToCollectionSchema.safeParse({
      collectionId: validUUID,
      screenId: validUUID,
    })
    expect(result.success).toBe(true)
  })

  it('rejects non-UUID collectionId', () => {
    const result = addToCollectionSchema.safeParse({
      collectionId: 'bad',
      screenId: validUUID,
    })
    expect(result.success).toBe(false)
  })

  it('rejects non-UUID screenId', () => {
    const result = addToCollectionSchema.safeParse({
      collectionId: validUUID,
      screenId: 'bad',
    })
    expect(result.success).toBe(false)
  })

  it('rejects missing fields', () => {
    expect(addToCollectionSchema.safeParse({}).success).toBe(false)
    expect(addToCollectionSchema.safeParse({ collectionId: validUUID }).success).toBe(false)
    expect(addToCollectionSchema.safeParse({ screenId: validUUID }).success).toBe(false)
  })
})

describe('removeFromCollectionSchema', () => {
  it('accepts valid UUIDs', () => {
    const result = removeFromCollectionSchema.safeParse({
      collectionId: validUUID,
      screenId: validUUID,
    })
    expect(result.success).toBe(true)
  })

  it('rejects invalid input', () => {
    const result = removeFromCollectionSchema.safeParse({
      collectionId: '',
      screenId: '',
    })
    expect(result.success).toBe(false)
  })
})
