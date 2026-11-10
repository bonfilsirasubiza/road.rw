import { describe, it, expect } from 'vitest'
import { hasSeenTour, markTourSeen, TOUR_SEEN_KEY } from './tour'

function memoryStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  }
}

describe('tour storage', () => {
  it('is unseen until marked, then stays seen', () => {
    const storage = memoryStorage()
    expect(hasSeenTour(storage)).toBe(false)
    markTourSeen(storage)
    expect(hasSeenTour(storage)).toBe(true)
    expect(storage.getItem(TOUR_SEEN_KEY)).toBe('1')
  })

  it('never throws when storage is unavailable', () => {
    const broken = {
      getItem: () => { throw new Error('nope') },
      setItem: () => { throw new Error('nope') },
    }
    expect(hasSeenTour(broken)).toBe(false)
    expect(() => markTourSeen(broken)).not.toThrow()
  })
})
