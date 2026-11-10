/**
 * Where a person should land after authenticating.
 *
 * A visitor can arrive at any page from a landing CTA and must end up on the
 * page they originally asked for, not a generic dashboard. The tricky part is
 * that the "return to" value is attacker-controllable: it arrives in a query
 * string, in sessionStorage, or in router state. This module is the single
 * allow-list that decides whether a candidate path is safe to navigate to.
 *
 * The rules, in order:
 *  1. must be a string starting with exactly one `/` (so `//evil.com` and
 *     `/\evil.com` are rejected — both are treated as protocol-relative by
 *     browsers),
 *  2. must contain no scheme, no backslash and no control characters,
 *  3. must match a route the app actually defines (so a typo lands on the
 *     dashboard instead of a dead end),
 *  4. must not be an auth page (you cannot "return" to the login form).
 *
 * Anything that fails lands on `/home` -> which the router resolves to the
 * member's own dashboard.
 */

import { canOpenInPortal, portalDashboard } from './portalRedirect'

const STORAGE_KEY = 'roadnet_intended_destination'

/**
 * Every in-app path, as a prefix. Kept beside the router rather than derived
 * from it so a route can never be redirectable by accident: adding a page to
 * the router does not silently make it a valid return target.
 */
export const KNOWN_ROUTES = [
  '/',
  '/login',
  '/register',
  '/signup',
  '/verify-email',
  '/verify-phone',
  '/forgot-password',
  '/reset-password',
  '/setup',
  '/discover',
  '/moments',
  '/profile',
  '/member',
  '/introduction',
  '/connection',
  '/marketplace',
  '/experiences',
  '/hubs',
  '/rewards',
  '/subscription',
  '/wallet',
  '/messages',
  '/notifications',
  '/settings',
  '/safety',
  '/preferences',
  '/passport',
  '/road-manager',
  '/provider',
  '/organization',
  '/admin'
]

/** Where a visitor goes when nothing valid was remembered. */
export const DEFAULT_AFTER_AUTH = '/discover'

/** Pages that only make sense before a session, so never a return target. */
const NEVER_RETURN = ['/login', '/register', '/signup', '/verify-email', '/verify-phone',
  '/forgot-password', '/reset-password']

/** Member pages that require a completed profile before they make sense. */
const NEEDS_PROFILE = ['/discover', '/moments', '/messages', '/introduction', '/connection',
  '/hubs', '/rewards', '/wallet']

/**
 * Structural safety only: is this a single-slash, scheme-free, in-app path?
 * Does not check that the route exists.
 */
export function isSafeInternalPath(value) {
  if (typeof value !== 'string' || !value) return false
  const path = value.trim()
  if (!path.startsWith('/')) return false
  // '//host' and '/\host' are both read as protocol-relative by the browser.
  if (path.startsWith('//') || path.startsWith('/\\')) return false
  if (path.includes('://') || path.includes('\\')) return false
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001F\u007F]/.test(path)) return false
  return true
}

/** Splits '/discover?x=1' into pathname + query so the query survives the round trip. */
function splitPath(value) {
  const trimmed = value.trim()
  const hashIndex = trimmed.indexOf('#')
  const withoutHash = hashIndex >= 0 ? trimmed.slice(0, hashIndex) : trimmed
  const queryIndex = withoutHash.indexOf('?')
  const pathname = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash
  const search = queryIndex >= 0 ? withoutHash.slice(queryIndex) : ''
  return { pathname, search }
}

/** Does this pathname belong to a route the app defines? */
export function isKnownRoute(pathname) {
  return KNOWN_ROUTES.some(
    (route) => route === '/' ? pathname === '/' : pathname === route || pathname.startsWith(route + '/')
  )
}

/**
 * The one validator. Returns the normalised in-app path (query preserved) or
 * null when the candidate must not be used.
 */
export function sanitizeReturnTo(value) {
  if (!isSafeInternalPath(value)) return null
  const { pathname, search } = splitPath(value)
  if (!isKnownRoute(pathname)) return null
  if (NEVER_RETURN.includes(pathname)) return null
  // The public landing page is not a "return to" destination: landing CTAs
  // persist the current page as the intent, so signing in from "/" would send
  // an individual straight back to the landing page instead of their portal.
  if (pathname === '/') return null
  return `${pathname}${search}`
}

/**
 * Validates a page the app is about to *navigate to on purpose*, where auth
 * screens are the whole point.
 *
 * `sanitizeReturnTo` is the return-leg validator and deliberately refuses auth
 * pages, so routing an auth screen through it made `proceedTo('/register')` fall
 * through to `/login` — the "Create account" button silently became "Sign in".
 * This shares the structural and route checks and skips only that one rule, so
 * the safety properties (in-app, single-slash, real route) still hold.
 */
export function sanitizeAuthPath(value) {
  if (!isSafeInternalPath(value)) return null
  const { pathname, search } = splitPath(value)
  if (!isKnownRoute(pathname)) return null
  return `${pathname}${search}`
}

/**
 * Where to send someone right now given a CTA.
 *
 * Logged in: the target itself — a locked page still opens, and the page shows
 * the upgrade prompt, because hiding it would make the plan look broken.
 * Logged out: `/login?redirect=<target>` plus `returnTo` in sessionStorage so
 * the value survives the email-verification and profile-setup hops.
 *
 * @param {string} target the in-app path the CTA is for
 * @param {object} options
 * @param {boolean} options.isAuthenticated
 * @param {object} options.location current router location (for relative resolution)
 * @returns {string|null} the path to navigate to, or null when already there
 */
