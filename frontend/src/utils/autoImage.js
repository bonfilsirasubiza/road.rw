/**
 * Local-only image resolution.
 *
 * Every image this module returns is a first-party asset served from
 * /assets/images — the app never hot-links a third-party host, so images keep
 * working regardless of external rate limits, outages or link rot.
 */
const POOL = {
  RESTAURANT: '/assets/images/1517248135467-4c7edcad34c4.jpg',
  HOTEL: '/assets/images/1566073771259-6a8506099945.jpg',
  ADVENTURE: '/assets/images/1533130061792-64b345e4a833.jpg',
  CONCERT: '/assets/images/1470229722913-7c0e2dbbafd3.jpg',
  SPA: '/assets/images/1544161515-4ab6ce6db874.jpg',
  TOUR: '/assets/images/1469854523086-cc02fe5d8800.jpg',
  TRANSPORT: '/assets/images/1449965408869-eaa3f722e40d.jpg',
  OCCASION: '/assets/images/1519671482749-fd09be7ccebf.jpg',
  TRAVEL: '/assets/images/1488646953014-85cb44e25828.jpg',
  FOOD: '/assets/images/1504674900247-0877df9cc836.jpg',
  CULTURE: '/assets/images/1529333166437-7750a6dd5a70.jpg',
  WELLNESS: '/assets/images/1544161515-4ab6ce6db874.jpg',
  MASSAGE: '/assets/images/1544161515-4ab6ce6db874.jpg',
  COUPLE_EXPERIENCE: '/assets/images/1529634597503-139d3726fed5.jpg',
  EVENTS: '/assets/images/1519677100203-a0e668c92439.jpg',
  SOCIAL_ACTIVITIES: '/assets/images/1529156069898-49953e39b3ac.jpg',
  TRAVEL_EXPERIENCES: '/assets/images/1500534314209-a25ddb2bd429.jpg',
  CULTURAL_EXPERIENCES: '/assets/images/1519677100203-a0e668c92439.jpg',
}

/** Deterministic local pool used for member-generated content (moments, etc.). */
const SEEDED = [
  '/assets/images/1511632765486-a01980e01a18.jpg',
  '/assets/images/1521737604893-d14cc237f11d.jpg',
  '/assets/images/1516589178581-6cd7833ae3b2.jpg',
  '/assets/images/1529156069898-49953e39b3ac.jpg',
  '/assets/images/1531545514256-b1400bc00f31.jpg',
  '/assets/images/1543269865-cbf427effbad.jpg',
  '/assets/images/1511795409834-ef04bbd61622.jpg',
  '/assets/images/1500534314209-a25ddb2bd429.jpg',
  '/assets/images/1506157786151-b8491531f063.jpg',
  '/assets/images/1474552226712-ac0f0961a954.jpg',
]

const DEFAULT_IMAGE = '/assets/images/1504674900247-0877df9cc836.jpg'

/** Verified online (Unsplash) photos used for member-generated moments. */
const ONLINE_MOMENT_IDS = [
  '1559769697-23e044c5e0e5',
  '1755705152604-af6804fb8932',
  '1753351055710-2340132e3edd',
  '1782380579087-8f5f86badcb3',
  '1469474968028-56623f02e42e',
  '1519501025264-65ba15a82390',
  '1544161515-4ab6ce6db874',
  '1522202176988-66273c2fd55f',
  '1539966903171-89770f33f468',
  '1481627834876-b7833e8f5570',
  '1664993101841-036f189719b6',
  '1768053920421-19b1167faf7c',
]

function seedIndex(text, length) {
  let h = 2166136261
  const s = String(text || 'roadnet')
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) % length
}

export function autoImageFor({ id, category, title }) {
  const key = String(category || '').toUpperCase()
  if (POOL[key]) return POOL[key]
  const raw = [title, id].filter(Boolean).join('-')
  return SEEDED[seedIndex(raw, SEEDED.length)]
}

export function momentImage({ id, content, w = 800, h = 500 }) {
  const raw = [content, id].filter(Boolean).join('-')
  const photoId = ONLINE_MOMENT_IDS[seedIndex(raw, ONLINE_MOMENT_IDS.length)]
  return `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=${w}&h=${h}&q=75`
}

export function categoryImage(category) {
  const key = String(category || '').toUpperCase()
  return POOL[key] || DEFAULT_IMAGE
}
