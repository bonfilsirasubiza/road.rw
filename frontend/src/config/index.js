/**
 * Platform-level configuration for the individual portal.
 */
export const APP_NAME = 'ROAD.rw'

/** The email shown in the help / support affordances. */
export const SUPPORT_EMAIL = 'support@roadnet.co'

/**
 * Feature flags.
 *
 * Joining communities is live. Set this to `false` to pause it: the page will
 * show a "coming soon" toast and never call the join API.
 */
export const COMMUNITY_JOIN_ENABLED = true

/**
 * Use local mock data instead of the real API.
 * Set VITE_USE_MOCKS=true in your .env file to turn it on.
 * Defaults to false (real API).
 */
export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === 'true'