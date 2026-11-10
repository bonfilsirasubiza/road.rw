import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import IdentityStep from './IdentityStep'

vi.mock('../../services/idVerification', () => ({
  documentTypesFor: () => [
    { value: 'NATIONAL_ID', label: 'National ID card' },
    { value: 'PASSPORT', label: 'Passport' },
    { value: 'DRIVERS_LICENSE', label: "Driver's licence" },
  ],
  verifyIdentityServer: vi.fn(),
  isExpired: () => false,
}))

import { verifyIdentityServer } from '../../services/idVerification'

function renderIdentity(overrides = {}) {
  const data = {
    identityCardType: 'NATIONAL_ID',
    identityCardNumber: '1199880012345678',
    identityCardExpiry: '2030-01-01',
    identityCardDoc: { file: new File(['x'], 'id.pdf', { type: 'application/pdf' }), name: 'id.pdf', size: 100 },
    country: 'Rwanda',
    dob: '1990-01-01',
    ...overrides.data,
  }
  const update = vi.fn()
  const goNext = vi.fn()
  const goBack = vi.fn()
  return {
    ...render(
      <IdentityStep data={data} update={update} goNext={goNext} goBack={goBack} />
    ),
    update,
    goNext,
    data,
  }
}

beforeEach(() => {
  vi.resetAllMocks()
})

afterEach(() => {
  vi.restoreAllMocks()
})

function clickContinue() {
  const btn = screen.getByRole('button', { name: /Continue/i })
  fireEvent.click(btn)
}

describe('IdentityStep verification statuses', () => {
  it('allows continue on MANUAL_REVIEW', async () => {
    vi.mocked(verifyIdentityServer).mockResolvedValue({
      status: 'MANUAL_REVIEW',
      message: 'Queued for manual review.',
      lockedOut: false,
      duplicate: false,
      attemptsRemaining: 4,
    })
    const { goNext } = renderIdentity()
    clickContinue()
    await waitFor(() => expect(goNext).toHaveBeenCalled(), { timeout: 5000 })
  })

  it('blocks on REJECTED without calling goNext', async () => {
    vi.mocked(verifyIdentityServer).mockResolvedValue({
      status: 'REJECTED',
      message: 'Invalid document number.',
      reasons: ['Invalid document number.'],
      lockedOut: false,
      duplicate: false,
      attemptsRemaining: 4,
    })
    const { goNext } = renderIdentity()
    clickContinue()
    await new Promise((r) => setTimeout(r, 300))
    expect(goNext).not.toHaveBeenCalled()
  })

  it('blocks on lockout without calling goNext', async () => {
    vi.mocked(verifyIdentityServer).mockResolvedValue({
      status: 'REJECTED',
      message: 'Too many verification attempts. Please try again in 24 hours.',
      lockedOut: true,
      duplicate: false,
      attemptsRemaining: 0,
    })
    const { goNext } = renderIdentity()
    clickContinue()
    await new Promise((r) => setTimeout(r, 400))
    expect(goNext).not.toHaveBeenCalled()
  })

  it('falls back to manual review when server errors', async () => {
    vi.mocked(verifyIdentityServer).mockRejectedValue(new Error('network'))
    const { goNext } = renderIdentity()
    clickContinue()
    await waitFor(() => expect(goNext).toHaveBeenCalled(), { timeout: 5000 })
  })

  it('validates Rwanda 16-digit ID', () => {
    renderIdentity({
      data: { identityCardNumber: '1234', identityCardDoc: { file: new File(['x'], 'id.pdf', { type: 'application/pdf' }), name: 'id.pdf', size: 100 } },
    })
    clickContinue()
    const errors = screen.getAllByText(/valid Rwanda/i)
    expect(errors.length).toBeGreaterThanOrEqual(1)
  })
})
