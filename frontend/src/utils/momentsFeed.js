export const MOMENT_FILTER_KEY = 'portal.moments.filter'
export const SAVED_MOMENTS_KEY = 'portal.moments.saved'

export const momentFilters = [
  { id: 'all', labelKey: 'all' },
  { id: 'recent', labelKey: 'recent' },
  { id: 'saved', labelKey: 'saved' },
]

const validFilterIds = new Set(momentFilters.map(({ id }) => id))

export function readMomentFilter() {
  try {
    const stored = window.localStorage.getItem(MOMENT_FILTER_KEY)
    return validFilterIds.has(stored) ? stored : 'all'
  } catch {
    return 'all'
  }
}

export function writeMomentFilter(filter) {
  if (!validFilterIds.has(filter)) return
  try {
    window.localStorage.setItem(MOMENT_FILTER_KEY, filter)
  } catch {
    // The in-memory selection remains available if storage is disabled.
  }
}

export function readSavedMoments() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(SAVED_MOMENTS_KEY) || '[]')
    return Array.isArray(stored) ? stored.map(String) : []
  } catch {
    return []
  }
}

export function writeSavedMoments(ids) {
  try {
    window.localStorage.setItem(SAVED_MOMENTS_KEY, JSON.stringify(Array.isArray(ids) ? ids.map(String) : []))
  } catch {
    // The in-memory selection remains available if storage is disabled.
  }
}

export function filterMoments(moments, filter, now = Date.now(), savedIds = []) {
  const list = Array.isArray(moments) ? moments : []
  if (filter === 'saved') {
    const saved = new Set(Array.isArray(savedIds) ? savedIds.map(String) : [])
    return list.filter((moment) => saved.has(String(moment?.id ?? '')))
  }
  if (filter !== 'recent') return list
  const recentAfter = now - 7 * 24 * 60 * 60 * 1000
  return list.filter((moment) => {
    const timestamp = new Date(moment?.createdAt || '').getTime()
    return Number.isFinite(timestamp) && timestamp >= recentAfter && timestamp <= now
  })
}

export async function toggleMomentReactionOptimistically({
  moments,
  setMoments,
  momentId,
  emoji,
  request,
}) {
  const previous = moments
  const target = previous.find((moment) => String(moment.id) === String(momentId))
  if (!target) return

  const removing = target.myReaction === emoji
  const nextReaction = removing ? '' : emoji
  const reactions = { ...target.reactions }
  if (target.myReaction) reactions[target.myReaction] = Math.max(0, (Number(reactions[target.myReaction]) || 0) - 1)
  if (nextReaction) reactions[nextReaction] = (Number(reactions[nextReaction]) || 0) + 1
  const reactionCount = Math.max(0, target.reactionCount + (removing ? -1 : target.myReaction ? 0 : 1))

  setMoments((current) => current.map((moment) => String(moment.id) === String(momentId)
    ? { ...moment, myReaction: nextReaction, reactions, reactionCount }
    : moment))

  try {
    await request(nextReaction)
  } catch (error) {
    setMoments(() => previous)
    throw error
  }
}
