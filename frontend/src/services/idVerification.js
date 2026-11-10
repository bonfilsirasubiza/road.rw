// frontend/src/services/idVerification.js
//
// Identity-document verification.
//
// IMPORTANT — what client-side checks can and cannot do:
//   Everything in this file runs in the visitor's browser. It can catch typos,
//   wrong-format numbers, under-age applicants and expired documents, but it can
//   NOT confirm that a document is genuine. A regex cannot tell a real National
//   ID from a photograph of one. Real authenticity is decided server-side by a
//   licensed verification provider — the `IdVerificationProvider` below is the
//   seam where that call belongs.
//
// Safety rules enforced here and upstream:
//   • the raw ID number is never logged and never rendered back in full;
//   • only a hash + last-4 are ever stored/reported;
//   • image EXIF (including GPS) is stripped before any upload;
//   • uploads go to a private bucket over HTTPS.

import { validateDocumentForCountry } from '../utils/idCardValidation'
import api from '../api/client'

// ── Document types per country ───────────────────────────────────────────────
// `type` is the document being presented; `country` chooses the rule set.
export const DEFAULT_DOCUMENT_TYPES = [
  { value: 'NATIONAL_ID', label: 'National ID card' },
  { value: 'PASSPORT', label: 'Passport' },
  { value: 'DRIVERS_LICENSE', label: "Driver's licence" },
]

export const DOCUMENT_TYPES_BY_COUNTRY = {
  Rwanda: [
    { value: 'NATIONAL_ID', label: 'National ID card' },
    { value: 'PASSPORT', label: 'Passport' },
    { value: 'DRIVERS_LICENSE', label: "Driver's licence" },
  ],
  Kenya: [
    { value: 'NATIONAL_ID', label: 'National ID card' },
    { value: 'PASSPORT', label: 'Passport' },
    { value: 'DRIVERS_LICENSE', label: "Driver's licence" },
  ],
  'United States': [
    { value: 'PASSPORT', label: 'Passport' },
    { value: 'DRIVERS_LICENSE', label: "Driver's licence" },
    { value: 'STATE_ID', label: 'State ID' },
  ],
  'United Kingdom': [
    { value: 'PASSPORT', label: 'Passport' },
    { value: 'DRIVERS_LICENSE', label: "Driver's licence" },
  ],
}

export function documentTypesFor(country) {
  return DOCUMENT_TYPES_BY_COUNTRY[country] || DEFAULT_DOCUMENT_TYPES
}

// ── Small pure helpers (unit-tested) ─────────────────────────────────────────

/** Age in whole years from an ISO `yyyy-mm-dd` date, or null if unparseable. */
export function ageFromDob(dob, now = new Date()) {
  if (!dob) return null
  const d = new Date(dob)
  if (Number.isNaN(d.getTime())) return null
  let age = now.getFullYear() - d.getFullYear()
  const m = now.getMonth() - d.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age -= 1
  return age
}

export function isExpired(expiry, now = new Date()) {
  if (!expiry) return false
  const d = new Date(expiry)
  if (Number.isNaN(d.getTime())) return false
  return d.getTime() < now.getTime()
}

