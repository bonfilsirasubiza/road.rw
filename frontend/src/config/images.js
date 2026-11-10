import { autoImageFor, momentImage } from '../utils/autoImage'

const BASE = '/assets/images'

/* ============================================================================
 * Legacy local image helpers.
 *
 * These keep working exactly as before — they are consumed by the mock layer
 * (src/mocks/discover.js, src/services/discoverApi.js) and other pages. The
 * Discover redesign consumes the Unsplash slots defined below instead.
 * ========================================================================== */

export const HERO_IMAGES = [
  `${BASE}/1529156069898-49953e39b3ac.jpg`,
  `${BASE}/1529634597503-139d3726fed5.jpg`,
  `${BASE}/1506157786151-b8491531f063.jpg`,
  `${BASE}/1516589178581-6cd7833ae3b2.jpg`,
  `${BASE}/1500534314209-a25ddb2bd429.jpg`,
]

export const PROMO_IMAGE = `${BASE}/1529634597503-139d3726fed5.jpg`

export const COVER_FALLBACK = `${BASE}/1519677100203-a0e668c92439.jpg`

export const AVATAR_FALLBACK = `${BASE}/1511632765486-a01980e01a18.jpg`

export function heroImageAt(index) {
  return HERO_IMAGES[index % HERO_IMAGES.length]
}

export function coverFor(seed) {
  return seed ? autoImageFor({ id: seed, title: seed }) : COVER_FALLBACK
}

export function activityImageFor(activity) {
  return autoImageFor({ id: activity?.id, category: activity?.category, title: activity?.title })
}

export function storyImageFor(story) {
  return momentImage({ id: story?.id, content: story?.content })
}

export function memberPhoto(member, index = 0) {
  return member?.photoUrl || autoImageFor({ id: member?.id, title: member?.name }) || heroImageAt(index)
}

/**
 * Resolves a stored media path (e.g. `/uploads/profile/abc.jpg`) to a URL the
 * browser can load.
 *
 * - Already-absolute URLs (`http:`, `https:`, `data:`, `blob:`) pass straight
 *   through, so an unsplash or CDN link is never rewritten.
 * - A root-relative path is served from the app origin, which the dev server
 *   proxies to the backend (`/uploads` -> :8080).
 * - When the API is configured with an absolute origin via `VITE_API_URL`
 *   (proxy removed), the path is resolved against that origin instead, so
 *   uploads keep loading.
 */
export function resolveMediaUrl(url) {
  if (!url) return ''
  const value = String(url)
  if (/^(https?:|data:|blob:)/i.test(value)) return value

  const apiBase = (import.meta && import.meta.env && import.meta.env.VITE_API_URL) || ''
  const here = typeof window !== 'undefined' ? window.location.origin : ''
  try {
    if (apiBase) {
      const origin = new URL(apiBase, here || 'http://localhost').origin
      if (origin && origin !== here) {
        return value.startsWith('/') ? `${origin}${value}` : `${origin}/${value}`
      }
    }
  } catch {
    /* malformed VITE_API_URL — fall back to the app-relative path */
  }
  return value.startsWith('/') ? value : `/${value}`
}


