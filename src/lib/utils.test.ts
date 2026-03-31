import { describe, it, expect } from 'vitest'
import { cn, validatePlatform } from './utils'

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
