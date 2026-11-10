import { describe, it, expect } from 'vitest'
import {
  JOURNEY_KEYS,
  memberJourney,
  journeyFromSearch,
  hasActiveReplies,
  latestReplierId,
} from './memberJourney'

describe('memberJourney', () => {
  it('treats an incomplete profile as the bottleneck first', () => {
    expect(memberJourney({ profileCompletion: 20, matchCount: 5 })).toBe('new')
    expect(memberJourney({ profileCompletion: 39, matchCount: 5, hasReplied: true })).toBe('new')
  })

  it('surfaces an active conversation before hunting for new matches', () => {
    expect(
      memberJourney({ profileCompletion: 100, matchCount: 8, hasReplied: true }),
    ).toBe('active')
  })

  it('reports an empty feed as its own state when the profile is done', () => {
    expect(memberJourney({ profileCompletion: 100, matchCount: 0 })).toBe('noMatches')
  })

  it('falls back to ready when matches exist and nothing is pending', () => {
    expect(memberJourney({ profileCompletion: 100, matchCount: 3 })).toBe('ready')
  })

  it('lets a forced state win over derivation', () => {
    expect(memberJourney({ profileCompletion: 100, matchCount: 3, forced: 'returning' })).toBe(
      'returning',
    )
  })

  it('applies sensible defaults when no signals arrive', () => {
    expect(memberJourney()).toBe('new')
  })
})

describe('journeyFromSearch', () => {
  it('reads a recognised journey key in development', () => {
    expect(journeyFromSearch('?journey=active')).toBe('active')
  })

  it('rejects unknown keys and empty queries', () => {
    expect(journeyFromSearch('?journey=nope')).toBe(null)
    expect(journeyFromSearch('')).toBe(null)
    expect(journeyFromSearch('?step=2&journey=ready')).toBe('ready')
  })

  it('exposes every journey key for the dev override', () => {
    expect(JOURNEY_KEYS).toContain('returning')
    expect(JOURNEY_KEYS).toContain('noMatches')
  })
})

describe('conversation helpers', () => {
  it('detects that a conversation has replies', () => {
    expect(hasActiveReplies([])).toBe(false)
    expect(hasActiveReplies([{ lastMessage: null }])).toBe(false)
    expect(hasActiveReplies([{ lastMessage: {} }, { lastMessage: null }])).toBe(true)
  })

  it('returns the other party of the most recent active conversation', () => {
    expect(latestReplierId([{ otherUserId: 7, lastMessage: null }])).toBe(null)
    expect(
      latestReplierId([
        { otherUserId: 7, lastMessage: null },
        { otherUserId: 9, lastMessage: { content: 'hi' } },
      ]),
    ).toBe(9)
  })
})