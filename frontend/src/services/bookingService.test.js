import { describe, it, expect, beforeEach } from 'vitest'
import {
  BookingService,
  setBookingProvider,
  resetBookingService,
  validateBooking,
  validateStep,
  maxGuests,
  needsSlot,
  BOOKING_FLOWS,
} from './bookingService'

beforeEach(() => resetBookingService())

describe('booking flows', () => {
  it('defines a step set per trigger kind', () => {
    expect(BOOKING_FLOWS.event.steps.map((s) => s.key)).toEqual(['time', 'guests', 'details', 'confirm'])
    expect(BOOKING_FLOWS.activity.steps.map((s) => s.key)).toEqual(['time', 'guests', 'details', 'confirm'])
    expect(BOOKING_FLOWS.marketplace.steps.map((s) => s.key)).toEqual(['details', 'confirm'])
    expect(BOOKING_FLOWS.membership.steps.map((s) => s.key)).toEqual(['plan', 'confirm'])
  })
})

describe('maxGuests / needsSlot', () => {
  it('derives remaining places from capacity minus booked', () => {
    expect(maxGuests({ capacity: 120, bookedCount: 74 })).toBe(46)
    expect(maxGuests({ spotsLeft: 3 })).toBe(3)
    expect(maxGuests({})).toBeNull()
  })

  it('knows when a slot step is required', () => {
    expect(needsSlot({ slots: [{ id: 'a' }] })).toBe(true)
    expect(needsSlot({ startsAt: '2026-02-01T10:00:00Z' })).toBe(true)
    expect(needsSlot({})).toBe(false)
  })
})

describe('validateStep', () => {
  it('requires a slot only when the item offers slots', () => {
    expect(validateStep({ kind: 'activity', stepKey: 'time', item: { id: 'a1', slots: [{ id: 's1' }] }, details: {} })).toMatch(/Pick a date/)
    expect(validateStep({ kind: 'activity', stepKey: 'time', item: { id: 'a1', slots: [{ id: 's1' }] }, details: { slotId: 's1' } })).toBeNull()
  })

  it('enforces capacity on the guests step', () => {
    expect(validateStep({ kind: 'event', stepKey: 'guests', item: { id: 'e1', capacity: 10, bookedCount: 9 }, details: { guests: 5 } })).toMatch(/Only 1 place left/)
    expect(validateStep({ kind: 'event', stepKey: 'guests', item: { id: 'e1', capacity: 10, bookedCount: 9 }, details: { guests: 1 } })).toBeNull()
  })

  it('requires a name and a valid Rwandan number at details', () => {
    expect(validateStep({ kind: 'event', stepKey: 'details', item: { id: 'e1' }, details: {} })).toMatch(/full name/)
    expect(validateStep({ kind: 'event', stepKey: 'details', item: { id: 'e1' }, details: { name: 'A', phone: '123' } })).toMatch(/Rwandan/)
    expect(validateStep({ kind: 'event', stepKey: 'details', item: { id: 'e1' }, details: { name: 'A', phone: '0788123456' } })).toBeNull()
  })

  it('checks marketplace quantity against stock', () => {
    expect(validateStep({ kind: 'marketplace', stepKey: 'details', item: { id: 'm1', spotsLeft: 2 }, details: { quantity: 5 } })).toMatch(/Only 2 left/)
    expect(validateStep({ kind: 'marketplace', stepKey: 'details', item: { id: 'm1', spotsLeft: 2 }, details: { quantity: 1 } })).toBeNull()
  })

  it('requires a payment method', () => {
    expect(validateStep({ kind: 'event', stepKey: 'confirm', item: { id: 'e1' }, details: {}, method: null })).toMatch(/how you want to pay/)
  })
})

describe('validateBooking', () => {
  it('walks the flow and returns the first problem', () => {
    expect(validateBooking({ kind: 'event', item: { id: 'e1' }, details: {} })).toMatch(/Pick a date|full name/)
  })

  it('rejects a missing item', () => {
    expect(validateBooking({ kind: 'event', item: {}, details: { name: 'A', phone: '0788123456' } })).toMatch(/no longer available/)
  })
})

describe('BookingService.create', () => {
  it('mints a confirmation reference', async () => {
    const res = await BookingService.create({ kind: 'event', item: { id: 'e1', title: 'Rooftop' }, details: { name: 'A', phone: '0788123456', slotId: 's1' }, method: 'wallet' })
    expect(res.reference).toMatch(/^RN-EVE-/)
    expect(res.status).toBe('CONFIRMED')
  })

  it('is idempotent for the same key', async () => {
    const a = await BookingService.create({ kind: 'event', item: { id: 'e1' }, details: { name: 'A', phone: '0788123456', slotId: 's1' }, method: 'wallet', idempotencyKey: 'k' })
    const b = await BookingService.create({ kind: 'event', item: { id: 'e1' }, details: { name: 'A', phone: '0788123456', slotId: 's1' }, method: 'wallet', idempotencyKey: 'k' })
    expect(b.reference).toBe(a.reference)
  })

  it('throws a friendly message on invalid data', async () => {
    await expect(BookingService.create({ kind: 'event', item: { id: 'e1' }, details: { name: '', phone: '' }, method: 'wallet' })).rejects.toThrow(/full name|Pick a date/)
  })

  it('uses a custom provider when set', async () => {
    setBookingProvider({
      create: async () => ({ reference: 'CUSTOM-1', status: 'CONFIRMED' }),
    })
    const res = await BookingService.create({ kind: 'event', item: { id: 'e1' } })
    expect(res.reference).toBe('CUSTOM-1')
  })
})
