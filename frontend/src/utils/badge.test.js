import { describe, it, expect } from 'vitest'
import { formatBadge } from './badge'

describe('formatBadge', () => {
  it('hides a value of zero', () => {
    expect(formatBadge(0)).toBe('')
    expect(formatBadge(null)).toBe('')
    expect(formatBadge(undefined)).toBe('')
  })

  it('shows small counts verbatim', () => {
    expect(formatBadge(7)).toBe('7')
    expect(formatBadge(1)).toBe('1')
  })

  it('caps at 99', () => {
    expect(formatBadge(99)).toBe('99')
    expect(formatBadge(100)).toBe('99+')
    expect(formatBadge(120)).toBe('99+')
  })
})