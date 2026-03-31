import { describe, it, expect } from 'vitest'

// Test the sanitizeForMeta function from search page
function sanitizeForMeta(str: string): string {
  return str.replace(/[<>"'&]/g, '').slice(0, 200)
}

describe('sanitizeForMeta', () => {
  it('removes angle brackets', () => {
    expect(sanitizeForMeta('hello <script>alert(1)</script>')).toBe('hello scriptalert(1)/script')
  })

  it('removes quotes', () => {
    expect(sanitizeForMeta('test "quoted" value')).toBe('test quoted value')
    expect(sanitizeForMeta("test 'single' quoted")).toBe('test single quoted')
  })

  it('removes ampersand', () => {
    expect(sanitizeForMeta('foo & bar')).toBe('foo  bar')
  })

  it('truncates to 200 chars', () => {
    const long = 'a'.repeat(300)
    expect(sanitizeForMeta(long)).toHaveLength(200)
  })

  it('handles empty string', () => {
    expect(sanitizeForMeta('')).toBe('')
  })

  it('preserves normal text', () => {
    expect(sanitizeForMeta('Search for apps')).toBe('Search for apps')
  })

  it('handles unicode', () => {
    expect(sanitizeForMeta('café résumé')).toBe('café résumé')
  })

  it('removes multiple dangerous characters', () => {
    // = sign is not in the strip list, only < > " ' &
    expect(sanitizeForMeta('<img src="x" onerror="alert(1)">')).toBe('img src=x onerror=alert(1)')
  })

  it('handles string with only dangerous chars', () => {
    expect(sanitizeForMeta('<>"\'&')).toBe('')
  })
})

// Test the search query ILIKE escaping from search.ts
function escapeForIlike(query: string): string {
  return query.replace(/[%_\\]/g, '\\$&')
}

describe('escapeForIlike', () => {
  it('escapes percent sign', () => {
    expect(escapeForIlike('100%')).toBe('100\\%')
  })

  it('escapes underscore', () => {
    expect(escapeForIlike('some_thing')).toBe('some\\_thing')
  })

  it('escapes backslash', () => {
    expect(escapeForIlike('path\\to')).toBe('path\\\\to')
  })

  it('preserves normal text', () => {
    expect(escapeForIlike('hello world')).toBe('hello world')
  })

  it('escapes multiple special chars', () => {
    expect(escapeForIlike('%_test_%')).toBe('\\%\\_test\\_\\%')
  })

  it('handles empty string', () => {
    expect(escapeForIlike('')).toBe('')
  })
})
