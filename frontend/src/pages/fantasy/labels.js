import { formatMoney } from '../../utils/money'

export const PARTICIPATION_LABELS = {
  SOLO: 'Solo',
  ONE_TO_ONE: 'One to one',
  COUPLE: 'Couple',
  SMALL_GROUP: 'Small group',
}

export const VISIBILITY_LABELS = {
  PRIVATE: 'Only me',
  CONNECTIONS: 'Connections only',
  PUBLIC: 'Public',
}

export const VISIBILITY_HELP = {
  PRIVATE: 'Only you can see this idea.',
  CONNECTIONS: 'Only people you are connected with can see this idea.',
  PUBLIC: 'Any verified adult member can see this idea.',
}

export const STATUS_LABELS = {
  DRAFT: 'Draft',
  PENDING_REVIEW: 'Pending review',
  PUBLISHED: 'Published',
  REJECTED: 'Rejected',
  ARCHIVED: 'Archived',
  REMOVED: 'Removed',
}

export const STATUS_TONES = {
  DRAFT: 'neutral',
  PENDING_REVIEW: 'warning',
  PUBLISHED: 'success',
  REJECTED: 'danger',
  ARCHIVED: 'neutral',
  REMOVED: 'danger',
}

export const INTEREST_POLICY_LABELS = {
  ANY_VERIFIED_ADULT: 'Any verified adult can express interest',
  CONNECTIONS_ONLY: 'Only your connections can express interest',
}

/**
 * An optional FRW planning estimate — never a price. Returns null when no
 * budget was set so the UI can simply omit the line.
 */
export function budgetBand(min, max) {
  const hasMin = Number.isFinite(min) && min != null
  const hasMax = Number.isFinite(max) && max != null
  if (!hasMin && !hasMax) return null
  if (hasMin && hasMax) {
    return min === max ? formatMoney(min) : `${formatMoney(min)} – ${formatMoney(max)}`
  }
  if (hasMin) return `From ${formatMoney(min)}`
  return `Up to ${formatMoney(max)}`
}

/** Safe to display: images always carry alt text and fall back inside SmartImage. */
export function coverAlt(exp) {
  return exp.coverImageAlt || exp.title || 'Experience idea'
}
