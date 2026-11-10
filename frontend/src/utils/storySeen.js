/**
 * Story "seen" persistence.
 *
 * A group is marked seen once the viewer has shown its last item. We keep the
 * set of seen user ids under a single localStorage key so the strip can grey a
 * ring on the next visit — and update it at once, without a refetch.
 */
export const STORY_SEEN_KEY = 'portal.moments.seen'

export function readSeen() {
  try {
    const raw = window.localStorage.getItem(STORY_SEEN_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

export function isSeen(userId, seen = readSeen()) {
  const id = String(userId)
  return seen.includes(id)
}

/** Adds a user id to the seen set and returns the new list (idempotent). */
export function markSeen(userId) {
  const id = String(userId)
  const seen = readSeen()
  if (seen.includes(id)) return seen
  const next = [...seen, id]
  try {
    window.localStorage.setItem(STORY_SEEN_KEY, JSON.stringify(next))
  } catch {
    /* storage unavailable — still return the in-memory list */
  }
  return next
}
