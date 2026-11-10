import { describe, it, expect } from 'vitest'
import {
  hubCounts, hubRows, countryChips, filterHubs, sortHubItems, visibleSlice,
  HUB_PAGE_SIZE, TAB_PAGE_SIZE, ALL_COUNTRIES,
} from './hubData'

describe('hubCounts', () => {
  it('counts arrays (detail payloads)', () => {
    expect(hubCounts({ people: [1, 2], events: [], experiences: [1], businesses: [1, 2, 3] }))
      .toEqual({ people: 2, events: 0, experiences: 1, businesses: 3 })
  })

  it('reads numbers (list rows) and clamps garbage to 0', () => {
    expect(hubCounts({ people: 12, events: 5, experiences: undefined, businesses: 'x' }))
      .toEqual({ people: 12, events: 5, experiences: 0, businesses: 0 })
  })
})

describe('hubRows / countryChips', () => {
  const rows = [
    { name: 'Kigali', country: 'Rwanda', people: 3, events: 1, experiences: 2, businesses: 4, rewardPoints: 12000 },
    { name: 'Nairobi', country: 'Kenya', people: 1, events: 0, experiences: 0, businesses: 0, rewardPoints: 8000 },
  ]

  it('normalises list rows', () => {
    const kigali = hubRows(rows).find((h) => h.name === 'Kigali')
    expect(kigali).toMatchObject({
      name: 'Kigali', country: 'Rwanda', rewardPoints: 12000,
      badge: 'Capital Hub',
      counts: { people: 3, events: 1, experiences: 2, businesses: 4 },
    })
    expect(typeof kigali.tagline).toBe('string')
  })

  it('groups hubs by country with counts', () => {
    const chips = countryChips(hubRows(rows))
    expect(chips).toEqual(expect.arrayContaining([
      { label: 'Kenya', count: expect.any(Number) },
      { label: 'Rwanda', count: expect.any(Number) },
    ]))
    expect(chips.find((c) => c.label === 'Rwanda')?.count).toBeGreaterThanOrEqual(1)
  })
})

describe('filterHubs', () => {
  const hubs = hubRows([
    { name: 'Kigali', country: 'Rwanda', people: 1 },
    { name: 'Nairobi', country: 'Kenya', people: 1 },
    { name: 'Huye', country: 'Rwanda', people: 1 },
  ])

  it('filters by country', () => {
    expect(filterHubs(hubs, { country: 'Rwanda' }).map((h) => h.name)).toEqual(['Kigali', 'Huye'])
  })

  it('filters by text, case-insensitively', () => {
    expect(filterHubs(hubs, { query: 'na', country: ALL_COUNTRIES }).map((h) => h.name)).toEqual(['Nairobi'])
  })
})

describe('sortHubItems / visibleSlice', () => {
  it('sorts by date and by name', () => {
    const items = [
      { id: 'b', title: 'Beta', startsAt: '2026-02-02T00:00:00Z' },
      { id: 'a', title: 'Alpha', startsAt: '2026-01-01T00:00:00Z' },
    ]
    expect(sortHubItems(items, 'date').map((x) => x.id)).toEqual(['a', 'b'])
    expect(sortHubItems(items, 'name').map((x) => x.id)).toEqual(['a', 'b'])
  })

  it('slices to the page size', () => {
    const items = Array.from({ length: 10 }, (_, i) => ({ id: i }))
    expect(visibleSlice(items, TAB_PAGE_SIZE)).toHaveLength(6)
    expect(visibleSlice(items)).toHaveLength(TAB_PAGE_SIZE)
  })
})
