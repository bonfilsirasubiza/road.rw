import { describe, expect, it } from 'vitest'
import { normalizeMoment } from './momentsApi'

describe('normalizeMoment', () => {
  it('normalizes null API payloads to non-null strings and arrays', () => {
    expect(normalizeMoment(null)).toEqual({
      id: '',
      content: '',
      imageUrl: '',
      createdAt: '',
      isMine: false,
      author: {
        id: '',
        displayName: 'Member',
        profileImage: '',
        city: '',
        country: '',
        verified: false,
      },
      reactions: {},
      reactionCount: 0,
      myReaction: '',
      comments: [],
    })
  })

  it('normalizes comments, locations and available verification fields', () => {
    const normalized = normalizeMoment({
      id: 7,
      imageUrl: null,
      author: {
        id: 3,
        displayName: 'Amara',
        city: 'Kigali',
        country: 'Rwanda',
        blueTick: true,
      },
      comments: [{
        id: 2,
        comment: 'Nice moment',
        author: { id: 4, displayName: 'Leo' },
      }],
      reactions: { '❤️': 2 },
      reactionCount: 2,
    })

    expect(normalized.id).toBe('7')
    expect(normalized.imageUrl).toBe('')
    expect(normalized.author).toMatchObject({
      city: 'Kigali',
      country: 'Rwanda',
      verified: true,
    })
    expect(normalized.comments[0]).toMatchObject({
      id: '2',
      comment: 'Nice moment',
      author: { id: '4', displayName: 'Leo', profileImage: '' },
    })
  })
})
