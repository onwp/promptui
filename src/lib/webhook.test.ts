import { describe, it, expect } from 'vitest'
import crypto from 'crypto'

// Test webhook signature verification logic in isolation
function verifySignature(payload: string, signature: string, secret: string): boolean {
  const hmac = crypto.createHmac('sha256', secret)
  const digest = hmac.update(payload).digest('hex')
  try {
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(digest))
  } catch {
    return false
  }
}

function createSignature(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex')
}

describe('webhook signature verification', () => {
  const secret = 'test-webhook-secret-123'
  const payload = JSON.stringify({ event: 'test', data: { id: 1 } })

  it('accepts valid signature', () => {
    const sig = createSignature(payload, secret)
    expect(verifySignature(payload, sig, secret)).toBe(true)
  })

  it('rejects invalid signature', () => {
    expect(verifySignature(payload, 'invalid-hex', secret)).toBe(false)
  })

  it('rejects tampered payload', () => {
    const sig = createSignature(payload, secret)
    const tampered = payload + 'extra'
    expect(verifySignature(tampered, sig, secret)).toBe(false)
  })

  it('rejects wrong secret', () => {
    const sig = createSignature(payload, secret)
    expect(verifySignature(payload, sig, 'wrong-secret')).toBe(false)
  })

  it('rejects empty signature', () => {
    expect(verifySignature(payload, '', secret)).toBe(false)
  })

  it('handles empty payload', () => {
    const sig = createSignature('', secret)
    expect(verifySignature('', sig, secret)).toBe(true)
  })

  it('signature is hex string of 64 chars', () => {
    const sig = createSignature(payload, secret)
    expect(sig).toMatch(/^[0-9a-f]{64}$/)
  })

  it('different payloads produce different signatures', () => {
    const sig1 = createSignature('payload1', secret)
    const sig2 = createSignature('payload2', secret)
    expect(sig1).not.toBe(sig2)
  })
})

// Handler decision model: describes what the webhook route returns for each
// combination of inputs. Mirrors the switch in the route — refactor both
// together when the route changes.
type WebhookOutcome = 'invalid_signature' | 'invalid_json' | 'duplicate' | 'ok'

function routeDecision({
  hasSignature,
  signatureValid,
  jsonValid,
  isDuplicate,
}: {
  hasSignature: boolean
  signatureValid: boolean
  jsonValid: boolean
  isDuplicate: boolean
}): WebhookOutcome {
  if (!hasSignature || !signatureValid) return 'invalid_signature'
  if (!jsonValid) return 'invalid_json'
  if (isDuplicate) return 'duplicate'
  return 'ok'
}

describe('lemonsqueezy webhook decision model', () => {
  it('rejects missing signature before parsing body', () => {
    expect(
      routeDecision({ hasSignature: false, signatureValid: false, jsonValid: false, isDuplicate: false })
    ).toBe('invalid_signature')
  })

  it('rejects invalid signature', () => {
    expect(
      routeDecision({ hasSignature: true, signatureValid: false, jsonValid: true, isDuplicate: false })
    ).toBe('invalid_signature')
  })

  // Regression: previously, invalid JSON after a valid signature threw into
  // the outer catch and returned 500, causing LemonSqueezy to retry
  // indefinitely on malformed payloads. We now return 400.
  it('returns invalid_json only after signature passes', () => {
    expect(
      routeDecision({ hasSignature: true, signatureValid: true, jsonValid: false, isDuplicate: false })
    ).toBe('invalid_json')
  })

  it('short-circuits on duplicate webhook id', () => {
    expect(
      routeDecision({ hasSignature: true, signatureValid: true, jsonValid: true, isDuplicate: true })
    ).toBe('duplicate')
  })

  it('passes through to event handler for fresh valid payload', () => {
    expect(
      routeDecision({ hasSignature: true, signatureValid: true, jsonValid: true, isDuplicate: false })
    ).toBe('ok')
  })
})
