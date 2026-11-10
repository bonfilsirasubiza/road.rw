import { describe, it, expect } from 'vitest'
import { isRouteActive } from './routing'

describe('isRouteActive', () => {
  it('matches the exact path', () => {
    expect(isRouteActive('/discover', '/discover')).toBe(true)
    expect(isRouteActive('/discover', '/profile')).toBe(false)
  })

  it('matches child routes', () => {
    expect(isRouteActive('/introduction', '/introduction/123')).toBe(true)
    expect(isRouteActive('/matches', '/matches/42/details')).toBe(true)
  })

  it('does not match a sibling prefix', () => {
    expect(isRouteActive('/introduction', '/introductions/new')).toBe(false)
    expect(isRouteActive('/profile', '/profiles')).toBe(false)
  })

  it('handles empty targets defensively', () => {
    expect(isRouteActive('', '/x')).toBe(false)
    expect(isRouteActive(null, '/x')).toBe(false)
  })
})