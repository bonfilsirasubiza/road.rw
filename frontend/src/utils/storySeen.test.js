import { describe, it, expect, beforeEach } from 'vitest'
import { STORY_SEEN_KEY, isSeen, markSeen, readSeen } from './storySeen'

describe('storySeen', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('uses the moments-specific localStorage key', () => {
    expect(STORY_SEEN_KEY).toBe('portal.moments.seen')
  })

  it('starts empty', () => {
    expect(readSeen()).toEqual([])
  })

  it('persists marked ids under the portal key and is idempotent', () => {
    markSeen('u1')
    markSeen('u1')
    markSeen('u2')
    expect(readSeen()).toEqual(['u1', 'u2'])
    expect(JSON.parse(window.localStorage.getItem(STORY_SEEN_KEY))).toEqual(['u1', 'u2'])
  })

  it('coerces ids to strings so a numeric id still matches', () => {
    markSeen(7)
    expect(isSeen('7')).toBe(true)
    expect(readSeen()).toEqual(['7'])
  })

  it('recovers from corrupt storage instead of throwing', () => {
    window.localStorage.setItem(STORY_SEEN_KEY, 'not-json')
    expect(readSeen()).toEqual([])
  })
})
