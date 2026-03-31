import { z } from 'zod'

/**
 * Environment variable validation schema
 * This ensures all required env vars are present at build/runtime
 */
const envSchema = z.object({
  // Database (required)
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  // better-auth (required - critical for session security)
  BETTER_AUTH_SECRET: z.string().min(32, 'BETTER_AUTH_SECRET must be at least 32 characters'),
  BETTER_AUTH_URL: z.string().url().optional(),
  NEXT_PUBLIC_APP_URL: z.string().url().optional(),

  // OAuth providers (optional)
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
  GITHUB_CLIENT_ID: z.string().min(1).optional(),
  GITHUB_CLIENT_SECRET: z.string().min(1).optional(),

  // Postmark (optional — email sending)
  POSTMARK_API_TOKEN: z.string().min(1).optional(),
  EMAIL_FROM: z.string().email().optional(),

  // LemonSqueezy (optional)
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

// Validate on import
const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('❌ Invalid environment variables:')
  console.error(parsed.error.flatten().fieldErrors)

  // Only throw in production to prevent crashes during development
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Invalid environment variables')
  }
}

// Export validated env vars — use parsed.data when available, fallback for dev
const validatedData = parsed.success ? parsed.data : null

// Ensure BETTER_AUTH_SECRET is never empty — critical for session security
const resolvedAuthSecret = validatedData?.BETTER_AUTH_SECRET ?? process.env.BETTER_AUTH_SECRET ?? ''
if (!resolvedAuthSecret && process.env.NODE_ENV !== 'test') {
  throw new Error('BETTER_AUTH_SECRET is required — sessions cannot be signed with an empty secret')
}

export const env = {
  DATABASE_URL: validatedData?.DATABASE_URL ?? process.env.DATABASE_URL ?? '',
  BETTER_AUTH_SECRET: resolvedAuthSecret,
  BETTER_AUTH_URL: validatedData?.BETTER_AUTH_URL ?? process.env.BETTER_AUTH_URL,
  NEXT_PUBLIC_APP_URL: validatedData?.NEXT_PUBLIC_APP_URL ?? process.env.NEXT_PUBLIC_APP_URL,
  GOOGLE_CLIENT_ID: validatedData?.GOOGLE_CLIENT_ID ?? process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: validatedData?.GOOGLE_CLIENT_SECRET ?? process.env.GOOGLE_CLIENT_SECRET,
  GITHUB_CLIENT_ID: validatedData?.GITHUB_CLIENT_ID ?? process.env.GITHUB_CLIENT_ID,
  GITHUB_CLIENT_SECRET: validatedData?.GITHUB_CLIENT_SECRET ?? process.env.GITHUB_CLIENT_SECRET,
  LEMONSQUEEZY_API_KEY: validatedData?.LEMONSQUEEZY_API_KEY ?? process.env.LEMONSQUEEZY_API_KEY,
  LEMONSQUEEZY_WEBHOOK_SECRET: validatedData?.LEMONSQUEEZY_WEBHOOK_SECRET ?? process.env.LEMONSQUEEZY_WEBHOOK_SECRET,
  LEMONSQUEEZY_STORE_ID: validatedData?.LEMONSQUEEZY_STORE_ID ?? process.env.LEMONSQUEEZY_STORE_ID,
  LEMONSQUEEZY_VARIANT_ID: validatedData?.LEMONSQUEEZY_VARIANT_ID ?? process.env.LEMONSQUEEZY_VARIANT_ID,
  POSTMARK_API_TOKEN: validatedData?.POSTMARK_API_TOKEN ?? process.env.POSTMARK_API_TOKEN,
  EMAIL_FROM: validatedData?.EMAIL_FROM ?? process.env.EMAIL_FROM ?? 'hello@promptui.com',
} as const
