import { describe, it, expect } from 'vitest'
import { z } from 'zod'

// We test the schema itself rather than importing env.ts (which has side effects)
const envSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  BETTER_AUTH_SECRET: z.string().min(32, 'BETTER_AUTH_SECRET must be at least 32 characters'),
  BETTER_AUTH_URL: z.string().url().optional(),
  NEXT_PUBLIC_APP_URL: z.string().url().optional(),
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
  GITHUB_CLIENT_ID: z.string().min(1).optional(),
  GITHUB_CLIENT_SECRET: z.string().min(1).optional(),
  POSTMARK_API_TOKEN: z.string().min(1).optional(),
  EMAIL_FROM: z.string().email().optional(),
  LEMONSQUEEZY_API_KEY: z.string().min(1).optional(),
  LEMONSQUEEZY_WEBHOOK_SECRET: z.string().min(1).optional(),
  LEMONSQUEEZY_STORE_ID: z.string().min(1).optional(),
  LEMONSQUEEZY_VARIANT_ID: z.string().min(1).optional(),
}).refine(
  (data) => !data.POSTMARK_API_TOKEN || data.EMAIL_FROM,
  { message: 'EMAIL_FROM is required when POSTMARK_API_TOKEN is set', path: ['EMAIL_FROM'] }
).refine(
  (data) => !data.LEMONSQUEEZY_API_KEY || data.LEMONSQUEEZY_WEBHOOK_SECRET,
  { message: 'LEMONSQUEEZY_WEBHOOK_SECRET is required when LEMONSQUEEZY_API_KEY is set', path: ['LEMONSQUEEZY_WEBHOOK_SECRET'] }
)

const validBase = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  BETTER_AUTH_SECRET: 'a-secret-that-is-at-least-32-chars-long!',
}

describe('env schema', () => {
  it('accepts minimal valid config', () => {
    const result = envSchema.safeParse(validBase)
    expect(result.success).toBe(true)
  })

  it('rejects missing DATABASE_URL', () => {
    const result = envSchema.safeParse({ ...validBase, DATABASE_URL: '' })
    expect(result.success).toBe(false)
  })

  it('rejects short BETTER_AUTH_SECRET', () => {
    const result = envSchema.safeParse({ ...validBase, BETTER_AUTH_SECRET: 'short' })
    expect(result.success).toBe(false)
  })

  it('rejects POSTMARK_API_TOKEN without EMAIL_FROM', () => {
    const result = envSchema.safeParse({
      ...validBase,
      POSTMARK_API_TOKEN: 'pk_test_123',
    })
    expect(result.success).toBe(false)
  })

  it('accepts POSTMARK_API_TOKEN with EMAIL_FROM', () => {
    const result = envSchema.safeParse({
      ...validBase,
      POSTMARK_API_TOKEN: 'pk_test_123',
      EMAIL_FROM: 'hello@example.com',
    })
    expect(result.success).toBe(true)
  })

  it('rejects LEMONSQUEEZY_API_KEY without WEBHOOK_SECRET', () => {
    const result = envSchema.safeParse({
      ...validBase,
      LEMONSQUEEZY_API_KEY: 'ls_key_123',
    })
    expect(result.success).toBe(false)
  })

  it('accepts LEMONSQUEEZY_API_KEY with WEBHOOK_SECRET', () => {
    const result = envSchema.safeParse({
      ...validBase,
      LEMONSQUEEZY_API_KEY: 'ls_key_123',
      LEMONSQUEEZY_WEBHOOK_SECRET: 'whsec_123',
    })
    expect(result.success).toBe(true)
  })

  it('rejects invalid BETTER_AUTH_URL', () => {
    const result = envSchema.safeParse({
      ...validBase,
      BETTER_AUTH_URL: 'not-a-url',
    })
    expect(result.success).toBe(false)
  })

  it('accepts valid BETTER_AUTH_URL', () => {
    const result = envSchema.safeParse({
      ...validBase,
      BETTER_AUTH_URL: 'https://example.com',
    })
    expect(result.success).toBe(true)
  })

  it('rejects invalid EMAIL_FROM', () => {
    const result = envSchema.safeParse({
      ...validBase,
      POSTMARK_API_TOKEN: 'pk_test',
      EMAIL_FROM: 'not-an-email',
    })
    expect(result.success).toBe(false)
  })

  it('accepts full valid config with all optional fields', () => {
    const result = envSchema.safeParse({
      ...validBase,
      BETTER_AUTH_URL: 'https://app.example.com',
      NEXT_PUBLIC_APP_URL: 'https://app.example.com',
      GOOGLE_CLIENT_ID: 'google-id',
      GOOGLE_CLIENT_SECRET: 'google-secret',
      GITHUB_CLIENT_ID: 'github-id',
      GITHUB_CLIENT_SECRET: 'github-secret',
      POSTMARK_API_TOKEN: 'pm-token',
      EMAIL_FROM: 'hi@example.com',
      LEMONSQUEEZY_API_KEY: 'ls-key',
      LEMONSQUEEZY_WEBHOOK_SECRET: 'ls-secret',
      LEMONSQUEEZY_STORE_ID: 'store-1',
      LEMONSQUEEZY_VARIANT_ID: 'variant-1',
    })
    expect(result.success).toBe(true)
  })
})
