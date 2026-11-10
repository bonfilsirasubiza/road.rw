export function formatDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export function formatDateTime(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export function timeAgo(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const mins = Math.floor(seconds / 60)
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months}mo ago`
  return `${Math.floor(months / 12)}y ago`
}

export function titleCase(value) {
  if (!value) return '—'
  return String(value).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

/**
 * Display labels for experience / listing / report category enums.
 *
 * Enum values are stored with underscores (COUPLE_EXPERIENCE) but must never
 * reach the UI raw — every render path goes through this formatter.
 */
const CATEGORY_DISPLAY = {
  WELLNESS: 'Wellness',
  MASSAGE: 'Massage',
  COUPLE_EXPERIENCE: 'Couple Experience',
  EVENTS: 'Events',
  SOCIAL_ACTIVITIES: 'Social Activities',
  TRAVEL_EXPERIENCES: 'Travel Experiences',
  CULTURAL_EXPERIENCES: 'Cultural Experiences',
  RESTAURANT: 'Restaurant',
  HOTEL: 'Hotel',
  ADVENTURE: 'Adventure',
  CONCERT: 'Concert',
  SPA: 'Wellness & Spa',
  TOUR: 'Tour',
  TRANSPORT: 'Transport',
  OCCASION: 'Occasion',
  TRAVEL: 'Travel',
  FOOD: 'Food & Drink',
  CULTURE: 'Culture',
  SCAM: 'Scam',
  HARASSMENT: 'Harassment',
  FAKE_PROFILE: 'Fake Profile',
  INAPPROPRIATE_CONTENT: 'Inappropriate Content',
  SPAM: 'Spam',
  SAFETY_CONCERN: 'Safety Concern',
}

/** Human-readable label for a category enum — never exposes underscores. */
export function categoryLabel(value) {
  if (!value) return '—'
  const key = String(value).toUpperCase()
  return CATEGORY_DISPLAY[key] || titleCase(key)
}
