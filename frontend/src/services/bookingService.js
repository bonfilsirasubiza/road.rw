/**
 * BookingService — the single submit path every booking entry point shares.
 *
 * One mock provider mints a confirmation reference, validates the obvious
 * fields and de-duplicates by idempotency key, so retrying a flaky submit can
 * never create two bookings. Swap `setBookingProvider` for a real adapter and
 * every trigger (events, activities, marketplace, membership) inherits it
 * unchanged.
 *
 * Validation is split per step (`validateStep`) so a person is told exactly
 * which field to fix, on the step that owns it, instead of a generic error
 * after Continue.
 */
import { normalizeRwandaPhone } from './rewardsService'

/** How many places an item still has, or null when it is unbounded. */
export function maxGuests(item = {}) {
  const explicit = Number(item.spotsLeft ?? item.capacity ?? item.remaining)
  const booked = Number(item.bookedCount || 0)
  if (item.capacity != null && Number.isFinite(Number(item.capacity))) {
    return Math.max(0, Number(item.capacity) - booked)
  }
  if (Number.isFinite(explicit) && explicit > 0) return explicit
  return null
}

/** Does this item need the date-and-time step? */
export function needsSlot(item = {}) {
  return (Array.isArray(item.slots) && item.slots.length > 0) || Boolean(item.startsAt || item.date || item.dateIso)
}

export const BOOKING_FLOWS = {
  event: {
    kind: 'event',
    label: 'Book this event',
    steps: [
      { key: 'time', label: 'Date & Time' },
      { key: 'guests', label: 'Guests' },
      { key: 'details', label: 'Details & Pricing' },
      { key: 'confirm', label: 'Confirmation & Payment' },
    ],
    submitLabel: 'Confirm booking',
    doneTitle: 'You are booked',
    successNote: 'Download your receipt from My Bookings.',
    awards: true,
  },
  activity: {
    kind: 'activity',
    label: 'Book this experience',
    steps: [
      { key: 'time', label: 'Date & Time' },
      { key: 'guests', label: 'Guests' },
      { key: 'details', label: 'Details & Pricing' },
      { key: 'confirm', label: 'Confirmation & Payment' },
    ],
    submitLabel: 'Confirm booking',
    doneTitle: 'Booking confirmed',
    successNote: 'Download your receipt from My Bookings.',
    awards: true,
  },
  marketplace: {
    kind: 'marketplace',
    label: 'Checkout',
    steps: [
      { key: 'details', label: 'Details' },
      { key: 'confirm', label: 'Confirmation & Payment' },
    ],
    submitLabel: 'Pay now',
    doneTitle: 'Order confirmed',
    successNote: 'Your voucher is ready to present.',
    awards: false,
  },
  membership: {
    kind: 'membership',
    label: 'Upgrade your plan',
    steps: [
      { key: 'plan', label: 'Plan' },
      { key: 'confirm', label: 'Confirmation & Payment' },
    ],
    submitLabel: 'Upgrade plan',
    doneTitle: 'Plan updated',
    successNote: 'Your new benefits are active right away.',
    awards: false,
  },
}

/** Validate the fields a single step exposes. Returns the first error, or null. */
export function validateStep({ kind, stepKey, details = {}, method, item = {} } = {}) {
  if (!item.id) return 'That item is no longer available.'

  if (stepKey === 'time') {
    if (needsSlot(item) && !details.slotId) return 'Pick a date and time to continue.'
  }

  if (stepKey === 'guests') {
    const guests = Number(details.guests || 1)
    if (!Number.isFinite(guests) || guests < 1) return 'Choose at least one guest.'
    const max = maxGuests(item)
    if (max != null && guests > max) return `Only ${max} place${max === 1 ? '' : 's'} left.`
  }

  if (stepKey === 'details') {
    if (kind === 'event' || kind === 'activity') {
      if (!details.name?.trim()) return 'Add your full name.'
      if (!normalizeRwandaPhone(details.phone)) return 'Enter a valid Rwandan mobile number.'
    }
    if (kind === 'marketplace') {
      const qty = Number(details.quantity || 1)
      if (qty < 1) return 'Choose at least one.'
      if (item.spotsLeft != null && qty > item.spotsLeft) return `Only ${item.spotsLeft} left.`
    }
  }

  if (stepKey === 'confirm' && !method) return 'Choose how you want to pay.'

  return null
}

/** Whole-form validation (used by the provider as a last line of defence). */
export function validateBooking({ kind, details = {}, item = {} } = {}) {
  const flow = BOOKING_FLOWS[kind] || BOOKING_FLOWS.event
  for (const s of flow.steps) {
    const err = validateStep({ kind, stepKey: s.key, details, method: details.method, item })
    if (err) return err
  }
  return null
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms))

class MockBookingProvider {
  id = 'mock'
  constructor() {
    this.seen = new Map()
    this.seq = 1000
  }

  async create({ kind = 'event', item = {}, details = {}, method, idempotencyKey } = {}) {
    await delay(600)
    if (idempotencyKey && this.seen.has(idempotencyKey)) return this.seen.get(idempotencyKey)
    const error = validateBooking({ kind, details: { ...details, method }, item })
    if (error) throw new Error(error)
    const prefix = (BOOKING_FLOWS[kind]?.kind || kind).slice(0, 3).toUpperCase()
    const result = {
      reference: `RN-${prefix}-${++this.seq}`,
      kind,
      itemId: item.id,
      title: item.title,
      method: method || 'wallet',
      slotId: details.slotId || null,
      guests: Number(details.guests || 1),
      status: 'CONFIRMED',
    }
    if (idempotencyKey) this.seen.set(idempotencyKey, result)
    return result
  }
}

let activeProvider = new MockBookingProvider()

export function setBookingProvider(provider) {
  activeProvider = provider || new MockBookingProvider()
}

export function createRealBookingProvider(api) {
  return {
    async create(bookingData) {
      const { kind, item, details = {}, method } = bookingData
      if (kind === 'marketplace') {
        const res = await api.post(`/marketplace/${item.id}/redeem`, {
          method,
          quantity: Number(details.quantity || 1),
          notes: details.notes || undefined,
        })
        return {
          reference: res.data.redemptionId || res.data.id || `rd-${item.id}-${Date.now()}`,
          ...res.data,
        }
      }
      if (kind === 'event' || kind === 'activity') {
        const res = await api.post(`/${kind}s/${item.id}/book`, {
          slotId: details.slotId || null,
          guests: Number(details.guests || 1),
          name: details.name || undefined,
          phone: details.phone || undefined,
          notes: details.notes || undefined,
          addOns: details.addOns || undefined,
          method,
        })
        return {
          reference: res.data.bookingId || `bk-${item.id}-${Date.now()}`,
          ...res.data,
        }
      }
      if (kind === 'membership') {
        const res = await api.post('/subscription/purchase', {
          plan: details.plan || item.plan || item.tier,
          billing: item.billing || details.billing || 'monthly',
          method,
        })
        return {
          reference: res.data.subscriptionId || res.data.id || `sub-${Date.now()}`,
          ...res.data,
        }
      }
      throw new Error(`Unknown booking kind: ${kind}`)
    },
  }
}

export function resetBookingService() {
  activeProvider = new MockBookingProvider()
}

export const BookingService = {
  create: (...args) => activeProvider.create(...args),
}

export default BookingService
