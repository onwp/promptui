import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { Platform } from "@/types"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Validate platform value at runtime — defaults to 'ios' for unknown values */
export function validatePlatform(value: string): Platform {
  if (value === 'ios' || value === 'web') return value
  return 'ios'
}

/**
 * Matches Postgres `uuid` values. Used to short-circuit queries with obviously
 * invalid URL params, since Postgres would otherwise raise `22P02` and we'd
 * waste a round trip producing a 500.
 */
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: string | undefined | null): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value)
}
