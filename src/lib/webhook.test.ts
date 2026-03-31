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
