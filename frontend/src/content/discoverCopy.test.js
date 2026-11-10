import { describe, it, expect } from 'vitest'
import { discoverCopy, greetingKey, fill } from './discoverCopy'

describe('discoverCopy', () => {
  it('exposes the core sections the Discover page needs', () => {
    expect(discoverCopy.hero.title).toBe('Real People. Real Connections.')
    expect(discoverCopy.sections.featuredMembers.subtitle).toBe(
      'People who share your values',
    )
    expect(discoverCopy.sections.stories.subtitle).toBe(
      'Moments from the community',
    )
    expect(discoverCopy.sections.communities.subtitle).toBe('Find your people')
  })

  it('greetingKey maps the hour to morning/afternoon/evening', () => {
    expect(greetingKey(new Date(2026, 0, 1, 8))).toBe('morning')
    expect(greetingKey(new Date(2026, 0, 1, 13))).toBe('afternoon')
    expect(greetingKey(new Date(2026, 0, 1, 21))).toBe('evening')
  })

  it('fill interpolates tokens and leaves unknown ones intact', () => {
    expect(fill('{count} people match', { count: 12 })).toBe('12 people match')
    expect(fill('Hello {name}', {})).toBe('Hello {name}')
    expect(fill(discoverCopy.toasts.joined, { community: 'Kigali' })).toBe(
      'You joined Kigali. Welcome!',
    )
  })
})
