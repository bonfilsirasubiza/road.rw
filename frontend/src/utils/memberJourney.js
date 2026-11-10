/**
 * Discover "next step" journey derivation (redesign 7.1).
 *
 * The NextStepCard is keyed to where the member is on the lifecycle:
 *
 *   new        — profile clearly incomplete, nudge setup
 *   noMatches  — profile in decent shape but an empty feed
 *   ready      — good matches are waiting, say hello to one today
 *   active     — a real conversation is live, continue it
 *   returning  — a comeback after a gap, here is what is new
 *
 * Derivation uses signals the member API already returns (profile-score,
 * feed totals and chat summaries). `returning` needs last-visit history the
 * client does not own yet, so it is only reachable through the development
 * `?journey=` override and stays opt-in for a later block.
 */

export const JOURNEY_KEYS = ['new', 'ready', 'active', 'returning', 'noMatches']

export const PROFILE_COMPLETION_FLOOR = 40

/** In development, `?journey=<key>` forces a state so every card is reviewable. */
export function journeyFromSearch(search = '') {
  if (!import.meta.env.DEV) return null
  const key = new URLSearchParams(search).get('journey')
  return JOURNEY_KEYS.includes(key) ? key : null
}

/**
 * Pick the journey from the signals we have. Order matters: an incomplete
 * profile is always the bottleneck first; once conversations exist the member
 * should act on them before hunting for new ones; otherwise an empty feed gets
 * its own state instead of a hollow "say hello".
 */
export function memberJourney({
  profileCompletion = 0,
  matchCount = 0,
  hasReplied = false,
  forced = null,
} = {}) {
  if (forced) return forced
  if (profileCompletion < PROFILE_COMPLETION_FLOOR) return 'new'
  if (hasReplied) return 'active'
  if (matchCount === 0) return 'noMatches'
  return 'ready'
}

/** True when at least one conversation already has a message (drives `active`). */
export function hasActiveReplies(summaries = []) {
  return summaries.some((summary) => summary && summary.lastMessage)
}

/** The id of the party involved in the most recent active conversation. */
export function latestReplierId(summaries = []) {
  for (const summary of summaries || []) {
    if (summary && summary.lastMessage) {
      return summary.otherUserId || summary.partnerId || null
    }
  }
  return null
}