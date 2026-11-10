import { describe, it, expect } from 'vitest'
import {
  consumeLevelUp,
  hasMilestone,
  markMilestone,
  pendingMilestones,
  reachedMilestones,
} from './milestones'

function memoryStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  }
}

describe('milestones', () => {
  it('derives reached milestones from signals', () => {
    expect(
      reachedMilestones({ photoCount: 2, helloSent: true, storyCount: 1, profileCompletion: 100 }),
    ).toEqual(['firstPhoto', 'firstHello', 'firstStory', 'profileComplete'])
    expect(reachedMilestones({})).toEqual([])
  })

  it('shows each milestone exactly once', () => {
    const storage = memoryStorage()
    const signals = { photoCount: 1, profileCompletion: 100 }

    expect(pendingMilestones(signals, storage)).toEqual(['firstPhoto', 'profileComplete'])

    markMilestone('firstPhoto', storage)
    expect(hasMilestone('firstPhoto', storage)).toBe(true)
    expect(pendingMilestones(signals, storage)).toEqual(['profileComplete'])

    markMilestone('profileComplete', storage)
    expect(pendingMilestones(signals, storage)).toEqual([])
  })

  it('marks idempotently', () => {
    const storage = memoryStorage()
    markMilestone('firstHello', storage)
    markMilestone('firstHello', storage)
    expect(pendingMilestones({ helloSent: true }, storage)).toEqual([])
  })

  it('reports a level up only when the level rises', () => {
    const storage = memoryStorage()
    expect(consumeLevelUp(2, storage)).toBe(true)
    expect(consumeLevelUp(2, storage)).toBe(false)
    expect(consumeLevelUp(1, storage)).toBe(false)
    expect(consumeLevelUp(3, storage)).toBe(true)
  })
})
