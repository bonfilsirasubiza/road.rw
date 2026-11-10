/**
 * Where an account belongs, in one place.
 *
 * `ProtectedRoute` is what ultimately enforces access; this module is the
 * matching answer to "where should this person be sent?", so a login redirect
 * and the route guard can never disagree about an account's portal.
 */

const PROVIDER = '/provider'
const ORGANIZATION = '/organization'
const ADMIN = '/admin'
const MEMBER = '/'

/**
 * The portal prefix an account is allowed to be dropped into directly.
 *
 * Staff are matched the same way `portalDashboard` always has (a non-USER role
 * means the admin portal), so the two cannot drift apart.
 *
 * A plain member gets '/', meaning every member page is a valid destination —
 * the profile wizard still gates them via `profileCompleted`.
 */
export function portalPrefix(user) {
  if (!user) return null
  if (user.accountType === 'PROVIDER') return PROVIDER
  if (user.accountType === 'ORGANISATION_AGENCY') return ORGANIZATION
  if (user.role && user.role !== 'USER') return ADMIN
  return MEMBER
}

/** True when `path` is a page this account's own portal can open. */
export function canOpenInPortal(user, path) {
  const prefix = portalPrefix(user)
  if (!prefix || typeof path !== 'string' || !path) return false
  const pathname = path.split('?')[0].split('#')[0]
  if (prefix === MEMBER) return true
  return pathname === prefix || pathname.startsWith(prefix + '/')
}

export function portalDashboard(user) {
  if (!user) return '/login'
  switch (portalPrefix(user)) {
    case PROVIDER:
      return '/provider/dashboard'
    case ORGANIZATION:
      return '/organization/dashboard'
    case ADMIN:
      return '/admin/dashboard'
    default:
      return user.profileCompleted ? '/discover' : '/setup'
  }
}