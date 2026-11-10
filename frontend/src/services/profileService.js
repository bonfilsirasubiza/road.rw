import api from '../api/client'

/**
 * Profile extras service.
 *
 * The backend exposes no endpoint for a member's bio, interest edits, privacy
 * toggles or self-service deletion yet. Rather than pretend they save, this
 * module is a clearly-labelled mock adapter: it persists those fields in
 * localStorage and simulates network latency, so the My Profile page is fully
 * interactive today. Swapping in a real adapter (same method signatures, call
 * the API instead) is a one-file change.
 *
 * Deletion *does* try `DELETE /me` first, and falls back to the mock only when
 * the endpoint is missing (404/405), so a real backend that later implements it
 * is used automatically.
 */

const KEY = 'roadnet:profile-extras'
const delay = (ms) => new Promise((r) => setTimeout(r, ms))

const DEFAULTS = {
  bio: '',
  interests: null, // null = "not overridden"; use the server profile value
  privacy: { showCity: true, showAge: true, discoverable: true },
  deletionRequested: false,
}

function read() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return { ...DEFAULTS }
  }
}

function write(value) {
  try {
    localStorage.setItem(KEY, JSON.stringify(value))
  } catch {
    /* storage unavailable — the session still works, nothing persists */
  }
  return value
}

export const ProfileService = {
  getExtras() {
    return read()
  },

  async saveBio(bio) {
    await delay(400)
    if (String(bio).length > 160) throw new Error('A bio can be at most 160 characters.')
    return write({ ...read(), bio: String(bio) })
  },

  async saveInterests(interests) {
    await delay(400)
    return write({ ...read(), interests: Array.isArray(interests) ? interests : [] })
  },

  async savePrivacy(patch) {
    await delay(250)
    const current = read()
    return write({ ...current, privacy: { ...current.privacy, ...patch } })
  },

  async requestDeletion() {
    try {
      await api.delete('/me')
      return { deleted: true, real: true }
    } catch (err) {
      const status = err?.response?.status
      // Endpoint missing → fall through to the mock. Any other failure is real.
      if (status && status !== 404 && status !== 405) throw err
      await delay(500)
      write({ ...read(), deletionRequested: true })
      return { deleted: true, real: false }
    }
  },
}

export default ProfileService
