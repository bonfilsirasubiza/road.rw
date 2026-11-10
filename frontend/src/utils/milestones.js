/**
 * One-time Discover milestone tracking.
 *
 * A milestone is a small "you did it" moment: your first photo, your first
 * hello, your first story, a fully complete profile, a rewards level up. Each
 * is celebrated exactly once per browser — we keep the set of already-shown
 * keys under one localStorage key, alongside the last-seen rewards level so a
 * level up can be detected without server history.
 *
 * `storage` is injectable for tests; it defaults to localStorage.
 */
export const MILESTONE_KEY = 'portal.milestones'
export const LEVEL_KEY = 'portal.milestones.level'

export const MILESTONE_KEYS = [
  'firstPhoto',
  'firstHello',
  'firstStory',
  'profileComplete',
  'levelUp',
]

function readJson(storage, key, fallback) {
  try {
    const raw = storage.getItem(key)
    if (raw == null) return fallback
    const parsed = JSON.parse(raw)
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

/** The list of milestone keys already shown to this member. */
export function readShown(storage = localStorage) {
  const parsed = readJson(storage, MILESTONE_KEY, [])
  return Array.isArray(parsed) ? parsed.map(String) : []
}

export function hasMilestone(key, storage = localStorage) {
  return readShown(storage).includes(String(key))
}

/** Marks a milestone shown and returns the updated list (idempotent). */
export function markMilestone(key, storage = localStorage) {
  const id = String(key)
  const shown = readShown(storage)
  if (shown.includes(id)) return shown
  const next = [...shown, id]
  try {
    storage.setItem(MILESTONE_KEY, JSON.stringify(next))
  } catch {
    /* storage unavailable - return the in-memory list */
  }
  return next
}

/**
 * Which milestones the current signals satisfy. Only booleans/counts the
 * caller already has — nothing is invented.
 */
export function reachedMilestones(signals = {}) {
  const reached = []
  if (Number(signals.photoCount) > 0) reached.push('firstPhoto')
  if (signals.helloSent) reached.push('firstHello')
  if (Number(signals.storyCount) > 0) reached.push('firstStory')
  if (Number(signals.profileCompletion) >= 100) reached.push('profileComplete')
  if (signals.levelUp) reached.push('levelUp')
  return reached
}

/** Reached milestones that have never been shown. Order follows MILESTONE_KEYS. */
export function pendingMilestones(signals = {}, storage = localStorage) {
  const shown = readShown(storage)
  return MILESTONE_KEYS.filter(
    (key) => reachedMilestones(signals).includes(key) && !shown.includes(key),
  )
}

/**
 * True only the first time a level higher than the stored one is seen. Persists
 * the new level so later renders (and later visits) do not fire again.
 */
export function consumeLevelUp(level, storage = localStorage) {
  const value = Number(level) || 0
  let previous = 0
  try {
    previous = Number(storage.getItem(LEVEL_KEY)) || 0
    if (value > previous) storage.setItem(LEVEL_KEY, String(value))
  } catch {
    /* storage unavailable */
  }
  return value > previous
}

export default { MILESTONE_KEYS, pendingMilestones, markMilestone, reachedMilestones, consumeLevelUp }