/** Normalise a person name for fuzzy comparison (accent/case/punctuation-free). */
export function normalizeName(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Fuzzy name match between what the member typed and what the document says.
 * Accepts reordering and a missing middle name; requires that every token of the
 * shorter name appears in the longer one (order-independent).
 */
export function namesMatch(a, b) {
  const na = normalizeName(a)
  const nb = normalizeName(b)
  if (!na || !nb) return false
  const [shortTokens, longSet] =
    na.length <= nb.length
      ? [na.split(' '), new Set(nb.split(' '))]
      : [nb.split(' '), new Set(na.split(' '))]
  return shortTokens.every((tok) => longSet.has(tok))
}

/** Redact an ID number to its last 4 characters for display/storage. */
export function redactId(value) {
  const s = String(value || '')
  if (s.length <= 4) return '•'.repeat(s.length)
  return `${'•'.repeat(Math.max(0, s.length - 4))}${s.slice(-4)}`
}

/** Non-cryptographic stable hash for the mock bucket key (NOT for security). */
export function mockHash(value) {
  let h = 2166136261
  const s = String(value || '')
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

// ── Client-side document validation ──────────────────────────────────────────

/**
 * Runs every *client-side* check and returns a normalised result.
 * @returns {{ valid: boolean, issues: string[], normalized: object }}
 */
export function validateIdDocument({ country, idType, idNumber, fullName, dob, expiry } = {}) {
  const issues = []

  // The document number is read off the uploaded scan and verified server-side,
  // so only run the format check when a number was actually captured on the form.
  if (idNumber && String(idNumber).trim()) {
    const format = validateDocumentForCountry(idNumber, country, idType)
    if (!format.valid) issues.push(format.message)
  }

  const age = ageFromDob(dob)
  if (age === null) issues.push('Add your date of birth so we can confirm your age.')
  else if (age < 18) issues.push('You must be at least 18 to join ROAD.rw.')

  if (expiry && isExpired(expiry)) issues.push('This document looks expired. Use a current one.')

  return {
    valid: issues.length === 0,
    issues,
    normalized: {
      country: country || '',
      idType: idType || 'NATIONAL_ID',
      fullName: String(fullName || '').trim(),
      dob: dob || '',
      expiry: expiry || '',
      // Never carry the raw number past this boundary.
      idLast4: String(idNumber || '').slice(-4),
      idHash: mockHash(String(idNumber || '')),
    },
  }
}

// ── Provider interface + mock adapter ────────────────────────────────────────

/**
 * @typedef {Object} IdVerificationResult
 * @property {'PENDING'|'VERIFIED'|'REJECTED'} status
 * @property {string} [reference]   provider reference for support
 * @property {string[]} [reasons]   human-readable rejection reasons
 */

/**
 * Contract every verification backend must satisfy. Swap `MockIdVerificationProvider`
 * for a real server-backed one (Stripe Identity, Onfido, Persona, …) without
 * touching the UI.
 *
 * @typedef {Object} IdVerificationProvider
 * @property {(input: object) => Promise<IdVerificationResult>} verify
 */

/** @type {IdVerificationProvider} */
export const MockIdVerificationProvider = {
  /**
   * Deterministic mock: valid documents come back PENDING (a human/provider
   * still has to confirm), malformed or contradictory input is REJECTED with
   * friendly reasons. No network, no storage of the raw number.
   */
  async verify(input = {}) {
    const { valid, issues, normalized } = validateIdDocument(input)
    if (!valid) return { status: 'REJECTED', reasons: issues }
    // Simulate provider latency.
    await new Promise((r) => setTimeout(r, 350))
    return {
      status: 'PENDING',
      reference: `MOCK-${normalized.idHash.slice(0, 8).toUpperCase()}`,
    }
  },
}

/**
 * Server-backed identity verification. Calls POST /api/me/identity-verification
 * which enforces the 5-attempt lockout, duplicate-document detection, and falls
 * back to manual_review when OCR is unavailable. Never fakes a pass.
 */
export async function verifyIdentityServer(input = {}) {
  const { country, idType, idNumber, expiry, dob } = input
  const res = await api.post('/api/me/identity-verification', {
    idNumber,
    idType,
    country,
    expiry,
    dob,
  })
  return res.data
}

// A single place to choose the active provider (mock by default).
let activeProvider = MockIdVerificationProvider

export function setIdVerificationProvider(provider) {
  activeProvider = provider || MockIdVerificationProvider
}

export function getActiveVerificationProvider() {
  return activeProvider
}

/** Convenience wrapper the UI calls. */
export function verifyIdentity(input) {
  return activeProvider.verify(input)
}

/* ── Image privacy helpers ─────────────────────────────────────────────────── */

/**
 * Strip EXIF (including GPS) by re-encoding the image through a canvas. Returns
 * a clean Blob. A no-op for non-image files (e.g. PDF), which must be sanitised
 * server-side before storage.
 */
export async function stripExif(file) {
  if (!file || !file.type?.startsWith('image/')) return file
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  canvas.getContext('2d').drawImage(bitmap, 0, 0)
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob || file), 'image/jpeg', 0.92)
  })
}

export default {
  documentTypesFor,
  validateIdDocument,
  verifyIdentity,
  getActiveVerificationProvider,
  setIdVerificationProvider,
  ageFromDob,
  isExpired,
  namesMatch,
  redactId,
  stripExif,
}
