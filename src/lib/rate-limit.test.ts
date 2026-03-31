import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock upstash so we test in-memory path
vi.mock('@upstash/ratelimit', () => ({ Ratelimit: vi.fn() }))
vi.mock('@upstash/redis', () => ({ Redis: vi.fn() }))

// Ensure no UPSTASH env vars so we hit the in-memory fallback
delete process.env.UPSTASH_REDIS_REST_URL
delete process.env.UPSTASH_REDIS_REST_TOKEN

describe('rateLimit (in-memory fallback)', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('allows requests within limit', async () => {
    const { rateLimit } = await import('./rate-limit')
    const result = await rateLimit('test-key-1', { maxRequests: 5, windowMs: 60_000 })
    expect(result.allowed).toBe(true)
    expect(result.remaining).toBe(4)
  })

  it('blocks requests exceeding limit', async () => {
    const { rateLimit } = await import('./rate-limit')
    const key = 'test-key-block'
    for (let i = 0; i < 5; i++) {
      await rateLimit(key, { maxRequests: 5, windowMs: 60_000 })
    }
    const blocked = await rateLimit(key, { maxRequests: 5, windowMs: 60_000 })
    expect(blocked.allowed).toBe(false)
    expect(blocked.remaining).toBe(0)
  })

  it('decrements remaining count', async () => {
    const { rateLimit } = await import('./rate-limit')
    const key = 'test-key-dec'
    const r1 = await rateLimit(key, { maxRequests: 3, windowMs: 60_000 })
    expect(r1.remaining).toBe(2)
    const r2 = await rateLimit(key, { maxRequests: 3, windowMs: 60_000 })
    expect(r2.remaining).toBe(1)
    const r3 = await rateLimit(key, { maxRequests: 3, windowMs: 60_000 })
    expect(r3.remaining).toBe(0)
  })

  it('uses separate limits for different keys', async () => {
    const { rateLimit } = await import('./rate-limit')
    const r1 = await rateLimit('key-a', { maxRequests: 2, windowMs: 60_000 })
    const r2 = await rateLimit('key-b', { maxRequests: 2, windowMs: 60_000 })
    expect(r1.allowed).toBe(true)
    expect(r2.allowed).toBe(true)
  })

  it('returns positive resetIn', async () => {
    const { rateLimit } = await import('./rate-limit')
    const result = await rateLimit('test-key-reset', { maxRequests: 5, windowMs: 30_000 })
    expect(result.resetIn).toBeGreaterThan(0)
    expect(result.resetIn).toBeLessThanOrEqual(30_000)
  })

  it('uses default values when options not provided', async () => {
    const { rateLimit } = await import('./rate-limit')
    const result = await rateLimit('test-defaults')
    expect(result.allowed).toBe(true)
    expect(result.remaining).toBe(19) // default maxRequests is 20
  })
})
