/**
 * Route matching for sidebar active state. A nav item is active for its exact
 * path AND any child route (e.g. /introduction/123 keeps "Matches" active).
 */
export function isRouteActive(to, pathname) {
  if (!to) return false
  return pathname === to || pathname.startsWith(`${to}/`)
}

export default isRouteActive