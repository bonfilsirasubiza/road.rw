import { beforeEach, describe, expect, it } from 'vitest'
import {
  filterMoments,
  MOMENT_FILTER_KEY,
  momentFilters,
  readMomentFilter,
  readSavedMoments,
  SAVED_MOMENTS_KEY,
  toggleMomentReactionOptimistically,
  writeMomentFilter,
  writeSavedMoments,
} from './momentsFeed'

describe('moments feed filters', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('only exposes filters backed by the available moments data', () => {
    expect(momentFilters.map(({ id }) => id)).toEqual(['all', 'recent', 'saved'])
  })

  it('persists and restores a valid filter choice', () => {
    writeMomentFilter('recent')

    expect(window.localStorage.getItem(MOMENT_FILTER_KEY)).toBe('recent')
    expect(readMomentFilter()).toBe('recent')
  })

  it('ignores unsupported saved filter values', () => {
    window.localStorage.setItem(MOMENT_FILTER_KEY, 'nearby')

    expect(readMomentFilter()).toBe('all')
  })

  it('filters recent moments to the last seven days and handles null lists', () => {
    const now = Date.now()
    const results = filterMoments([
      { id: 'recent', createdAt: new Date(now - 1000).toISOString() },
      { id: 'old', createdAt: new Date(now - 8 * 24 * 60 * 60 * 1000).toISOString() },
      { id: 'unknown', createdAt: '' },
    ], 'recent', now)

    expect(results.map(({ id }) => id)).toEqual(['recent'])
    expect(filterMoments(null, 'all')).toEqual([])
  })

  it('persists saved ids and filters the saved moments', () => {
    writeSavedMoments(['m1'])
    expect(window.localStorage.getItem(SAVED_MOMENTS_KEY)).toBe('["m1"]')
    expect(readSavedMoments()).toEqual(['m1'])
    expect(filterMoments([{ id: 'm1' }, { id: 'm2' }], 'saved', Date.now(), readSavedMoments()))
      .toEqual([{ id: 'm1' }])
  })

  it('rolls an optimistic reaction back when the endpoint fails', async () => {
    const moments = [{
      id: 'm1',
      myReaction: '',
      reactions: {},
      reactionCount: 0,
    }]
    let current = moments
    const setMoments = (update) => { current = update(current) }

    await expect(toggleMomentReactionOptimistically({
      moments,
      setMoments,
      momentId: 'm1',
      emoji: '❤️',
      request: () => Promise.reject(new Error('network')),
    })).rejects.toThrow('network')

    expect(current).toEqual(moments)
  })
})
