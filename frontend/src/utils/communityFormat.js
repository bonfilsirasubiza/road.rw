/**
 * Formatting helpers for the Discover lower sections. Locale-aware through
 * Intl, with plain fallbacks so a locked-down runtime never throws.
 */

/** 12,400 -> "12.4K". Compact member counts. */
export function compactNumber(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '0'
  try {
    return new Intl.NumberFormat(undefined, {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(n)
  } catch {
    return String(Math.round(n))
  }
}

/** Month + day for a 48px activity date badge. */
export function dateBadge(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return { month: '', day: '' }
  try {
    return {
      month: new Intl.DateTimeFormat(undefined, { month: 'short' }).format(date),
      day: new Intl.DateTimeFormat(undefined, { day: 'numeric' }).format(date),
    }
  } catch {
    return { month: '', day: '' }
  }
}

const RANGE_OPTS = {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
}

/** "Nov 12, 5:00 PM – 7:00 PM" for an activity's start/end. */
export function formatActivityRange(start, end) {
  const s = new Date(start)
  if (Number.isNaN(s.getTime())) return ''
  try {
    const fmt = new Intl.DateTimeFormat(undefined, RANGE_OPTS)
    const e = end ? new Date(end) : null
    if (e && !Number.isNaN(e.getTime())) {
      if (typeof fmt.formatRange === 'function') return fmt.formatRange(s, e)
      return `${fmt.format(s)} – ${fmt.format(e)}`
    }
    return fmt.format(s)
  } catch {
    return s.toLocaleString()
  }
}

const INTEREST_FIELDS = ['category', 'title', 'locationName', 'city', 'country']

/**
 * Interests are free text on both members and listings, so an interest tile
 * matches case-insensitively against whatever text the record carries
 * (interests/traits arrays plus the common text fields). A blank interest
 * matches everything.
 */
export function matchesInterest(item, interest) {
  if (!interest) return true
  const needle = String(interest).toLowerCase()
  const values = [
    ...(Array.isArray(item?.interests) ? item.interests : []),
    ...(Array.isArray(item?.traits) ? item.traits : []),
    ...INTEREST_FIELDS.map((field) => item?.[field]),
  ]
  return values.filter(Boolean).join(' ').toLowerCase().includes(needle)
}