export function getPostAuthRedirect(target, { isAuthenticated, location } = {}) {
  const safeTarget = sanitizeReturnTo(target)
  if (!safeTarget) {
    return isAuthenticated ? DEFAULT_AFTER_AUTH : `/login?redirect=${encodeURIComponent(DEFAULT_AFTER_AUTH)}`
  }

  if (isAuthenticated) {
    return safeTarget
  }

  // Persist for the hops that lose router state (verify-email page, setup wizard).
  rememberIntended(safeTarget)
  const redirect = encodeURIComponent(safeTarget)
  const from = location?.pathname
  // Only add ?from= when we are not already on an auth page, otherwise /login
  // would end up asking to return to itself.
  const fromParam = from && !NEVER_RETURN.includes(from) ? `&from=${encodeURIComponent(from)}` : ''
  return `/login?redirect=${redirect}${fromParam}`
}

/**
 * Navigates via the CTA helper. Split out so components do not each re-derive
 * the rules; every landing button calls this one function.
 */
export function goToTarget(target, { isAuthenticated, navigate, location } = {}) {
  const next = getPostAuthRedirect(target, { isAuthenticated, navigate, location })
  if (!next || !navigate) return next
  navigate(next)
  return next
}

// ---------------------------------------------------------------------------
// Remembering across page-level flows
// ---------------------------------------------------------------------------

/** Extracts the interrupted destination from router state or a `?redirect=` param. */
export function intendedDestination(state) {
  if (!state) return null
  if (typeof state === 'string') return sanitizeReturnTo(state)
  const fromState = state.redirect || state.returnTo
  if (fromState) return sanitizeReturnTo(fromState)
  const candidate = state.pathname ? `${state.pathname}${state.search || ''}` : null
  return sanitizeReturnTo(candidate)
}

/**
 * Remembers a destination across a full page-level flow (verification email,
 * multi-step account setup) where router state would be lost.
 */
export function rememberIntended(path) {
  const target = sanitizeReturnTo(path)
  try {
    if (target) sessionStorage.setItem(STORAGE_KEY, target)
    else sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    /* private mode / storage disabled — the flow still works, just without return */
  }
  return target
}

/** Reads and clears the remembered destination. */
export function consumeIntended() {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY)
    sessionStorage.removeItem(STORAGE_KEY)
    return sanitizeReturnTo(stored)
  } catch {
    return null
  }
}

/** Peeks without clearing — used by the countdown/retry UI. */
export function peekIntended() {
  try {
    return sanitizeReturnTo(sessionStorage.getItem(STORAGE_KEY))
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------
// Leaving /setup
// ---------------------------------------------------------------------------

/**
 * True between "the setup wizard saved the profile" and "the router has actually
 * left /setup".
 *
 * The wizard finishes by refreshing the user and then navigating to the
 * remembered destination. Refreshing flips `profileCompleted` to true while the
 * router is still on `/setup`, which makes the route guard want to move the
 * member on. Both navigations then race, and because the guard's redirect uses
 * `replace` it wins: the member lands on `/discover` and the page they actually
 * asked for is gone. That silently broke every CTA that required signing up.
 *
 * The wizard brackets its own transition with these two calls so the guard knows
 * the destination is already being handled and stays out of the way.
 */
let setupCompletionInFlight = false

export function beginSetupCompletion() {
  setupCompletionInFlight = true
}

export function endSetupCompletion() {
  setupCompletionInFlight = false
}

export function isSetupCompletionInFlight() {
  return setupCompletionInFlight
}

/** True when the page can only be useful once the profile wizard is done. */
export function requiresProfile(pathname) {
  const { pathname: path } = splitPath(pathname || '')
  return NEEDS_PROFILE.includes(path)
}

/**
 * The final destination after a successful sign-in or sign-up.
 *
 * Order matters: a remembered intent wins, then the profile wizard (because an
 * incomplete profile breaks half the app), then the account's own dashboard.
 * An incomplete profile still keeps the intent, so after setup we go there.
 *
 * Two rules keep this "by role" rather than "by whoever was here last":
 *
 *  1. A remembered intent is only honoured when the account that just signed in
 *     can actually open that page. Without this, a `/discover` intent left behind
 *     by a member CTA dragged a Provider, Organisation or staff account into the
 *     member portal on their next login. It is also what makes the intent safe to
 *     re-persist in `Login.jsx`: a stale one can no longer win.
 *
 *  2. The `/setup` wizard is a member-only step — it is the INDIVIDUAL/USER check
 *     `ProtectedRoute` already enforces. Applying it to every account sent
 *     Providers, Organisations and SuperAdmins to `/setup`, because none of them
 *     have a member profile to complete and all of them report
 *     `profileCompleted: false`. Each now lands on its own portal dashboard.
 */
export function postAuthTarget(user, locationState, fallback) {
  const intended = intendedDestination(locationState) || consumeIntended()
  if (intended && canOpenInPortal(user, intended)) return intended
  if (user && user.profileCompleted === false && canOpenInPortal(user, '/setup')) return '/setup'
  if (fallback && canOpenInPortal(user, fallback)) return fallback
  return portalDashboard(user)
}