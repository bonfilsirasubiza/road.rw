import { describe, it, expect } from 'vitest'
import { relativeTime } from './relativeTime'

const NOW = new Date('2026-06-10T12:00:00Z').getTime()

function ago(ms) {
  return new Date(NOW - ms).toISOString()
}

function expected(value, unit) {
  return new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(value, unit)
}

describe('relativeTime', () => {
  it('picks the right unit for the distance from now', () => {
    expect(relativeTime(ago(30_000), NOW)).toBe(expected(-30, 'second'))
    expect(relativeTime(ago(5 * 60_000), NOW)).toBe(expected(-5, 'minute'))
    expect(relativeTime(ago(3 * 3600_000), NOW)).toBe(expected(-3, 'hour'))
    expect(relativeTime(ago(2 * 86400_000), NOW)).toBe(expected(-2, 'day'))
    expect(relativeTime(ago(200 * 86400_000), NOW)).toBe(expected(-7, 'month'))
  })

  it('accepts Date objects as well as strings', () => {
    expect(relativeTime(new Date(NOW - 5 * 60_000), NOW)).toBe(expected(-5, 'minute'))
  })

  it('returns an empty string for input it cannot parse', () => {
    expect(relativeTime('not a date')).toBe('')
    expect(relativeTime(undefined)).toBe('')
  })
})
