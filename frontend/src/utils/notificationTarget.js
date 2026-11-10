/**
 * Resolves a notification to the screen it belongs to.
 *
 * The backend stores an `actionUrl` on every notification (see
 * `NotificationService#defaultActionUrl` and `NotificationAction`). This module
 * normalises that value for the SPA: it only trusts in-app paths, and it falls
 * back to a per-type destination for rows created before a type existed, so a
 * notification is never a dead end.
 */

const BY_TYPE_FALLBACK = {
  INTRODUCTION_RECEIVED: '/introduction',
  INTRODUCTION_ACCEPTED: '/connection',
  INTRODUCTION_DECLINED: '/introduction',
  INTRODUCTION_CANCELLED: '/introduction',
  CONNECTION_CREATED: '/connection',
  CONNECTION_REMOVED: '/connection',
  CONNECTION_CHAT_SUGGESTED: '/connection',
  CONNECTION_CLOSE_REQUESTED: '/connection',
  CONNECTION_CLOSE_APPROVED: '/connection',
  CONNECTION_CLOSE_DECLINED: '/connection',
  CONNECTION_CLOSE_CANCELLED: '/connection',
  FRIEND_REQUEST_RECEIVED: '/introduction',
  FRIEND_REQUEST_ACCEPTED: '/connection',
  FRIEND_REQUEST_DECLINED: '/introduction',
  FRIEND_REQUEST_CANCELLED: '/introduction',
  MESSAGE: '/connection',
  MOMENT_COMMENT: '/moments',
  MOMENT_REACTION: '/moments',
  BOOKING_REQUESTED: '/marketplace',
  BOOKING_CONFIRMED: '/marketplace',
  BOOKING_DECLINED: '/marketplace',
  BOOKING_COMPLETED: '/marketplace',
  REVIEW_RECEIVED: '/profile',
  ACCOUNT_VERIFIED: '/profile',
  ACCOUNT_SECURITY: '/settings',
  PROFILE_LIKED: '/profile',
  PASSPORT_UPDATED: '/discover',
  PARTNER_APPLICATION_RECEIVED: '/profile',
  PARTNER_ACCOUNT_APPROVED: '/profile',
  PARTNER_ACCOUNT_REJECTED: '/profile',
  SUBSCRIPTION_ACTIVATED: '/subscription',
  SUBSCRIPTION_CHANGED: '/subscription',
  MESSAGE_ALLOWANCE_WARNING: '/subscription',
  MESSAGE_ALLOWANCE_REACHED: '/subscription',
  ROAD_MANAGER_REQUEST: '/road-manager',
  ROAD_MANAGER_ACCEPTED: '/road-manager',
  ROAD_MANAGER_DECLINED: '/road-manager',
  ROAD_MANAGER_REQUEST_CANCELLED: '/road-manager',
  ROAD_MANAGER_REVOKED: '/road-manager',
  ROAD_MANAGER_PROFILE_UPDATED: '/road-manager',
  ROAD_MANAGER_STATUS_UPDATED: '/road-manager',
  ROAD_MANAGER_APPOINTMENT_CREATED: '/road-manager',
  ROAD_MANAGER_APPOINTMENT_UPDATED: '/road-manager',
  ROAD_MANAGER_APPOINTMENT_CANCELLED: '/road-manager',
  ROAD_MANAGER_APPOINTMENT_CONFIRMED: '/road-manager',
  ROAD_MANAGER_ANNOUNCEMENT: '/road-manager',
  WALLET_WITHDRAWAL_REQUESTED: '/rewards/cards',
  WALLET_WITHDRAWAL_APPROVED: '/rewards/cards',
  WALLET_WITHDRAWAL_REJECTED: '/rewards/cards',
  WALLET_WITHDRAWAL_PAID: '/rewards/cards',
}

const TYPE = (n) => String(n?.type || '').toUpperCase()

const ref = (n) => (n?.referenceId === null || n?.referenceId === undefined ? null : n.referenceId)

const isId = (v) => v !== null && v !== undefined && v !== '' && !Number.isNaN(Number(v))

/**
 * @returns {string|null} an in-app route, or null when the notification has no
 * meaningful destination (the caller should then leave the user on the list).
 */
export function notificationTarget(n) {
  const stored = typeof n?.actionUrl === 'string' ? n.actionUrl.trim() : ''
  if (stored.startsWith('/') && !stored.startsWith('//')) {
    return stored
  }

  const type = TYPE(n)
  const id = ref(n)

  // Only PASSPORT_UPDATED stores the acting member's user id in referenceId, so
  // only that type can be expanded into a profile link. For every other type
  // referenceId is a domain row id (like, request, message, event...) whose
  // meaning differs per type — guessing produced broken links, so those fall
  // back to the per-type destination above.
  if (id !== null && type === 'PASSPORT_UPDATED') {
    return `/member/${id}`
  }

  return BY_TYPE_FALLBACK[type] ?? '/notifications'
}

/** Chat threads resolve to the exact conversation when we know the connection. */
export function chatTarget(connectionId) {
  return isId(connectionId) ? `/connection?connection=${connectionId}` : '/connection'
}

export function hasTarget(n) {
  return Boolean(notificationTarget(n))
}
