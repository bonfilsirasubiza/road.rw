import { describe, it, expect } from 'vitest'
import {
  ageFromDob,
  isExpired,
  namesMatch,
  redactId,
  mockHash,
  validateIdDocument,
  MockIdVerificationProvider,
  documentTypesFor,
} from './idVerification'

const NOW = new Date('2026-01-01T00:00:00Z')

describe('ageFromDob', () => {
  it('computes whole years and accounts for not-yet-had birthday', () => {
    expect(ageFromDob('2000-01-01', NOW)).toBe(26)
    expect(ageFromDob('2000-06-15', NOW)).toBe(25)
    expect(ageFromDob('2008-01-01', NOW)).toBe(18)
  })

  it('returns null for empty or unparseable dates', () => {
    expect(ageFromDob('', NOW)).toBe(null)
    expect(ageFromDob('not-a-date', NOW)).toBe(null)
  })
})

describe('isExpired', () => {
  it('flags past dates and clears future/absent ones', () => {
    expect(isExpired('2020-01-01', NOW)).toBe(true)
    expect(isExpired('2030-01-01', NOW)).toBe(false)
    expect(isExpired('', NOW)).toBe(false)
  })
})

describe('namesMatch', () => {
  it('matches reordered, accented, punctuation-heavy names', () => {
    expect(namesMatch('Aline Uwase', 'UWASE Aline')).toBe(true)
    expect(namesMatch('José N.', 'Jose N')).toBe(true)
    expect(namesMatch('Aline Uwase', 'Aline')).toBe(true)
  })

  it('rejects names that do not share all tokens', () => {
    expect(namesMatch('Aline Uwase', 'Aline Mukamana')).toBe(false)
    expect(namesMatch('', '')).toBe(false)
  })
})

describe('redactId / mockHash', () => {
  it('keeps only the last 4 characters', () => {
    expect(redactId('1234567890')).toBe('••••••7890')
    expect(redactId('123')).toBe('•••')
  })

  it('hashes deterministically and never equals the raw value', () => {
    expect(mockHash('1234567890')).toBe(mockHash('1234567890'))
    expect(mockHash('1234567890')).not.toBe('1234567890')
  })
})

describe('validateIdDocument', () => {
  it('passes a valid adult document', () => {
    const r = validateIdDocument({
      country: 'Kenya',
      idType: 'NATIONAL_ID',
      idNumber: '29414086',
      dob: '1995-05-01',
      expiry: '2030-01-01',
    })
    expect(r.valid).toBe(true)
    expect(r.issues).toEqual([])
    expect(r.normalized.idLast4).toBe('4086')
    expect(r.normalized.idHash).toHaveLength(8)
  })

  it('accepts a document whose number is read off the scan (no typed number)', () => {
    const r = validateIdDocument({
      country: 'Kenya',
      idType: 'NATIONAL_ID',
      dob: '1995-05-01',
    })
    expect(r.valid).toBe(true)
    expect(r.issues).toEqual([])
  })

  it('rejects under-18 applicants', () => {
    const r = validateIdDocument({
      country: 'Kenya',
      idNumber: '29414086',
      dob: '2012-05-01',
    })
    expect(r.valid).toBe(false)
    expect(r.issues.join(' ')).toMatch(/at least 18/i)
  })

  it('rejects expired documents and bad formats together', () => {
    const r = validateIdDocument({
      country: 'Rwanda',
      idNumber: '123',
      dob: '1990-01-01',
      expiry: '2019-01-01',
    })
    expect(r.valid).toBe(false)
    expect(r.issues.length).toBeGreaterThanOrEqual(2)
  })

  it('never puts the raw number into the normalized payload', () => {
    const r = validateIdDocument({ country: 'Kenya', idNumber: '29414086', dob: '1995-05-01' })
    expect(JSON.stringify(r.normalized)).not.toContain('29414086')
  })
})

describe('MockIdVerificationProvider', () => {
  it('returns PENDING for a valid document', async () => {
    const res = await MockIdVerificationProvider.verify({
      country: 'Kenya',
      idNumber: '29414086',
      dob: '1995-05-01',
    })
    expect(res.status).toBe('PENDING')
    expect(res.reference).toMatch(/^MOCK-/)
  })

  it('returns PENDING when no number was typed (the scan carries it)', async () => {
    const res = await MockIdVerificationProvider.verify({
      country: 'Kenya',
      idType: 'NATIONAL_ID',
      dob: '1995-05-01',
    })
    expect(res.status).toBe('PENDING')
  })

  it('returns REJECTED with reasons for an invalid document', async () => {
    const res = await MockIdVerificationProvider.verify({
      country: 'Kenya',
      idNumber: '0',
      dob: '2015-05-01',
    })
    expect(res.status).toBe('REJECTED')
    expect(res.reasons.length).toBeGreaterThan(0)
  })
})

describe('documentTypesFor', () => {
  it('returns a country-specific list when known, else the default set', () => {
    expect(documentTypesFor('United States').map((t) => t.value)).toContain('STATE_ID')
    expect(documentTypesFor('Nowhere').length).toBeGreaterThan(0)
  })
})
