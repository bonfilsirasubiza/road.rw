/**
 * First-visit tour persistence.
 *
 * The Discover tour shows once per browser. We store a single flag so a
 * returning member is never interrupted again — but the tour stays reachable
 * on demand from the Help panel, which simply re-opens it without clearing
 * this flag.
 *
 * `storage` is injectable for tests; it defaults to localStorage and every
 * access is guarded so a locked-down runtime never throws.
 */
export const TOUR_SEEN_KEY = 'portal.tour.seen'

export function hasSeenTour(storage = localStorage) {
  try {
    return storage.getItem(TOUR_SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export function markTourSeen(storage = localStorage) {
  try {
    storage.setItem(TOUR_SEEN_KEY, '1')
  } catch {
    /* storage unavailable */
  }
}

export default { hasSeenTour, markTourSeen }
