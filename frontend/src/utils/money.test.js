import { describe, expect, it } from 'vitest'
import { formatAmount, formatMoney, BASE_CURRENCY } from './money'

// `[,\s.]?` is locale-safe: it accepts whichever grouping separator ICU picks
// for rw-RW (comma, dot, space or NBSP — `\s` covers all of them).
describe('formatMoney', () => {
  it('uses RWF as the platform base currency', () => {
    expect(BASE_CURRENCY).toBe('RWF')
  })

  it('formats whole francs with digit grouping', () => {
    expect(formatMoney(15000)).toMatch(/15[,\s.]?000/)
  })

  it('formats the daily pass price', () => {
    expect(formatMoney(1000)).toMatch(/1[,\s.]?000/)
  })

  it('renders zero for non-finite input', () => {
    expect(formatMoney(null)).toMatch(/0/)
    expect(formatMoney('abc')).toMatch(/0/)
    expect(formatMoney(undefined)).toMatch(/0/)
  })

  it('rounds to integer francs', () => {
    expect(formatMoney(1000.6)).toMatch(/1[,\s.]?001/)
  })
})

describe('formatAmount', () => {
  it('groups digits without a currency symbol', () => {
    expect(formatAmount(15000)).toBe('15,000')
  })

  it('falls back to zero for invalid input', () => {
    expect(formatAmount('x')).toBe('0')
  })
})
