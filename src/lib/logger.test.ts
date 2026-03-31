import { describe, it, expect, vi, beforeEach } from 'vitest'
import { logger } from './logger'

describe('logger', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('logs info messages as JSON', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {})
    logger.info('test message')
    expect(spy).toHaveBeenCalledOnce()
    const parsed = JSON.parse(spy.mock.calls[0][0])
    expect(parsed.level).toBe('info')
    expect(parsed.message).toBe('test message')
    expect(parsed.timestamp).toBeDefined()
  })

  it('logs error messages to console.error', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    logger.error('error message')
    expect(spy).toHaveBeenCalledOnce()
    const parsed = JSON.parse(spy.mock.calls[0][0])
    expect(parsed.level).toBe('error')
  })

  it('logs warn messages to console.warn', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    logger.warn('warning')
    expect(spy).toHaveBeenCalledOnce()
    const parsed = JSON.parse(spy.mock.calls[0][0])
    expect(parsed.level).toBe('warn')
  })

  it('logs debug messages to console.debug', () => {
    const spy = vi.spyOn(console, 'debug').mockImplementation(() => {})
    logger.debug('debug info')
    expect(spy).toHaveBeenCalledOnce()
    const parsed = JSON.parse(spy.mock.calls[0][0])
    expect(parsed.level).toBe('debug')
  })

  it('includes context in log output', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {})
    logger.info('with context', { userId: '123', action: 'test' })
    const parsed = JSON.parse(spy.mock.calls[0][0])
    expect(parsed.context).toEqual({ userId: '123', action: 'test' })
  })

  it('omits context key when not provided', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {})
    logger.info('no context')
    const parsed = JSON.parse(spy.mock.calls[0][0])
    expect(parsed.context).toBeUndefined()
  })

  it('outputs valid ISO timestamp', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {})
    logger.info('timestamp test')
    const parsed = JSON.parse(spy.mock.calls[0][0])
    expect(new Date(parsed.timestamp).toISOString()).toBe(parsed.timestamp)
  })
})
