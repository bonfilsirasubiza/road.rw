/**
 * Tiny pub/sub that guarantees at most one popover is open at a time.
 * Each Popover subscribes with { id, close }. When a popover requests to open,
 * every OTHER subscriber is told to close. Swallows its own no-op closes.
 */
const subscribers = new Set()
let activeId = null

export function subscribePopover(sub) {
  subscribers.add(sub)
  return () => subscribers.delete(sub)
}

export function requestOpenPopover(id) {
  if (activeId === id) return
  activeId = id
  subscribers.forEach((sub) => {
    if (sub.id !== id) sub.close()
  })
}

export function notifyPopoverClosed(id) {
  if (activeId === id) activeId = null
}

export function resetPopoverManager() {
  activeId = null
  subscribers.clear()
}
