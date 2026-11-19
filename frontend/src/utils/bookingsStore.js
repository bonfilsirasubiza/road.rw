const BOOKINGS_KEY = 'roadnet_my_bookings'
const RECEIPTS_KEY = 'roadnet_my_receipts'

const SEEDED_KEY = 'roadnet_bookings_seeded_v1'

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch (e) { /* ignore */ }
}

export const SAMPLE_BOOKINGS = [
  {
    id: 'sample-b1',
    title: 'Sunset rooftop mixer — Kigali skyline',
    category: 'Event',
    location: 'Kiyovu Rooftop · Kigali',
    date: 'Sep 22, 2026 · 11:27 PM',
    reference: 'RN-EVE-1001',
    status: 'Confirmed',
    cost: '140 pts',
    sample: true,
  },
  {
    id: 'sample-b2',
    title: 'Dar es Salaam beach transfer',
    category: 'Marketplace',
    location: 'Dar es Salaam Coastal Terminal',
    date: 'Oct 15, 2026 · 09:00 AM',
    reference: 'RN-MKT-2042',
    status: 'Confirmed',
    cost: 'Road Wallet',
    sample: true,
  },
]

export const SAMPLE_RECEIPTS = [
  {
    id: 'sample-r1',
    title: 'Sunset rooftop mixer — Kigali skyline',
    reference: 'RN-EVE-1001',
    date: 'Sep 22, 2026',
    amount: '140 pts',
    status: 'Paid & Verified',
    sample: true,
  },
  {
    id: 'sample-r2',
    title: 'Dar es Salaam beach transfer',
    reference: 'RN-MKT-2042',
    date: 'Oct 15, 2026',
    amount: 'Wallet Transfer',
    status: 'Paid & Verified',
    sample: true,
  },
]

export function ensureSeededBookings() {
  try {
    if (localStorage.getItem(SEEDED_KEY)) return
    if (!readJson(BOOKINGS_KEY, null)?.length) writeJson(BOOKINGS_KEY, SAMPLE_BOOKINGS)
    if (!readJson(RECEIPTS_KEY, null)?.length) writeJson(RECEIPTS_KEY, SAMPLE_RECEIPTS)
    localStorage.setItem(SEEDED_KEY, '1')
  } catch (e) { /* ignore */ }
}

export function getLocalBookings() {
  ensureSeededBookings()
  const rows = readJson(BOOKINGS_KEY, [])
  return Array.isArray(rows) ? rows : []
}

export function getLocalReceipts() {
  ensureSeededBookings()
  const rows = readJson(RECEIPTS_KEY, [])
  return Array.isArray(rows) ? rows : []
}

export function addLocalBooking(booking) {
  const ref = booking.reference || booking.referenceCode
  const rows = getLocalBookings().filter((r) => (r.reference || r.referenceCode) !== ref)
  const next = [{ id: booking.id || `bk-${Date.now()}`, status: 'Confirmed', ...booking }, ...rows]
  writeJson(BOOKINGS_KEY, next)
  return next
}

export function removeLocalBooking(idOrRef) {
  const next = getLocalBookings().filter((r) => r.id !== idOrRef && r.reference !== idOrRef)
  writeJson(BOOKINGS_KEY, next)
  return next
}

export function addLocalReceipt(receipt) {
  const ref = receipt.reference || receipt.referenceCode
  const rows = getLocalReceipts().filter((r) => (r.reference || r.referenceCode) !== ref)
  const next = [{ id: receipt.id || `rc-${Date.now()}`, status: 'Paid & Verified', ...receipt }, ...rows]
  writeJson(RECEIPTS_KEY, next)
  return next
}
