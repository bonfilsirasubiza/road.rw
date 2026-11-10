/**
 * A like/reaction the visitor tried to give before they were signed in.
 *
 * The like itself cannot be recorded until there is an account behind it, so the
 * click is parked here, the visitor is sent through auth, and `Moments` replays
 * it once the row it referred to is on screen. Keeping it in sessionStorage (not
 * a cookie or the auth layer) means it survives the email-verification and
 * profile-setup hops, which are full page-level navigations, and disappears on
 * its own when the tab is closed.
 */

const KEY = 'roadnet_pending_reaction'

/** Reacting with the heart is the default the public cards offer. */
export const DEFAULT_REACTION = '❤️'

function safeParse(raw) {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    if (parsed.momentId === undefined || parsed.momentId === null) return null
    return parsed
  } catch {
    // Corrupt or half-written entry: treat it as no intent rather than crashing
    // the feed, and let the next click overwrite it.
    return null
  }
}

/**
 * Parks the reaction the visitor attempted.
 *
 * @param {{momentId: number|string, emoji?: string}} reaction
 */
export function rememberPendingReaction(reaction) {
  try {
    if (!reaction || reaction.momentId === undefined || reaction.momentId === null) return
    const emoji = reaction.emoji || DEFAULT_REACTION
    // Validate the emoji the same way the API does (16 chars max) so we can
    // never replay something the server would reject.
    if (typeof emoji !== 'string' || !emoji.trim() || emoji.length > 16) return
    sessionStorage.setItem(KEY, JSON.stringify({ momentId: String(reaction.momentId), emoji }))
  } catch {
    /* storage unavailable (private mode); the deep link alone still works */
  }
}

/** Reads the parked reaction without clearing it. */
export function peekPendingReaction() {
  try {
    return safeParse(sessionStorage.getItem(KEY))
  } catch {
    return null
  }
}

/** Reads and clears the parked reaction. Safe to call when there is none. */
export function consumePendingReaction() {
  try {
    const value = safeParse(sessionStorage.getItem(KEY))
    sessionStorage.removeItem(KEY)
    return value
  } catch {
    return null
  }
}

/** Drops the parked reaction, e.g. once it has been applied or abandoned. */
export function clearPendingReaction() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    /* nothing to do */
  }
}
