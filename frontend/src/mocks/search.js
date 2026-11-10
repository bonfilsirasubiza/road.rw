// frontend/src/mocks/search.js
//
// Mock dataset powering the landing SearchBox. Grouped by type so the dropdown
// can render sections. Swap for a real endpoint later — the shape is what the
// component depends on, not the source.

export const SEARCH_GROUPS = [
  { key: 'people', label: 'People', icon: 'user' },
  { key: 'activities', label: 'Activities', icon: 'sparkles' },
  { key: 'events', label: 'Events', icon: 'calendar' },
  { key: 'communities', label: 'Communities', icon: 'users' },
  { key: 'marketplace', label: 'Marketplace items', icon: 'shopping-bag' },
  { key: 'moments', label: 'Moments', icon: 'camera' },
  { key: 'places', label: 'Places', icon: 'map-pin' },
  { key: 'pages', label: 'Pages', icon: 'file' },
]

/** Fixed filter chips shared by the global search dropdown and /search. */
export const SEARCH_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'people', label: 'People' },
  { key: 'activities', label: 'Activities' },
  { key: 'events', label: 'Events' },
  { key: 'communities', label: 'Communities' },
  { key: 'marketplace', label: 'Market' },
]

export const TRENDING = [
  'hiking groups near me',
  'live music this weekend',
  'coffee meetups',
  'new in the city',
  'book club',
  'volunteering',
]

