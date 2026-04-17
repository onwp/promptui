import { describe, it, expect } from 'vitest'
import {
  APP_NAME,
  FREE_SAVES_LIMIT,
  PRO_PRICE,
  API_ROUTES,
  IMAGE_SIZES,
  GRID_COLS,
  DEFAULT_PAGE_SIZE,
  APPS_PAGE_SIZE,
  MAX_SEARCH_QUERY_LENGTH,
  MAX_SEARCH_FILTER_ITEMS,
  MAX_COLLECTIONS_PER_USER,
  MAX_SCREENS_PER_COLLECTION,
  SORT_OPTIONS,
  PROMPT_TYPES,
} from './constants'

describe('constants', () => {
  it('APP_NAME is PromptUI', () => {
    expect(APP_NAME).toBe('PromptUI')
  })

  it('FREE_SAVES_LIMIT is a positive number', () => {
    expect(FREE_SAVES_LIMIT).toBeGreaterThan(0)
    expect(Number.isInteger(FREE_SAVES_LIMIT)).toBe(true)
  })

  it('PRO_PRICE is a positive number', () => {
    expect(PRO_PRICE).toBeGreaterThan(0)
  })

  it('API_ROUTES has expected keys', () => {
    expect(API_ROUTES.APPS).toBe('/api/apps')
    expect(API_ROUTES.AUTH).toBe('/api/auth')
    expect(API_ROUTES.WEBHOOKS).toBe('/api/webhooks')
    expect(API_ROUTES.PROMPTS).toBe('/api/prompts')
  })

  it('IMAGE_SIZES are in ascending order', () => {
    expect(IMAGE_SIZES.BLUR).toBeLessThan(IMAGE_SIZES.THUMBNAIL)
    expect(IMAGE_SIZES.THUMBNAIL).toBeLessThan(IMAGE_SIZES.SMALL)
    expect(IMAGE_SIZES.SMALL).toBeLessThan(IMAGE_SIZES.MEDIUM)
    expect(IMAGE_SIZES.MEDIUM).toBeLessThan(IMAGE_SIZES.LARGE)
  })

  it('GRID_COLS increase with screen size', () => {
    expect(GRID_COLS.MOBILE).toBeLessThan(GRID_COLS.TABLET)
    expect(GRID_COLS.TABLET).toBeLessThan(GRID_COLS.DESKTOP)
  })

  it('DEFAULT_PAGE_SIZE is reasonable', () => {
    expect(DEFAULT_PAGE_SIZE).toBeGreaterThanOrEqual(10)
    expect(DEFAULT_PAGE_SIZE).toBeLessThanOrEqual(100)
  })

  it('SORT_OPTIONS has expected values', () => {
    const values = SORT_OPTIONS.map((o) => o.value)
    expect(values).toContain('latest')
    expect(values).toContain('popular')
    expect(values).toContain('top')
  })

  it('SORT_OPTIONS all have labels', () => {
    for (const opt of SORT_OPTIONS) {
      expect(opt.label).toBeTruthy()
    }
  })

  it('PROMPT_TYPES has expected values', () => {
    const values = PROMPT_TYPES.map((t) => t.value)
    expect(values).toContain('v0')
    expect(values).toContain('claude_cli')
    expect(values).toContain('cursor')
    expect(values).toContain('react_native')
    expect(values).toContain('swift')
  })

  it('PROMPT_TYPES all have labels and descriptions', () => {
    for (const pt of PROMPT_TYPES) {
      expect(pt.label).toBeTruthy()
      expect(pt.description).toBeTruthy()
    }
  })

  it('pagination and search limits are positive integers', () => {
    for (const n of [
      APPS_PAGE_SIZE,
      MAX_SEARCH_QUERY_LENGTH,
      MAX_SEARCH_FILTER_ITEMS,
      MAX_COLLECTIONS_PER_USER,
      MAX_SCREENS_PER_COLLECTION,
    ]) {
      expect(Number.isInteger(n)).toBe(true)
      expect(n).toBeGreaterThan(0)
    }
  })

  it('APPS_PAGE_SIZE matches the value expected by the server actions and clients', () => {
    // The "load more" logic infers `hasMore` from the batch size; keep these in sync.
    expect(APPS_PAGE_SIZE).toBe(24)
  })
})
