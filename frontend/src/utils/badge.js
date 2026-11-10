/** Format a count badge: hide at 0, cap labels above 99. */
export function formatBadge(count) {
  const n = Number(count) || 0
  if (n <= 0) return ''
  return n > 99 ? '99+' : String(n)
}

export default formatBadge