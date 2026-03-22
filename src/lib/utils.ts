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
