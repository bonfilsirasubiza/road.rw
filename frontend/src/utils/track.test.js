import { describe, it, expect } from 'vitest'
import { track, TRACK_EVENTS } from './track'

describe('track', () => {
  it('is a no-op that never throws and returns undefined', () => {
    expect(() => track(TRACK_EVENTS.heroCta, { id: 1 })).not.toThrow()
    expect(track()).toBeUndefined()
    expect(track('anything', null)).toBeUndefined()
  })
})
