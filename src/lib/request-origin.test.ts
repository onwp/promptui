import { describe, it, expect } from 'vitest'
import { isSameOrigin } from './request-origin'

describe('isSameOrigin', () => {
  const expected = 'https://promptui.com'

  it('treats missing Origin header as same-origin (server-rendered navigations)', () => {
    expect(isSameOrigin(null, expected)).toBe(true)
  })

  it('accepts an exact match', () => {
    expect(isSameOrigin('https://promptui.com', expected)).toBe(true)
  })

  it('ignores trailing slashes on either side', () => {
    expect(isSameOrigin('https://promptui.com/', expected)).toBe(true)
    expect(isSameOrigin('https://promptui.com', 'https://promptui.com/')).toBe(true)
  })

  it('rejects a different domain', () => {
    expect(isSameOrigin('https://evil.com', expected)).toBe(false)
  })

  // Regression: the previous implementation used expectedOrigin.startsWith(origin)
  // which allowed any prefix of the expected origin through.
  it('rejects a prefix of the expected origin', () => {
    expect(isSameOrigin('https://promptui', expected)).toBe(false)
    expect(isSameOrigin('https://promptui.c', expected)).toBe(false)
    expect(isSameOrigin('https://promptui.co', expected)).toBe(false)
  })

  it('rejects a suffix-matching attacker origin', () => {
    expect(isSameOrigin('https://evil.promptui.com', expected)).toBe(false)
    expect(isSameOrigin('https://promptui.com.evil.com', expected)).toBe(false)
  })

  it('distinguishes http from https', () => {
    expect(isSameOrigin('http://promptui.com', expected)).toBe(false)
  })

  it('empty origin string falls through as same-origin (consistent with null)', () => {
    expect(isSameOrigin('', expected)).toBe(true)
  })
})
