import { describe, expect, it } from 'vitest'
import { sanitizeReturnTo, getPostAuthRedirect } from './authRedirect'

describe('sanitizeReturnTo (return-to validation)', () => {
  it('accepts internal portal routes', () => {
    expect(sanitizeReturnTo('/hubs')).toBe('/hubs')
    expect(sanitizeReturnTo('/discover')).toBe('/discover')
    expect(sanitizeReturnTo('/preferences')).toBe('/preferences')
  })

  it('preserves the query string', () => {
    expect(sanitizeReturnTo('/hubs?tab=joined')).toBe('/hubs?tab=joined')
  })

  it('rejects absolute http URLs', () => {
    expect(sanitizeReturnTo('http://evil.com/')).toBeNull()
    expect(sanitizeReturnTo('https://evil.com/@self')).toBeNull()
  })

  it('rejects protocol-relative URLs', () => {
    expect(sanitizeReturnTo('//evil.com/')).toBeNull()
  })

  it('rejects URLs with a scheme', () => {
    expect(sanitizeReturnTo('javascript:alert(1)')).toBeNull()
    expect(sanitizeReturnTo('data:text/html,<x>')).toBeNull()
  })

  it('rejects backslash/escape paths', () => {
    expect(sanitizeReturnTo('/\\evil.com')).toBeNull()
  })

  it('rejects empty and non-string input', () => {
    expect(sanitizeReturnTo('')).toBeNull()
    expect(sanitizeReturnTo(null)).toBeNull()
    expect(sanitizeReturnTo(undefined)).toBeNull()
  })

  it('rejects auth pages as return targets', () => {
    expect(sanitizeReturnTo('/login')).toBeNull()
    expect(sanitizeReturnTo('/register')).toBeNull()
  })

  it('sends a logged-out visitor to login with a validated internal target', () => {
    expect(getPostAuthRedirect('/hubs', { isAuthenticated: false })).toBe(
      '/login?redirect=%2Fhubs'
    )
  })

  it('rejects external targets even for getPostAuthRedirect', () => {
    expect(getPostAuthRedirect('https://evil.com/', { isAuthenticated: false })).toBe(
      '/login?redirect=%2Fdashboard'
    )
  })
})
