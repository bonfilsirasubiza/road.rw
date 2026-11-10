import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../api/client', () => ({ default: { get: vi.fn() } }))

import api from '../api/client'
import { getStories, orderStoryGroups } from './discoverApi'

describe('getStories', () => {
  beforeEach(() => {
    api.get.mockReset()
    window.localStorage.clear()
  })

  it('always returns groups that carry an items array', async () => {
    api.get.mockResolvedValue({
      data: {
        moments: [
          {
            id: 1,
            content: 'Sunset walk',
            imageUrl: '/uploads/profile/a.jpg',
            createdAt: '2026-01-01T00:00:00',
            author: { id: 7, displayName: 'Amara', profileImage: '/uploads/profile/b.jpg' },
          },
        ],
      },
    })
    const groups = await getStories()
    expect(Array.isArray(groups)).toBe(true)
    expect(groups).toHaveLength(1)
    expect(Array.isArray(groups[0].items)).toBe(true)
    expect(groups[0].items).toHaveLength(1)
    expect(groups[0].items[0].mediaUrl).toBe('/uploads/profile/a.jpg')
  })

  it('returns an empty array — never null — when there are no moments', async () => {
    api.get.mockResolvedValue({ data: { moments: null } })
    await expect(getStories()).resolves.toEqual([])
  })

  it('returns an empty array when the payload itself is missing', async () => {
    api.get.mockResolvedValue({ data: null })
    await expect(getStories()).resolves.toEqual([])
  })

  it('normalizes nullable story fields to strings and preserves an items array', async () => {
    api.get.mockResolvedValue({
      data: {
        moments: [{
          id: null,
          content: null,
          imageUrl: null,
          mediaUrl: null,
          createdAt: null,
          author: { id: 7, displayName: null, profileImage: null },
        }],
      },
    })

    const [group] = await getStories()
    expect(group).toMatchObject({
      userId: '7',
      name: 'Member',
      avatarUrl: '',
      seen: false,
    })
    expect(group.items).toHaveLength(1)
    expect(group.items[0]).toMatchObject({
      id: '',
      content: '',
      createdAt: '',
    })
    expect(typeof group.items[0].mediaUrl).toBe('string')
  })
})

describe('orderStoryGroups', () => {
  it('puts the own story first, then unseen, then seen, keeping feed order', () => {
    const ordered = orderStoryGroups(
      [
        { userId: 'seen-1', seen: true },
        { userId: 'unseen-1', seen: false },
        { userId: 'me', seen: true },
        { userId: 'unseen-2', seen: false },
      ],
      'me',
    )
    expect(ordered.map((group) => group.userId)).toEqual(['me', 'unseen-1', 'unseen-2', 'seen-1'])
    ordered.forEach((group) => expect(Array.isArray(group.items)).toBe(true))
  })

  it('orders locally seen stories after unseen stories', () => {
    window.localStorage.setItem('portal.moments.seen', JSON.stringify(['seen']))
    const ordered = orderStoryGroups([
      { userId: 'seen', items: null },
      { userId: 'unseen', seen: false, items: null },
    ])

    expect(ordered.map((group) => group.userId)).toEqual(['unseen', 'seen'])
    expect(ordered[1].seen).toBe(true)
    expect(ordered.every((group) => Array.isArray(group.items))).toBe(true)
  })
})
