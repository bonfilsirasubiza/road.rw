/**
 * Individual-portal routes (the authenticated member experience rendered inside
 * PortalShell). Kept in one place so the theme layer, the sidebar and the QA
 * specs agree on exactly which routes make up "the portal".
 *
 * Prefix match (`/rewards/cards` is under `/rewards`) so nested pages are
 * covered without listing every path twice.
 */
export const PORTAL_ROUTE_PREFIXES = [
  '/discover',
  '/matches',
  '/member',
  '/moments',
  '/search',
  '/profile',
  '/introduction',
  '/connection',
  '/marketplace',
  '/experiences',
  '/events',
  '/bookings',
  '/hubs',
  '/rewards',
  '/subscription',
  '/notifications',
  '/settings',
  '/verify-phone',
  '/safety',
  '/preferences',
  '/passport',
  '/road-manager',
]

/** Concrete routes used by the white-background QA sweep (id params filled). */
export const PORTAL_ROUTE_SAMPLES = [
  '/discover',
  '/moments',
  '/matches',
  '/connection',
  '/rewards',
  '/rewards/cards',
  '/rewards/events',
  '/experiences',
  '/events',
  '/bookings',
  '/marketplace',
  '/hubs',
  '/profile',
  '/subscription',
  '/search',
  '/introduction',
  '/settings',
  '/safety',
  '/preferences',
  '/passport',
  '/notifications',
  '/road-manager',
  '/member/1',
  '/verify-phone',
]

/** True when a pathname belongs to the individual member portal. */
export function isPortalRoute(pathname = '') {
  return PORTAL_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

export default { PORTAL_ROUTE_PREFIXES, PORTAL_ROUTE_SAMPLES, isPortalRoute }
