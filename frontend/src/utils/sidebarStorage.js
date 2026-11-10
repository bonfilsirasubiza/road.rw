export const PORTAL_SIDEBAR_KEY = 'portal.sidebar.state'

/**
 * Persisted record shape. We version the value and store it under a *new* key
 * so that the old key this project used to write — `portal.sidebar.collapsed` —
 * is never read again: any value left there by a previous build (or a stale
 * client) is ignored and cleared, so the sidebar always boots expanded on
 * desktop until the member makes a deliberate toggle in the current build.
 */
export const PORTAL_SIDEBAR_VERSION = 2
const LEGACY_KEYS = ['portal.sidebar.collapsed', 'roadnet_sidebar']

function clearLegacy(storage) {
  try {
    for (const key of LEGACY_KEYS) storage.removeItem(key)
  } catch {
    /* storage unavailable */
  }
}

/**
 * Reads the collapse preference. Only a versioned record written by this build
 * is honoured; unversioned/legacy values are discarded and we fall back to the
 * expanded default. `storage` is injectable for tests (defaults to localStorage).
 */
export function readSidebarCollapsed(storage = localStorage) {
  try {
    // The old key is always discarded — we never honour its value.
    clearLegacy(storage)
    const raw = storage.getItem(PORTAL_SIDEBAR_KEY)
    if (raw != null) {
      let parsed = null
      try {
        parsed = JSON.parse(raw)
      } catch {
        parsed = null
      }
      if (parsed && typeof parsed === 'object' && parsed.v === PORTAL_SIDEBAR_VERSION) {
        return !!parsed.collapsed
      }
      // Malformed/unversioned value under the current key: drop it and fall back.
      storage.removeItem(PORTAL_SIDEBAR_KEY)
    }
  } catch {
    /* storage unavailable */
  }
  return false
}

export function writeSidebarCollapsed(collapsed, storage = localStorage) {
  try {
    storage.setItem(
      PORTAL_SIDEBAR_KEY,
      JSON.stringify({ v: PORTAL_SIDEBAR_VERSION, collapsed: !!collapsed }),
    )
    clearLegacy(storage)
  } catch {
    /* storage unavailable */
  }
}

export default { readSidebarCollapsed, writeSidebarCollapsed }