export const SEARCH_INDEX = [
  { type: 'people', id: 'p1', title: 'Amara Okafor', subtitle: 'Photographer · Kigali', keywords: 'photography travel hiking', to: '/member/p1' },
  { type: 'people', id: 'p2', title: 'Leo Mensah', subtitle: 'Software engineer · Accra', keywords: 'tech music coffee', to: '/member/p2' },
  { type: 'people', id: 'p3', title: 'Sofia Almeida', subtitle: 'Chef · Lisbon', keywords: 'food cooking travel', to: '/member/p3' },
  { type: 'people', id: 'p4', title: 'Daniel Kim', subtitle: 'Runner · Seoul', keywords: 'sport running outdoors', to: '/member/p4' },
  { type: 'people', id: 'p5', title: 'Nadia Hassan', subtitle: 'Yoga teacher · Cairo', keywords: 'wellness yoga calm', to: '/member/p5' },

  { type: 'activities', id: 'a1', title: 'Sunrise hike', subtitle: 'Outdoors · this Saturday', keywords: 'hiking mountain trail outdoor', to: '/experiences/browse' },
  { type: 'activities', id: 'a2', title: 'City food tour', subtitle: 'Food · 3 hours', keywords: 'food tour city eat', to: '/experiences/browse' },
  { type: 'activities', id: 'a3', title: 'Beginner’s book club', subtitle: 'Books · fortnightly', keywords: 'books reading club', to: '/experiences/browse' },
  { type: 'activities', id: 'a4', title: 'Open‑mic night', subtitle: 'Music · Friday', keywords: 'music live gig sing', to: '/experiences/browse' },
  { type: 'activities', id: 'a5', title: '5k run club', subtitle: 'Sports · weekly', keywords: 'run sport fitness jog', to: '/experiences/browse' },
  { type: 'activities', id: 'a6', title: 'Wellness & breathwork morning', subtitle: 'Wellness · 90 min', keywords: 'wellness breathwork calm yoga', to: '/experiences/browse' },
  { type: 'activities', id: 'a7', title: 'Wellness retreat weekend', subtitle: 'Wellness · 2 days', keywords: 'wellness retreat relax spa', to: '/experiences/browse' },
  { type: 'activities', id: 'a8', title: 'Adventure lake kayak', subtitle: 'Adventure · half day', keywords: 'adventure kayak lake outdoor', to: '/experiences/browse' },
  { type: 'activities', id: 'a9', title: 'Culture old-town story walk', subtitle: 'Culture · 2 hours', keywords: 'culture history walk guided', to: '/experiences/browse' },
  { type: 'activities', id: 'a10', title: 'Afro-fusion cooking class', subtitle: 'Food · 3 hours', keywords: 'food cooking chef class', to: '/experiences/browse' },
  { type: 'activities', id: 'a11', title: 'Travel mountain escape', subtitle: 'Travel · weekend', keywords: 'travel mountain hike trip', to: '/experiences/browse' },

  { type: 'events', id: 'e1', title: 'Community potluck', subtitle: 'Sat 18:00 · Central Park', keywords: 'community food gathering', to: '/rewards/events' },
  { type: 'events', id: 'e2', title: 'Startup meetup', subtitle: 'Thu 19:00 · Hub One', keywords: 'tech startup networking', to: '/rewards/events' },
  { type: 'events', id: 'e3', title: 'Live jazz evening', subtitle: 'Sun 20:00 · Blue Room', keywords: 'music jazz live', to: '/rewards/events' },

  { type: 'communities', id: 'c1', title: 'Trail Wanderers', subtitle: '12.4k members', keywords: 'hiking outdoor travel', to: '/hubs' },
  { type: 'communities', id: 'c2', title: 'Kitchen Stories', subtitle: '8.1k members', keywords: 'food cooking recipes', to: '/hubs' },
  { type: 'communities', id: 'c3', title: 'Makers & Coders', subtitle: '6.7k members', keywords: 'tech code build', to: '/hubs' },

  { type: 'marketplace', id: 'mk1', title: 'Vintage film camera', subtitle: 'Marketplace · $120', keywords: 'camera photography gear', to: '/marketplace' },
  { type: 'marketplace', id: 'mk2', title: 'Handmade hiking backpack', subtitle: 'Marketplace · $85', keywords: 'backpack hiking travel gear', to: '/marketplace' },
  { type: 'marketplace', id: 'mk3', title: 'Acoustic guitar', subtitle: 'Marketplace · $210', keywords: 'guitar music instrument', to: '/marketplace' },

  { type: 'places', id: 'pl1', title: 'The Corner Roast', subtitle: 'Café · open now', keywords: 'coffee cafe work', to: '/discover' },
  { type: 'places', id: 'pl2', title: 'Riverside Park', subtitle: 'Park · outdoors', keywords: 'park walk run outdoors', to: '/discover' },
  { type: 'places', id: 'pl3', title: 'Neighbourhood Library', subtitle: 'Quiet · free', keywords: 'books read study quiet', to: '/discover' },

  { type: 'moments', id: 'm1', title: 'Golden hour on the ridge', subtitle: 'Shared by Amara', keywords: 'hiking sunset view', to: '/moments' },
  { type: 'moments', id: 'm2', title: 'First rehearsal', subtitle: 'Shared by the band', keywords: 'music band practice', to: '/moments' },

  { type: 'pages', id: 'pg1', title: 'Rewards & Wallet', subtitle: 'Page · earn on every kind act', keywords: 'rewards points wallet earn', to: '/rewards' },
  { type: 'pages', id: 'pg2', title: 'Membership', subtitle: 'Page · plans & perks', keywords: 'membership subscription plan', to: '/subscription' },
  { type: 'pages', id: 'pg3', title: 'Matches', subtitle: 'Page · people you may click with', keywords: 'matches compatibility connect people', to: '/matches' },
]

/** Naive substring search across title/subtitle/keywords. */
export function searchMock(query, limit = 16) {
  const q = String(query || '').trim().toLowerCase()
  if (!q) return []
  const scored = []
  for (const item of SEARCH_INDEX) {
    const hay = `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase()
    const at = hay.indexOf(q)
    if (at === -1) continue
    // Prefer title matches, then earlier positions.
    const titleAt = item.title.toLowerCase().indexOf(q)
    scored.push({ item, rank: titleAt === -1 ? 1 : 0, at: titleAt === -1 ? at : titleAt })
  }
  scored.sort((a, b) => a.rank - b.rank || a.at - b.at || a.item.title.localeCompare(b.item.title))
  return scored.slice(0, limit).map((s) => s.item)
}

/** Group flat results by type, preserving the canonical group order. */
export function groupResults(items) {
  return SEARCH_GROUPS.map((g) => ({
    ...g,
    items: items.filter((i) => i.type === g.key),
  })).filter((g) => g.items.length)
}
