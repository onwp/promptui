import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { checkIsPro } from './subscription'

describe('checkIsPro', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-15T12:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns false for null/undefined profile', () => {
    expect(checkIsPro(null)).toBe(false)
    expect(checkIsPro(undefined)).toBe(false)
  })

  it('returns false for free tier', () => {
    expect(checkIsPro({ subscriptionTier: 'free' })).toBe(false)
  })

  it('returns true for pro tier with no end date', () => {
    expect(checkIsPro({ subscriptionTier: 'pro' })).toBe(true)
  })

  it('returns true for max tier with no end date', () => {
    expect(checkIsPro({ subscriptionTier: 'max' })).toBe(true)
  })

  it('returns true when subscription has not expired', () => {
    expect(checkIsPro({
      subscriptionTier: 'pro',
      subscriptionEndsAt: '2026-04-01T00:00:00Z',
    })).toBe(true)
  })

  it('returns true during 2-day grace period after expiration', () => {
    // Expired 1 day ago — still within 2-day grace
    expect(checkIsPro({
      subscriptionTier: 'pro',
      subscriptionEndsAt: '2026-03-14T12:00:00Z',
    })).toBe(true)
  })

  it('returns false after grace period expires', () => {
    // Expired 3 days ago — past 2-day grace
    expect(checkIsPro({
      subscriptionTier: 'pro',
      subscriptionEndsAt: '2026-03-12T00:00:00Z',
    })).toBe(false)
  })

  it('returns false for empty string tier', () => {
    expect(checkIsPro({ subscriptionTier: '' })).toBe(false)
  })

  it('handles Date objects for subscriptionEndsAt', () => {
    expect(checkIsPro({
      subscriptionTier: 'pro',
      subscriptionEndsAt: new Date('2026-04-01T00:00:00Z'),
    })).toBe(true)
  })

  it('returns false for unknown tier values', () => {
    expect(checkIsPro({ subscriptionTier: 'enterprise' })).toBe(false)
    expect(checkIsPro({ subscriptionTier: 'premium' })).toBe(false)
  })

  it('edge: exactly at grace period boundary', () => {
    // subscriptionEndsAt + 2 days = exactly now
    const exactBoundary = new Date('2026-03-13T12:00:00Z') // 2 days before now
    expect(checkIsPro({
      subscriptionTier: 'pro',
      subscriptionEndsAt: exactBoundary,
    })).toBe(false) // boundary is not inclusive (> not >=)
  })
})
