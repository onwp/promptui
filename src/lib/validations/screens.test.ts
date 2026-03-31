import { describe, it, expect } from 'vitest'
import { saveScreenSchema, rateAppSchema, ratePromptSchema } from './screens'

describe('saveScreenSchema', () => {
  it('accepts valid UUID', () => {
    const result = saveScreenSchema.safeParse({
      screenId: '550e8400-e29b-41d4-a716-446655440000',
    })
    expect(result.success).toBe(true)
  })

  it('rejects non-UUID string', () => {
    const result = saveScreenSchema.safeParse({ screenId: 'not-a-uuid' })
    expect(result.success).toBe(false)
  })

  it('rejects empty string', () => {
    const result = saveScreenSchema.safeParse({ screenId: '' })
    expect(result.success).toBe(false)
  })

  it('rejects missing screenId', () => {
    const result = saveScreenSchema.safeParse({})
    expect(result.success).toBe(false)
  })

  it('rejects number', () => {
    const result = saveScreenSchema.safeParse({ screenId: 123 })
    expect(result.success).toBe(false)
  })
})

describe('rateAppSchema', () => {
  const validUUID = '550e8400-e29b-41d4-a716-446655440000'

  it('accepts valid rating 1-5', () => {
    for (let i = 1; i <= 5; i++) {
      const result = rateAppSchema.safeParse({ appId: validUUID, rating: i })
      expect(result.success).toBe(true)
    }
  })

  it('rejects rating 0', () => {
    const result = rateAppSchema.safeParse({ appId: validUUID, rating: 0 })
    expect(result.success).toBe(false)
  })

  it('rejects rating 6', () => {
    const result = rateAppSchema.safeParse({ appId: validUUID, rating: 6 })
    expect(result.success).toBe(false)
  })

  it('rejects negative rating', () => {
    const result = rateAppSchema.safeParse({ appId: validUUID, rating: -1 })
    expect(result.success).toBe(false)
  })

  it('rejects float rating', () => {
    const result = rateAppSchema.safeParse({ appId: validUUID, rating: 3.5 })
    expect(result.success).toBe(false)
  })

  it('rejects non-UUID appId', () => {
    const result = rateAppSchema.safeParse({ appId: 'bad', rating: 3 })
    expect(result.success).toBe(false)
  })
})

describe('ratePromptSchema', () => {
  const validUUID = '550e8400-e29b-41d4-a716-446655440000'

  it('accepts positive vote', () => {
    const result = ratePromptSchema.safeParse({ promptId: validUUID, isPositive: true })
    expect(result.success).toBe(true)
  })

  it('accepts negative vote', () => {
    const result = ratePromptSchema.safeParse({ promptId: validUUID, isPositive: false })
    expect(result.success).toBe(true)
  })

  it('rejects non-boolean isPositive', () => {
    const result = ratePromptSchema.safeParse({ promptId: validUUID, isPositive: 'yes' })
    expect(result.success).toBe(false)
  })

  it('rejects missing isPositive', () => {
    const result = ratePromptSchema.safeParse({ promptId: validUUID })
    expect(result.success).toBe(false)
  })
})
