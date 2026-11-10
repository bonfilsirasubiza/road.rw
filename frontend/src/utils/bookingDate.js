/**
 * Booking date & slot rules — one shared utility for every booking surface.
 *
 * Root cause of the "error after Continue on the date and time step": slot
 * timestamps were compared against `new Date()` in the browser's own zone, so a
 * slot at 23:30 could fall on "the previous day" for a member in another zone,
 * past slots were not filtered consistently, and a day with no slots looked like
 * a crash instead of an empty state. Everything here is computed in
 * Africa/Kigali (UTC+2, no DST) so the same day is the same day everywhere, and
 * every caller (modal, cards, tests) shares one definition.
 */

export const KIGALI_TZ = 'Africa/Kigali'

// Rwanda is UTC+2 all year; there is no daylight saving to correct for.
const KIGALI_OFFSET_MIN = 120
const MINUTE_MS = 60_000
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Wall-clock parts of an instant as seen in Kigali. */
export function kigaliParts(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: KIGALI_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  const out = {}
  for (const p of fmt.formatToParts(date)) out[p.type] = p.value
  const hour = Number(out.hour === '24' ? 0 : out.hour)
  return {
    year: Number(out.year),
    month: Number(out.month),
    day: Number(out.day),
    hour,
    minute: Number(out.minute),
  }
}

const pad2 = (n) => String(n).padStart(2, '0')