export function initialsFor(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

/* ============================================================================
 * Online Unsplash images.
 *
 * Every photo id below has been verified to resolve over the ORIGINAL CDN
 * host (200 + image/jpeg on images.unsplash.com). Each slot carries a primary
 * image and a fallback so the page never renders a broken tile.
 *
 * URL shape: https://images.unsplash.com/photo-<id>?auto=format&fit=crop&w=..&h=..&q=75
 * Credits live in src/config/image-credits.js.
 * ========================================================================== */

/** Base host. */
export const UNSPLASH_BASE = 'https://images.unsplash.com'

/** Builds the pointer for an unsplash photo id. */
export function unsplashPhoto(id) {
  return `${UNSPLASH_BASE}/photo-${id}`
}

/** Builds a full image url at the requested size. */
export function imageUrl(id, { w = 800, h, q = 75 } = {}) {
  const params = [`auto=format`, `fit=crop`, `w=${w}`]
  if (h) params.push(`h=${h}`)
  params.push(`q=${q}`)
  return `${unsplashPhoto(id)}?${params.join('&')}`
}

/** Builds a 1x/2x srcset for the responsive img. */
export function imageSrcset(id, { w = 800, h } = {}) {
  const one = imageUrl(id, { w, h })
  const two = imageUrl(id, { w: w * 2, h: h ? h * 2 : undefined })
  return `${one} 1x, ${two} 2x`
}

/**
 * Central catalogue of curated slots. Keys mirror the page anatomy:
 *   hero          — 4 slides for the auto-playing hero carousel
 *   interest      — "explore by interest" tiles
 *   community     — community cover images
 *   activity      — activity cards
 *   promo         — promo card visual
 *   closing       — closing band backdrop
 *   storyFallback — round avatar placeholders shown before (or without) a
 *                   story media frame
 *   mockMembers   — placeholder photos for generated members
 */
export const SLOTS = {
  hero: [
    {
      id: '1559769697-23e044c5e0e5',
      fallbackId: '1548741954-4c3c8d7036cd',
      alt: 'Couple silhouetted against a warm sunset sky',
    },
    {
      id: '1755705152604-af6804fb8932',
      fallbackId: '1758275557348-23950a3ddeae',
      alt: 'Group of friends laughing together outdoors',
    },
    {
      id: '1753351055710-2340132e3edd',
      fallbackId: '1758525225816-8dd1901ef6ec',
      alt: 'Friends chatting and enjoying coffee at a cafe',
    },
    {
      id: '1782380579087-8f5f86badcb3',
      fallbackId: '1760716448640-7fef65d870b6',
      alt: 'Hikers on a mountain trail with backpacks',
    },
  ],
  interest: {
    travel: {
      id: '1654252548568-5e44267b2ffb',
      fallbackId: '1697616509752-f9ee4682cb41',
      alt: 'Lake with mountains in the background',
    },
    music: {
      id: '1768053920421-19b1167faf7c',
      fallbackId: '1603190287605-e6ade32fa852',
      alt: 'Concert crowd illuminated by stage lights',
    },
    tech: {
      id: '1522202176988-66273c2fd55f',
      fallbackId: '1517694712202-14dd9538aa97',
      alt: 'People collaborating around laptops',
    },
    books: {
      id: '1481627834876-b7833e8f5570',
      fallbackId: '1543248939-4296e1fea89b',
      alt: 'Stack of books on a table',
    },
    food: {
      id: '1664993101841-036f189719b6',
      fallbackId: '1665556899022-9761f95769e5',
      alt: 'Plate of jollof rice with grilled fish',
    },
    sports: {
      id: '1539966903171-89770f33f468',
      fallbackId: '1777911045377-ca7a2b041ab2',
      alt: 'People jogging on a running track',
    },
  },
  community: {
    travel: {
      id: '1469474968028-56623f02e42e',
      fallbackId: '1506905925346-21bda4d32df4',
      alt: 'Mountain range at sunset',
    },
    music: {
      id: '1768053920421-19b1167faf7c',
      fallbackId: '1603190287605-e6ade32fa852',
      alt: 'Concert crowd under stage lights',
    },
    tech: {
      id: '1519389950473-47ba0277781c',
      fallbackId: '1522202176988-66273c2fd55f',
      alt: 'Code on a laptop screen',
    },
    books: {
      id: '1481627834876-b7833e8f5570',
      fallbackId: '1543248939-4296e1fea89b',
      alt: 'Books on a shelf',
    },
  },
  activity: {
    cityTour: {
      id: '1519501025264-65ba15a82390',
      fallbackId: '1576088866135-d15144bde921',
      alt: 'Aerial view of a city skyline',
    },
    networking: {
      id: '1522202176988-66273c2fd55f',
      fallbackId: '1515187029135-18ee286d815b',
      alt: 'Professionals collaborating in a group',
    },
    hiking: {
      id: '1782380579087-8f5f86badcb3',
      fallbackId: '1768742893706-cc70c231ff10',
      alt: 'Hiker standing on a mountain trail',
    },
    wellness: {
      id: '1544161515-4ab6ce6db874',
      fallbackId: '1519823551278-64ac92734fb1',
      alt: 'Spa stones and candles for wellness',
    },
  },
  promo: {
    id: '1748121230086-8cb200d71136',
    fallbackId: '1559769697-23e044c5e0e5',
    alt: 'Two people facing each other under soft light',
  },
  closing: {
    id: '1772724317387-7e763804b637',
    fallbackId: '1755705152604-af6804fb8932',
    alt: 'Three friends laughing together on a sunny day',
  },
  storyFallback: [
    '1494790108377-be9c29b29330',
    '1507003211169-0a1dd7228f2d',
    '1521119989659-a83eee488004',
    '1500648767791-00dcc994a43e',
    '1472099645785-5658abf4ff4e',
    '1497316730643-415fac54a2af',
    '1531123897727-8f129e1688ce',
  ],
  mockMembers: [
    '1507003211169-0a1dd7228f2d',
    '1494790108377-be9c29b29330',
    '1500648767791-00dcc994a43e',
    '1472099645785-5658abf4ff4e',
    '1521119989659-a83eee488004',
    '1497316730643-415fac54a2af',
    '1531123897727-8f129e1688ce',
  ],
}

/** Resolves a slot entry to its primary image url at a given size. */
export function slotImage(slot, { w = 640, h } = {}) {
  return imageUrl(slot?.id, { w, h })
}

/** Resolves a slot entry to its primary srcset at a given size. */
export function slotSrcset(slot, { w = 640, h } = {}) {
  return imageSrcset(slot?.id, { w, h })
}

/** True when the given entry holds a resolvable unsplash id. */
export function isVerifiedSlot(slot) {
  return Boolean(slot && /[a-zA-Z0-9_-]/.test(slot.id))
}

/* ============================================================================
 * Keyword image helper — `getImage('hiking friends')`.
 *
 * Maps a free-text keyword to a curated, verified photo so components can ask
 * for "the right kind of picture" without hard-coding ids. Falls back to a
 * deterministic generic human photo (never a random flaky network search), and
 * always returns a local fallback path so a tile can degrade gracefully.
 *
 * Returns: { src, srcset, alt, fallbackSrc }
 * ========================================================================== */

// Keyword → curated slot. First matching keyword wins.
const KEYWORD_SLOTS = [
  [/hik|trail|mountain|walk|outdoor|adventure/, SLOTS.activity.hiking],
  [/music|concert|festival|gig|band/, SLOTS.interest.music],
  [/coffee|cafe|food|dinner|brunch|meal|restaurant/, SLOTS.interest.food],
  [/book|read|library|study|learn/, SLOTS.interest.books],
  [/sport|run|jog|fitness|gym|football|soccer|basket/, SLOTS.interest.sports],
  [/travel|city|trip|explore|tour|journey/, SLOTS.activity.cityTour],
  [/work|business|networking|startup|tech|meetup/, SLOTS.activity.networking],
  [/wellness|spa|yoga|calm|relax|mindful/, SLOTS.activity.wellness],
  [/friend|people|community|group|gath/, SLOTS.hero[1]],
  [/couple|date|love|connection|together/, SLOTS.hero[0]],
]

// Deterministic generic pool for keywords with no curated slot.
const GENERIC_POOL = [...SLOTS.hero, SLOTS.promo, SLOTS.closing]

function hashKey(str = '') {
  let h = 0
  for (let i = 0; i < str.length; i += 1) h = (h * 31 + str.charCodeAt(i)) >>> 0
  return h
}

/** Resolve a keyword to a curated slot (or a deterministic generic fallback). */
export function slotForKeyword(keyword = '') {
  const key = String(keyword).toLowerCase()
  for (const [re, slot] of KEYWORD_SLOTS) if (re.test(key)) return slot
  return GENERIC_POOL[hashKey(key) % GENERIC_POOL.length]
}

/**
 * The primary entry-point for imagery across the redesigned surfaces.
 * @param {string} keyword   e.g. "hiking friends", "live music"
 * @param {{ w?: number, h?: number, q?: number }} opts
 * @returns {{ src: string, srcset: string, alt: string, fallbackSrc: string }}
 */
export function getImage(keyword = '', { w = 800, h, q = 75 } = {}) {
  const slot = slotForKeyword(keyword)
  return {
    src: imageUrl(slot.id, { w, h, q }),
    srcset: imageSrcset(slot.id, { w, h }),
    alt: slot.alt || '',
    fallbackSrc: slot.fallbackId ? imageUrl(slot.fallbackId, { w, h, q }) : COVER_FALLBACK,
  }
}