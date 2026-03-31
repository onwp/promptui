import { describe, it, expect } from 'vitest'

// Test middleware routing logic in isolation
const protectedRoutes = ['/account', '/saved']
const authRoutes = ['/auth/login', '/auth/signup']
const protectedApiPrefixes = ['/api/checkout', '/api/billing-portal', '/api/prompts']

function getMiddlewareAction(
  pathname: string,
  isAuthenticated: boolean
): 'redirect-home' | 'redirect-login' | 'reject-401' | 'pass' {
  if (isAuthenticated && authRoutes.some((route) => pathname.startsWith(route))) {
    return 'redirect-home'
  }
  if (!isAuthenticated && protectedRoutes.some((route) => pathname.startsWith(route))) {
    return 'redirect-login'
  }
  if (!isAuthenticated && protectedApiPrefixes.some((prefix) => pathname.startsWith(prefix))) {
    return 'reject-401'
  }
  return 'pass'
}

describe('middleware routing logic', () => {
  describe('authenticated user', () => {
    it('redirects away from login', () => {
      expect(getMiddlewareAction('/auth/login', true)).toBe('redirect-home')
    })

    it('redirects away from signup', () => {
      expect(getMiddlewareAction('/auth/signup', true)).toBe('redirect-home')
    })

    it('allows access to protected routes', () => {
      expect(getMiddlewareAction('/account', true)).toBe('pass')
      expect(getMiddlewareAction('/saved/mobile/screens', true)).toBe('pass')
    })

    it('allows access to protected API routes', () => {
      expect(getMiddlewareAction('/api/checkout', true)).toBe('pass')
      expect(getMiddlewareAction('/api/billing-portal', true)).toBe('pass')
      expect(getMiddlewareAction('/api/prompts/123', true)).toBe('pass')
    })

    it('allows access to public routes', () => {
      expect(getMiddlewareAction('/', true)).toBe('pass')
      expect(getMiddlewareAction('/discover/apps/ios/latest', true)).toBe('pass')
    })
  })

  describe('unauthenticated user', () => {
    it('allows access to auth pages', () => {
      expect(getMiddlewareAction('/auth/login', false)).toBe('pass')
      expect(getMiddlewareAction('/auth/signup', false)).toBe('pass')
    })

    it('redirects from protected page routes', () => {
      expect(getMiddlewareAction('/account', false)).toBe('redirect-login')
      expect(getMiddlewareAction('/saved/mobile/screens', false)).toBe('redirect-login')
    })

    it('rejects protected API routes with 401', () => {
      expect(getMiddlewareAction('/api/checkout', false)).toBe('reject-401')
      expect(getMiddlewareAction('/api/billing-portal', false)).toBe('reject-401')
      expect(getMiddlewareAction('/api/prompts/some-id', false)).toBe('reject-401')
    })

    it('allows access to public routes', () => {
      expect(getMiddlewareAction('/', false)).toBe('pass')
      expect(getMiddlewareAction('/discover/apps/ios/latest', false)).toBe('pass')
      expect(getMiddlewareAction('/search/apps/ios', false)).toBe('pass')
      expect(getMiddlewareAction('/apps/some-slug/latest/screens', false)).toBe('pass')
    })

    it('allows webhook routes (not in protected list)', () => {
      expect(getMiddlewareAction('/api/webhooks/lemonsqueezy', false)).toBe('pass')
    })

    it('allows auth API routes', () => {
      expect(getMiddlewareAction('/api/auth/signin', false)).toBe('pass')
    })
  })
})

describe('middleware matcher pattern', () => {
  const matcherRegex = /\/((?!_next\/static|_next\/image|favicon\.ico|images|.*\..*$).*)/

  it('matches regular routes', () => {
    expect(matcherRegex.test('/account')).toBe(true)
    expect(matcherRegex.test('/discover/apps/ios/latest')).toBe(true)
    expect(matcherRegex.test('/api/checkout')).toBe(true)
  })

  it('excludes Next.js static files', () => {
    expect(matcherRegex.test('/_next/static/chunks/main.js')).toBe(false)
    expect(matcherRegex.test('/_next/image?url=...')).toBe(false)
  })

  it('excludes favicon', () => {
    expect(matcherRegex.test('/favicon.ico')).toBe(false)
  })

  it('excludes files with extensions', () => {
    expect(matcherRegex.test('/robots.txt')).toBe(false)
    expect(matcherRegex.test('/sitemap.xml')).toBe(false)
  })

  it('matches root path', () => {
    expect(matcherRegex.test('/')).toBe(true)
  })
})