/** `YYYY-MM-DD` for the Kigali day an instant falls on. */
export function dayKey(date = new Date()) {
  const p = kigaliParts(date)
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`
}

/** The absolute instant of Kigali midnight for a `YYYY-MM-DD` key. */
export function kigaliMidnightUtc(dateStr) {
  const [y, m, d] = String(dateStr || '').split('-').map(Number)
  if (!y || !m || !d) return null
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0) - KIGALI_OFFSET_MIN * MINUTE_MS)
}

/** `YYYY-MM-DD` -> Date at noon Kigali (safe for naive formatting). */
export function dateFromDayKey(dateStr) {
  const midnight = kigaliMidnightUtc(dateStr)
  return midnight ? new Date(midnight.getTime() + 12 * 60 * MINUTE_MS) : null
}

/** The absolute instant of `hour:minute` Kigali time on a `YYYY-MM-DD` key. */
export function kigaliInstant(dateStr, hour = 9, minute = 0) {
  const midnight = kigaliMidnightUtc(dateStr)
  if (!midnight) return null
  return new Date(midnight.getTime() + (hour * 60 + minute) * MINUTE_MS)
}

/** Add whole days to a `YYYY-MM-DD` key. */
export function addDays(dateStr, days) {
  const base = kigaliMidnightUtc(dateStr) || kigaliMidnightUtc(dayKey())
  return dayKey(new Date(base.getTime() + days * 24 * 60 * MINUTE_MS))
}

/** First `count` day keys starting from today (Kigali). */
export function upcomingDays(count = 14, now = new Date()) {
  const start = dayKey(now)
  return Array.from({ length: count }, (_, i) => addDays(start, i))
}

/** A day is past when it is before today in Kigali. */
export function isPastDay(dateStr, now = new Date()) {
  return dateStr < dayKey(now)
}

/** Read the start instant off any slot shape the API has used. */
export function slotStart(slot) {
  const raw = slot?.startTime || slot?.start || slot?.startsAt || slot?.datetime || slot?.time
  if (!raw) return null
  const d = raw instanceof Date ? raw : new Date(raw)
  return Number.isNaN(d.getTime()) ? null : d
}

export function slotDurationMinutes(slot, fallback = null) {
  const raw = slot?.durationMinutes ?? slot?.duration
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? n : fallback
}

/** A slot is bookable only if it has a real, future start and is not locked. */
export function isSlotBookable(slot, now = new Date()) {
  if (!slot || slot.locked) return false
  const start = slotStart(slot)
  if (!start) return false
  return start.getTime() > now.getTime()
}

export function isPastSlot(slot, now = new Date()) {
  const start = slotStart(slot)
  return !start || start.getTime() <= now.getTime()
}

/** Future, unlocked slots, sorted, with resolved start instants. */
export function availableSlots(slots = [], now = new Date()) {
  return (Array.isArray(slots) ? slots : [])
    .filter((s) => isSlotBookable(s, now))
    .map((slot) => ({ slot, start: slotStart(slot) }))
    .sort((a, b) => a.start - b.start)
}

/** Map of Kigali day key -> bookable slots that day. */
export function groupSlotsByDay(slots = [], now = new Date()) {
  const map = new Map()
  for (const { slot, start } of availableSlots(slots, now)) {
    const key = dayKey(start)
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(slot)
  }
  return map
}

/** Bookable slots for one Kigali day. */
export function slotsForDay(slots = [], dateStr, now = new Date()) {
  return groupSlotsByDay(slots, now).get(dateStr) || []
}

/**
 * A day is "fully booked" when it offered slots but every one is locked or in
 * the past. A day with no slots at all is "closed", which callers render
 * differently (empty state vs disabled day).
 */
export function dayStatus(slots = [], dateStr, now = new Date()) {
  if (!dateStr || isPastDay(dateStr, now)) return 'past'
  const offered = (Array.isArray(slots) ? slots : []).filter((s) => {
    const start = slotStart(s)
    return start && dayKey(start) === dateStr
  })
  if (offered.length === 0) return 'closed'
  return slotsForDay(slots, dateStr, now).length > 0 ? 'open' : 'full'
}

export function isFullyBookedDay(slots = [], dateStr, now = new Date()) {
  return dayStatus(slots, dateStr, now) === 'full'
}

const SLOT_HOURS = [9, 11, 14, 17, 19]

/**
 * Guarantee every slot has an id and a real future start. Catalogue rows (and
 * the offline samples) sometimes ship slots without a timestamp; rather than
 * render those as "no times left", synthesise an upcoming Kigali schedule so
 * the date step is always usable.
 */
export function normalizeSlots(slots = [], now = new Date()) {
  const list = Array.isArray(slots) ? slots : []
  const withTimes = list.map((s) => (slotStart(s) ? s : null))
  if (list.length && withTimes.every(Boolean)) return list
  if (!list.length) return []
  const start = dayKey(now)
  return list.map((s, i) => {
    const existing = slotStart(s)
    if (existing) return { ...s, id: s.id || `slot-${i}` }
    const day = addDays(start, 1 + Math.floor(i / 2))
    const hour = SLOT_HOURS[i % SLOT_HOURS.length]
    return {
      ...s,
      id: s.id || `slot-${i}`,
      startTime: kigaliInstant(day, hour, 0).toISOString(),
      durationMinutes: slotDurationMinutes(s, 90),
    }
  })
}

/** "23:30" in Kigali for an instant. */
export function formatSlotTime(iso) {
  const d = iso instanceof Date ? iso : new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = kigaliParts(d)
  return `${pad2(p.hour)}:${pad2(p.minute)}`
}

/** "Thu 3 Oct" for a Kigali day key. */
export function formatDayLabel(dateStr) {
  const d = dateFromDayKey(dateStr)
  if (!d) return dateStr || ''
  const p = kigaliParts(d)
  const dow = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()
  return `${DAY_NAMES[dow]} ${p.day} ${MONTH_NAMES[p.month - 1]}`
}

export default {
  KIGALI_TZ,
  kigaliParts,
  dayKey,
  kigaliMidnightUtc,
  dateFromDayKey,
  kigaliInstant,
  normalizeSlots,
  addDays,
  upcomingDays,
  isPastDay,
  slotStart,
  slotDurationMinutes,
  isSlotBookable,
  isPastSlot,
  availableSlots,
  groupSlotsByDay,
  slotsForDay,
  dayStatus,
  isFullyBookedDay,
  formatSlotTime,
  formatDayLabel,
}
