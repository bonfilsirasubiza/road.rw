/**
 * "3 minutes ago" style relative time via Intl.RelativeTimeFormat.
 * Pure and locale-aware; falls back to a plain absolute string if Intl is
 * unavailable or the input is not a valid date.
 */
const DIVISIONS = [
  { amount: 60, unit: 'second' },
  { amount: 60, unit: 'minute' },
  { amount: 24, unit: 'hour' },
  { amount: 7, unit: 'day' },
  { amount: 4.34524, unit: 'week' },
  { amount: 12, unit: 'month' },
  { amount: Number.POSITIVE_INFINITY, unit: 'year' },
]

export function relativeTime(input, now = Date.now()) {
  const then = input instanceof Date ? input.getTime() : new Date(input).getTime()
  if (Number.isNaN(then)) return ''
  if (typeof Intl === 'undefined' || typeof Intl.RelativeTimeFormat !== 'function') {
    return new Date(then).toLocaleDateString()
  }
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })
  let duration = (then - now) / 1000
  for (const division of DIVISIONS) {
    if (Math.abs(duration) < division.amount) {
      return rtf.format(Math.round(duration), division.unit)
    }
    duration /= division.amount
  }
  return ''
}

export default relativeTime
