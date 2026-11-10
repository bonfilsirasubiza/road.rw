import { describe, it, expect } from 'vitest'
import {
  compactNumber,
  dateBadge,
  formatActivityRange,
  matchesInterest,
} from './communityFormat'

describe('compactNumber', () => {
  it('abbreviates large counts', () => {
    expect(compactNumber(12400)).toBe('12.4K')
  })

  it('keeps small counts intact', () => {
    expect(compactNumber(7)).toBe('7')
  })

  it('guards against junk input', () => {
    expect(compactNumber(undefined)).toBe('0')
    expect(compactNumber('nope')).toBe('0')
  })
})

describe('dateBadge', () => {
  it('splits a date into a month label and day number', () => {
    const { month, day } = dateBadge('2026-11-12T18:00:00Z')
    expect(month.length).toBeGreaterThan(0)
    expect(day).toMatch(/\d/)
  })

  it('returns empty parts for an invalid date', () => {
    expect(dateBadge('not-a-date')).toEqual({ month: '', day: '' })
  })
})

describe('formatActivityRange', () => {
  it('returns a string for a valid start', () => {
    const range = formatActivityRange('2026-11-12T18:00:00Z', '2026-11-12T20:00:00Z')
    expect(typeof range).toBe('string')
    expect(range.length).toBeGreaterThan(0)
  })

  it('is blank without a usable start', () => {
    expect(formatActivityRange('', '')).toBe('')
  })
})

describe('matchesInterest', () => {
  const member = { interests: ['Travel', 'Music'], city: 'Kigali' }

  it('matches everything when no interest is chosen', () => {
    expect(matchesInterest(member, null)).toBe(true)
    expect(matchesInterest(member, '')).toBe(true)
  })

  it('matches case-insensitively against interests', () => {
    expect(matchesInterest(member, 'travel')).toBe(true)
    expect(matchesInterest(member, 'MUSIC')).toBe(true)
  })

  it('matches against location text too', () => {
    expect(matchesInterest(member, 'kigali')).toBe(true)
  })

  it('is false when nothing matches', () => {
    expect(matchesInterest(member, 'Books')).toBe(false)
  })

  it('tolerates records without an interests array', () => {
    expect(matchesInterest({ title: 'Pottery workshop' }, 'pottery')).toBe(true)
    expect(matchesInterest(undefined, 'books')).toBe(false)
  })
})
