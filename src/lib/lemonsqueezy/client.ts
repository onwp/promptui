import { env } from '@/lib/env'
import { logger } from '@/lib/logger'

const LEMONSQUEEZY_API_URL = 'https://api.lemonsqueezy.com/v1'

interface CheckoutOptions {
  email?: string
  customData?: Record<string, string>
}

export async function createCheckout(options: CheckoutOptions = {}) {
  if (!env.LEMONSQUEEZY_API_KEY || !env.LEMONSQUEEZY_STORE_ID || !env.LEMONSQUEEZY_VARIANT_ID) {
    throw new Error('LemonSqueezy is not configured. Missing API key, store ID, or variant ID.')
  }

  const response = await fetch(`${LEMONSQUEEZY_API_URL}/checkouts`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${env.LEMONSQUEEZY_API_KEY}`,
      'Content-Type': 'application/vnd.api+json',
      'Accept': 'application/vnd.api+json',
    },
    body: JSON.stringify({
      data: {
        type: 'checkouts',
        attributes: {
          checkout_data: {
            email: options.email,
            custom: options.customData,
          },
        },
        relationships: {
          store: {
            data: {
              type: 'stores',
              id: env.LEMONSQUEEZY_STORE_ID,
            },
          },
          variant: {
            data: {
              type: 'variants',
              id: env.LEMONSQUEEZY_VARIANT_ID,
            },
          },
        },
      },
    }),
  })

  if (!response.ok) {
    const errorData = await response.text()
    logger.error('LemonSqueezy checkout error', { response: errorData })
    throw new Error('Failed to create checkout')
  }

  const data = await response.json()
  return data.data.attributes.url
}

export async function getCustomerPortalUrl(customerId: string) {
  if (!env.LEMONSQUEEZY_API_KEY) {
    throw new Error('LemonSqueezy API key is not configured')
  }

  const response = await fetch(
    `${LEMONSQUEEZY_API_URL}/customers/${encodeURIComponent(customerId)}`,
    {
      headers: {
        'Authorization': `Bearer ${env.LEMONSQUEEZY_API_KEY}`,
        'Accept': 'application/vnd.api+json',
      },
    }
  )

  if (!response.ok) {
    const errorData = await response.text()
    logger.error('LemonSqueezy customer portal error', { response: errorData, customerId })
    throw new Error('Failed to get customer portal URL')
  }

  const data = await response.json()
  return data.data.attributes.urls.customer_portal
}
