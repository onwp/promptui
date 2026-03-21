import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetIn: number
}

/**
 * Rate limiter backed by Upstash Redis when UPSTASH_REDIS_REST_URL is set,
 * otherwise falls back to a best-effort in-memory limiter for local dev.
 */

// Upstash Redis-backed limiter (production)
let redis: Redis | null = null
const upstashLimiters = new Map<string, Ratelimit>()

function getUpstashLimiter(maxRequests: number, windowMs: number): Ratelimit | null {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return null
  }

  if (!redis) {
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    })
  }

  const cacheKey = `${maxRequests}:${windowMs}`
  let limiter = upstashLimiters.get(cacheKey)
  if (!limiter) {
    const windowSec = Math.max(1, Math.ceil(windowMs / 1000))
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(maxRequests, `${windowSec} s`),
    })
    upstashLimiters.set(cacheKey, limiter)
  }
  return limiter
}

// In-memory fallback (local dev only — NOT reliable on serverless)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>()

function inMemoryRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now()
  const entry = rateLimitMap.get(key)

  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + windowMs })
    return { allowed: true, remaining: maxRequests - 1, resetIn: windowMs }
  }

  entry.count++
  const remaining = Math.max(0, maxRequests - entry.count)
  const resetIn = entry.resetTime - now

  if (entry.count > maxRequests) {
    return { allowed: false, remaining: 0, resetIn }
  }

  return { allowed: true, remaining, resetIn }
}

export async function rateLimit(
  key: string,
  { maxRequests = 20, windowMs = 60_000 }: { maxRequests?: number; windowMs?: number } = {}
): Promise<RateLimitResult> {
  const upstash = getUpstashLimiter(maxRequests, windowMs)

  if (upstash) {
    const result = await upstash.limit(key)
    return {
      allowed: result.success,
      remaining: result.remaining,
      resetIn: Math.max(0, result.reset - Date.now()),
    }
  }

  // Fallback: in-memory for local dev
  return inMemoryRateLimit(key, maxRequests, windowMs)
}
