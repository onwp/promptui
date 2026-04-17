import { describe, it, expect } from 'vitest'
import { cn, validatePlatform, isUuid } from './utils'

describe('cn', () => {
  it('merges class names', () => {
    expect(cn('foo', 'bar')).toBe('foo bar')
  })

  it('handles conditional classes', () => {
    expect(cn('base', false && 'hidden', 'visible')).toBe('base visible')
  })

  it('merges tailwind conflicts', () => {
    expect(cn('p-4', 'p-2')).toBe('p-2')
  })

  it('handles empty inputs', () => {
    expect(cn()).toBe('')
  })

  it('handles undefined and null', () => {
    expect(cn('base', undefined, null, 'end')).toBe('base end')
  })

  it('merges complex tailwind classes', () => {
    expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500')
  })
})

describe('validatePlatform', () => {
  it('returns ios for ios', () => {
    expect(validatePlatform('ios')).toBe('ios')
  })

  it('returns web for web', () => {
    expect(validatePlatform('web')).toBe('web')
  })

  it('defaults to ios for unknown values', () => {
    expect(validatePlatform('android')).toBe('ios')
    expect(validatePlatform('')).toBe('ios')
    expect(validatePlatform('IOS')).toBe('ios')
    expect(validatePlatform('WEB')).toBe('ios')
  })
})

describe('isUuid', () => {
  it('accepts a canonical UUIDv4', () => {
    expect(isUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true)
  })

  it('accepts uppercase hex', () => {
    expect(isUuid('550E8400-E29B-41D4-A716-446655440000')).toBe(true)
  })

  it('rejects non-UUID strings', () => {
    expect(isUuid('not-a-uuid')).toBe(false)
    expect(isUuid('')).toBe(false)
    expect(isUuid('latest')).toBe(false)
  })

  it('rejects the right shape but wrong character set', () => {
    expect(isUuid('zzzzzzzz-zzzz-zzzz-zzzz-zzzzzzzzzzzz')).toBe(false)
  })

  it('rejects unanchored matches (no partial acceptance)', () => {
    expect(isUuid(' 550e8400-e29b-41d4-a716-446655440000 ')).toBe(false)
    expect(isUuid('550e8400-e29b-41d4-a716-446655440000-extra')).toBe(false)
  })

  it('handles null/undefined', () => {
    expect(isUuid(null)).toBe(false)
    expect(isUuid(undefined)).toBe(false)
  })

  it('rejects non-string input', () => {
    // @ts-expect-error — asserting runtime guard on bad input
    expect(isUuid(123)).toBe(false)
    // @ts-expect-error — asserting runtime guard on bad input
    expect(isUuid({})).toBe(false)
  })
})
