import { describe, it, expect } from 'vitest'
import { validateIdForCountry } from './idCardValidation'

describe('validateIdForCountry', () => {
  it('accepts a well-formed Rwandan 16-digit national ID', () => {
    expect(validateIdForCountry('1199880012345678', 'Rwanda').valid).toBe(true)
  })

  it('rejects a Rwandan ID that is too short', () => {
    const r = validateIdForCountry('1234', 'Rwanda')
    expect(r.valid).toBe(false)
    expect(r.message).toMatch(/valid Rwanda/i)
  })

  it('accepts a Kenyan 7-8 digit ID', () => {
    expect(validateIdForCountry('29414086', 'Kenya').valid).toBe(true)
    expect(validateIdForCountry('1234567', 'Kenya').valid).toBe(true)
  })

  it('rejects a Kenyan ID with 9 digits', () => {
    expect(validateIdForCountry('123456789', 'Kenya').valid).toBe(false)
  })

  it('accepts a US SSN with a valid area/group/serial shape', () => {
    expect(validateIdForCountry('123-45-6789', 'United States').valid).toBe(true)
  })

  it('rejects a US SSN with an invalid area (000/666/9xx)', () => {
    expect(validateIdForCountry('000-45-6789', 'United States').valid).toBe(false)
    expect(validateIdForCountry('666-45-6789', 'United States').valid).toBe(false)
    expect(validateIdForCountry('900-45-6789', 'United States').valid).toBe(false)
  })

  it('rejects a US SSN with a repeated-digit group', () => {
    expect(validateIdForCountry('123-00-6789', 'United States').valid).toBe(false)
  })

  it('accepts a UK National Insurance number', () => {
    expect(validateIdForCountry('QQ123456C', 'United Kingdom').valid).toBe(true)
    expect(validateIdForCountry('qq123456c', 'United Kingdom').valid).toBe(true)
  })

  it('accepts South African 13-digit ID', () => {
    expect(validateIdForCountry('9202204720082', 'South Africa').valid).toBe(true)
  })

  it('normalises country-name variants for DR Congo', () => {
    expect(validateIdForCountry('1234567890', 'DR Congo').valid).toBe(true)
    expect(validateIdForCountry('1234567890', 'Congo - Kinshasa').valid).toBe(true)
  })

  it('is accent/case insensitive for country names', () => {
    expect(validateIdForCountry('AB123456', 'morocco').valid).toBe(true)
    expect(validateIdForCountry('295128910012345', 'FRANCE').valid).toBe(true)
  })

  it('falls back to a 5-50 character rule for an unknown country', () => {
    expect(validateIdForCountry('AB123', 'Atlantis').valid).toBe(true)
    expect(validateIdForCountry('AB', 'Atlantis').valid).toBe(false)
  })

  it('requires a value', () => {
    const r = validateIdForCountry('', 'Kenya')
    expect(r.valid).toBe(false)
    expect(r.message).toMatch(/enter your national id/i)
  })

  it('ignores spacing and punctuation when matching digits', () => {
    expect(validateIdForCountry('294-140-86', 'Kenya').valid).toBe(true)
    expect(validateIdForCountry('111 222 333 444 5555', 'Rwanda').valid).toBe(true)
  })
})
