import { describe, it, expect } from 'vitest'
import {
  dayKey,
  addDays,
  upcomingDays,
  isPastDay,
  kigaliMidnightUtc,
  availableSlots,
  slotsForDay,
  dayStatus,
  isFullyBookedDay,
  formatSlotTime,
  formatDayLabel,
  slotStart,
} from './bookingDate'

// A fixed "now" so the tests never depend on the wall clock. 2026-01-31 is a
// Saturday; its evening is chosen so a 23:30 slot can be checked across the
// midnight boundary.
const NOW = new Date('2026-01-31T20:00:00.000Z') // 22:00 in Kigali (UTC+2)

describe('bookingDate — Kigali day keys', () => {
  it('reads the Kigali day, not the browser day', () => {
    // 22:30 UTC on 31 Jan is already 00:30 on 1 Feb in Kigali.
    expect(dayKey(new Date('2026-01-31T22:30:00.000Z'))).toBe('2026-02-01')
    // 21:30 UTC is 23:30 the same Kigali day.
    expect(dayKey(new Date('2026-01-31T21:30:00.000Z'))).toBe('2026-01-31')
  })

  it('treats today and tomorrow correctly', () => {
    expect(dayKey(NOW)).toBe('2026-01-31')
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
  })

  it('rolls over a month end', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01')
  })

  it('flags a past date but not today or tomorrow', () => {
    expect(isPastDay('2026-01-30', NOW)).toBe(true)
    expect(isPastDay('2026-01-31', NOW)).toBe(false)
    expect(isPastDay('2026-02-01', NOW)).toBe(false)
  })

  it('lists upcoming days starting today', () => {
    const days = upcomingDays(3, NOW)
    expect(days).toEqual(['2026-01-31', '2026-02-01', '2026-02-02'])
  })
})

describe('bookingDate — slots', () => {
  // 2026-01-31 23:30 Kigali = 21:30 UTC.
  const late = { id: 'late', startTime: '2026-01-31T21:30:00.000Z', durationMinutes: 60, locked: false }
  const past = { id: 'past', startTime: '2026-01-31T10:00:00.000Z', durationMinutes: 60, locked: false }
  const locked = { id: 'locked', startTime: '2026-02-01T09:00:00.000Z', durationMinutes: 60, locked: true }
  const tomorrow = { id: 'tomorrow', startTime: '2026-02-01T08:00:00.000Z', durationMinutes: 90, locked: false }
  const noStart = { id: 'broken', locked: false }

  it('resolves an instant regardless of shape', () => {
    expect(slotStart(late)?.toISOString()).toBe('2026-01-31T21:30:00.000Z')
    expect(slotStart(noStart)).toBeNull()
  })

  it('keeps a 23:30 slot on its own Kigali day', () => {
    expect(dayKey(slotStart(late))).toBe('2026-01-31')
    expect(formatSlotTime(late.startTime)).toBe('23:30')
  })

  it('drops past, locked and start-less slots', () => {
    const ids = availableSlots([late, past, locked, noStart], NOW).map((r) => r.slot.id)
    expect(ids).toEqual(['late'])
  })

  it('groups bookable slots by day', () => {
    const all = [late, past, locked, tomorrow]
    expect(slotsForDay(all, '2026-01-31', NOW).map((s) => s.id)).toEqual(['late'])
    expect(slotsForDay(all, '2026-02-01', NOW).map((s) => s.id)).toEqual(['tomorrow'])
  })

  it('distinguishes closed, full and open days', () => {
    const all = [late, past, locked, tomorrow]
    expect(dayStatus(all, '2026-02-05', NOW)).toBe('closed')
    expect(dayStatus(all, '2026-02-01', NOW)).toBe('open')
    // A day whose only slots are locked/past is full.
    const full = [past, { ...locked, startTime: '2026-01-31T09:00:00.000Z' }]
    expect(dayStatus(full, '2026-01-31', NOW)).toBe('full')
    expect(isFullyBookedDay(full, '2026-01-31', NOW)).toBe(true)
  })

  it('never labels a past Kigali day as bookable', () => {
    expect(dayStatus([late, tomorrow], '2026-01-30', NOW)).toBe('past')
  })

  it('formats a human day label', () => {
    expect(formatDayLabel('2026-02-01')).toBe('Sun 1 Feb')
  })

  it('anchors Kigali midnight exactly', () => {
    expect(kigaliMidnightUtc('2026-02-01').toISOString()).toBe('2026-01-31T22:00:00.000Z')
  })
})
