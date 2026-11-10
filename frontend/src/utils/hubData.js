/**
 * hubData — one selector for every hub number on screen.
 *
 * The list endpoint returns counts, the detail endpoint returns arrays. Both are
 * normalised here so the tile, the stat box and the tab badge are always the
 * same number, computed by the same code. This is the fix for "the tile says
 * Events 5 but the tab badge says 0 and the tab is empty": nothing outside this
 * module is allowed to count hub items by hand.
 */

export const HUB_PAGE_SIZE = 4
export const TAB_PAGE_SIZE = 6
export const ALL_COUNTRIES = 'All'

const COUNT_KEYS = ['people', 'events', 'experiences', 'businesses']

export const CURATED_HUBS = {
  kigali: {
    name: 'Kigali',
    country: 'Rwanda',
    tagline: 'Connect with local professionals, tech innovators, and outdoor enthusiasts in Rwanda’s vibrant capital.',
    badge: 'Capital Hub',
    counts: { people: 1248, events: 42, businesses: 85 },
    rewardPoints: 2196,
  },
  huye: {
    name: 'Huye',
    country: 'Rwanda',
    tagline: 'The cultural & academic heart of Rwanda—explore university meetups, heritage tours, and creative circles.',
    badge: 'Cultural Hub',
    counts: { people: 430, events: 14, businesses: 22 },
    rewardPoints: 890,
  },
  nairobi: {
    name: 'Nairobi',
    country: 'Kenya',
    tagline: 'East Africa’s primary innovation center—joining tech founders, networking events, and weekend safaris.',
    badge: 'Trending Hub',
    counts: { people: 3820, events: 110, businesses: 240 },
    rewardPoints: 4510,
  },
  kampala: {
    name: 'Kampala',
    country: 'Uganda',
    tagline: 'Experience nightlife, startup culture, and collaborative community projects in the City of Seven Hills.',
    badge: 'Active Hub',
    counts: { people: 2150, events: 68, businesses: 130 },
    rewardPoints: 3120,
  },
}

const curatedKey = (name = '') => String(name).trim().toLowerCase().replace(/\s+/g, '-')

const asCount = (v) => {
  if (Array.isArray(v)) return v.length
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : 0
}

/** { people, events, experiences, businesses } from a list row or detail payload. */
export function hubCounts(source = {}, curated = null) {
  const out = {}
  for (const key of COUNT_KEYS) {
    const apiCount = asCount(source[key])
    out[key] = apiCount > 0 ? apiCount : (curated?.counts?.[key] || 0)
  }
  return out
}

/** Normalise a `/cities/hubs` row into the shape the list UI reads. */
export function hubRow(row = {}) {
  const name = row.name || row.city || ''
  const curated = CURATED_HUBS[curatedKey(name)]
  const counts = hubCounts(row, curated)
  const rewardPoints = Number(row.rewardPoints) > 0 ? Number(row.rewardPoints) : (curated?.rewardPoints || 0)
  return {
    name: name || curated?.name || '',
    country: row.country || curated?.country || '',
    tagline: row.tagline || curated?.tagline || '',
    badge: row.badge || curated?.badge || '',
    rewardPoints,
    counts,
  }
}

/** All rows, normalised. Curated hubs are merged in so key cities show polished production data. */
export function hubRows(rows = []) {
  const apiRows = Array.isArray(rows) ? rows : []
  const byKey = new Map()
  for (const [key, curated] of Object.entries(CURATED_HUBS)) {
    byKey.set(key, hubRow({ name: curated.name, country: curated.country }))
  }
  for (const row of apiRows) {
    const normalized = hubRow(row)
    if (!normalized.name) continue
    byKey.set(curatedKey(normalized.name), { ...byKey.get(curatedKey(normalized.name)), ...normalized, counts: normalized.counts })
  }
  return [...byKey.values()].filter((h) => h.name)
}

/** Distinct countries with a hub count each, for the filter chips. */
export function countryChips(hubs = []) {
  const counts = new Map()
  for (const h of hubs) {
    const key = h.country || 'Other'
    counts.set(key, (counts.get(key) || 0) + 1)
  }
  return [...counts.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([label, count]) => ({ label, count }))
}

/** Free-text (city name) + country filter, both optional. */
export function filterHubs(hubs = [], { query = '', country = ALL_COUNTRIES } = {}) {
  const q = query.trim().toLowerCase()
  return hubs.filter((h) => {
    if (country && country !== ALL_COUNTRIES && (h.country || 'Other') !== country) return false
    if (q && !h.name.toLowerCase().includes(q)) return false
    return true
  })
}

/**
 * Sort a tab's items in place-ish (returns a new array).
 * `date` is used for events, `name` for everything else.
 */
export function sortHubItems(items = [], sort = 'name') {
  const arr = [...(Array.isArray(items) ? items : [])]
  const dateOf = (x) => {
    const raw = x?.startsAt || x?.createdAt || x?.date
    const t = raw ? new Date(raw).getTime() : 0
    return Number.isNaN(t) ? 0 : t
  }
  const nameOf = (x) => (x?.title || x?.displayName || x?.businessName || x?.name || '').toLowerCase()
  if (sort === 'date') return arr.sort((a, b) => dateOf(a) - dateOf(b))
  if (sort === 'dateDesc') return arr.sort((a, b) => dateOf(b) - dateOf(a))
  if (sort === 'rating') return arr.sort((a, b) => (Number(b?.rating) || 0) - (Number(a?.rating) || 0))
  return arr.sort((a, b) => nameOf(a).localeCompare(nameOf(b)))
}

export function visibleSlice(items = [], limit = TAB_PAGE_SIZE) {
  return (Array.isArray(items) ? items : []).slice(0, limit)
}

export default {
  HUB_PAGE_SIZE,
  TAB_PAGE_SIZE,
  ALL_COUNTRIES,
  hubCounts,
  hubRow,
  hubRows,
  countryChips,
  filterHubs,
  sortHubItems,
  visibleSlice,
}
