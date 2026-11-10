import axios from 'axios'

/**
 * Single HTTP client for the whole app.
 *
 * Beyond normalising error messages it keeps the backend's machine-readable
 * `code` and detail fields on the axios error. Every API failure therefore
 * arrives as `err.code` ('PLAN_REQUIRED', 'EMAIL_NOT_VERIFIED', ...) instead of
 * a string a UI has to pattern-match on.
 *
 * It also broadcasts the code on `window` so shell-level concerns (the upgrade
 * modal, the verification banner) react to a 403 from anywhere in the app
 * without every call site having to remember to handle it.
 */

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api'
})

/** Name of the window event carrying { code, details, status, url }. */
export const API_ERROR_EVENT = 'roadnet:api-error'

/**
 * Codes that mean "you need a different plan", mapped to the feature they
 * unlock. The server sends `feature` in the details; this is only the fallback
 * for responses built before the details were added.
 */
const PLAN_CODE_FEATURES = {
  PLAN_REQUIRED: 'upgrade',
  CHAT_LIMIT: 'chat'
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('roadnet_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const response = error.response
    if (response) {
      const data = response.data || {}
      const fieldErrors = data?.fieldErrors

      const message =
        data?.message ||
        (fieldErrors && Object.keys(fieldErrors).length
          ? `Validation failed: ${Object.values(fieldErrors).join(' ')}`
          : Object.values(fieldErrors || {}).join(' ')) ||
        data?.error ||
        `Request failed (${response.status})`

      // Preserve the server's contract: a stable code plus the flattened
      // details ({ required, feature, retryAfter, limit, remaining, ... }).
      error.message = message
      error.code = data?.code || defaultCodeFor(response.status)
      error.status = response.status
      error.details = data?.details || {}
      error.fieldErrors = fieldErrors || {}
      error.payload = data

      // The server refuses every endpoint for an account still on a temporary
      // password. Whatever screen triggered the call, the only useful move is to
      // send the user to the change form, so do it centrally instead of relying
      // on each page to render a gate.
      if (error.code === 'PASSWORD_CHANGE_REQUIRED' && typeof window !== 'undefined') {
        const target = data?.path || '/change-password'
        if (!window.location.pathname.startsWith(target)) {
          window.location.assign(target)
        }
      }

      if (error.code && typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent(API_ERROR_EVENT, {
            detail: {
              code: error.code,
              details: error.details,
              status: response.status,
              feature: error.details?.feature || PLAN_CODE_FEATURES[error.code] || null,
              url: error.config?.url || null,
              message
            }
          })
        )
      }
    } else {
      error.message = 'Cannot reach the server. Make sure the backend is running.'
      error.code = 'NETWORK'
      error.status = 0
      error.details = {}
    }
    return Promise.reject(error)
  }
)

/** Fallback for responses that predate the error-code contract. */
function defaultCodeFor(status) {
  if (status === 401) return 'UNAUTHENTICATED'
  if (status === 403) return 'FORBIDDEN'
  if (status === 404) return 'NOT_FOUND'
  if (status === 409) return 'CONFLICT'
  if (status === 429) return 'RATE_LIMITED'
  if (status >= 500) return 'SERVER_ERROR'
  return 'REQUEST_FAILED'
}

export default api