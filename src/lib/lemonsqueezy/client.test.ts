import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/logger', () => ({
  logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn(), debug: vi.fn() },
}))

describe('createCheckout', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.restoreAllMocks()
  })

  it('sends correct request to LemonSqueezy API', async () => {
    vi.doMock('@/lib/env', () => ({
      env: {
        LEMONSQUEEZY_API_KEY: 'test-api-key',
        LEMONSQUEEZY_STORE_ID: 'store-123',
        LEMONSQUEEZY_VARIANT_ID: 'variant-456',
      },
    }))

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        data: { attributes: { url: 'https://checkout.lemonsqueezy.com/test' } },
      }),
    })
    vi.stubGlobal('fetch', mockFetch)

    const { createCheckout } = await import('./client')
    const url = await createCheckout({
      email: 'user@test.com',
      customData: { user_id: 'usr-1' },
    })

    expect(url).toBe('https://checkout.lemonsqueezy.com/test')
    expect(mockFetch).toHaveBeenCalledOnce()

    const [fetchUrl, fetchOptions] = mockFetch.mock.calls[0]
    expect(fetchUrl).toBe('https://api.lemonsqueezy.com/v1/checkouts')
    expect(fetchOptions.method).toBe('POST')
    expect(fetchOptions.headers['Authorization']).toBe('Bearer test-api-key')

    const body = JSON.parse(fetchOptions.body)
    expect(body.data.type).toBe('checkouts')
    expect(body.data.attributes.checkout_data.email).toBe('user@test.com')
    expect(body.data.attributes.checkout_data.custom.user_id).toBe('usr-1')
    expect(body.data.relationships.store.data.id).toBe('store-123')
    expect(body.data.relationships.variant.data.id).toBe('variant-456')
  })

  it('throws on API error', async () => {
    vi.doMock('@/lib/env', () => ({
      env: {
        LEMONSQUEEZY_API_KEY: 'test-key',
        LEMONSQUEEZY_STORE_ID: 'store-1',
        LEMONSQUEEZY_VARIANT_ID: 'var-1',
      },
    }))

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      text: () => Promise.resolve('Bad Request'),
    }))

    const { createCheckout } = await import('./client')
    await expect(createCheckout()).rejects.toThrow('Failed to create checkout')
  })

  it('throws when not configured', async () => {
    vi.doMock('@/lib/env', () => ({
      env: {
        LEMONSQUEEZY_API_KEY: '',
        LEMONSQUEEZY_STORE_ID: '',
        LEMONSQUEEZY_VARIANT_ID: '',
      },
    }))

    const { createCheckout } = await import('./client')
    await expect(createCheckout()).rejects.toThrow('LemonSqueezy is not configured')
  })
})

describe('getCustomerPortalUrl', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.restoreAllMocks()
  })

  it('fetches customer portal URL', async () => {
    vi.doMock('@/lib/env', () => ({
      env: { LEMONSQUEEZY_API_KEY: 'test-key' },
    }))

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        data: { attributes: { urls: { customer_portal: 'https://portal.lemonsqueezy.com/test' } } },
      }),
    }))

    const { getCustomerPortalUrl } = await import('./client')
    const url = await getCustomerPortalUrl('cust-123')
    expect(url).toBe('https://portal.lemonsqueezy.com/test')
  })

  it('URL-encodes customer ID', async () => {
    vi.doMock('@/lib/env', () => ({
      env: { LEMONSQUEEZY_API_KEY: 'test-key' },
    }))

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        data: { attributes: { urls: { customer_portal: 'https://portal.test' } } },
      }),
    })
    vi.stubGlobal('fetch', mockFetch)

    const { getCustomerPortalUrl } = await import('./client')
    await getCustomerPortalUrl('cust/123&bad')

    const url = mockFetch.mock.calls[0][0]
    expect(url).toContain('cust%2F123%26bad')
  })

  it('throws on API error', async () => {
    vi.doMock('@/lib/env', () => ({
      env: { LEMONSQUEEZY_API_KEY: 'test-key' },
    }))

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      text: () => Promise.resolve('Not Found'),
    }))

    const { getCustomerPortalUrl } = await import('./client')
    await expect(getCustomerPortalUrl('bad-id')).rejects.toThrow('Failed to get customer portal URL')
  })

  it('throws when API key not configured', async () => {
    vi.doMock('@/lib/env', () => ({
      env: { LEMONSQUEEZY_API_KEY: '' },
    }))

    const { getCustomerPortalUrl } = await import('./client')
    await expect(getCustomerPortalUrl('any-id')).rejects.toThrow('LemonSqueezy API key is not configured')
  })
})
