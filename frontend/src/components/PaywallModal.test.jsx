import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PaywallModal, { DAILY_PRICE_RWF } from './PaywallModal'
import api from '../api/client'

vi.mock('../context/AccessContext', () => ({
  useAccess: () => ({ refresh: vi.fn() }),
}))

vi.mock('../api/client', () => ({
  default: { post: vi.fn() },
}))

beforeEach(() => {
  api.post.mockReset().mockResolvedValue({ data: { active: true } })
})

describe('PaywallModal', () => {
  it('shows the two universal billing choices with daily preselected', () => {
    render(<PaywallModal open onClose={() => {}} />)

    const daily = screen.getByTestId('paywall-option-daily')
    const monthly = screen.getByTestId('paywall-option-monthly')
    expect(daily).toHaveAttribute('aria-checked', 'true')
    expect(monthly).toHaveAttribute('aria-checked', 'false')
    // The daily pass is the spec-fixed 1,000 FRW (locale-safe grouping).
    expect(daily).toHaveTextContent(/1[,\s.]?000/)
  })

  it('switches the selected choice and CTA price to monthly', () => {
    render(<PaywallModal open onClose={() => {}} />)

    fireEvent.click(screen.getByTestId('paywall-option-monthly'))
    expect(screen.getByTestId('paywall-option-monthly')).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByTestId('paywall-cta')).toHaveTextContent(/15[,\s.]?000/)
  })

  it('buys the daily plan from the wallet with an idempotency key', async () => {
    render(<PaywallModal open onClose={() => {}} />)

    fireEvent.click(screen.getByTestId('paywall-cta'))

    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1))
    expect(api.post).toHaveBeenCalledWith('/portal/plans/purchase', expect.objectContaining({
      kind: 'daily',
      idempotencyKey: expect.any(String),
    }))
    await waitFor(() => expect(screen.getByTestId('paywall-success')).toBeInTheDocument())
  })

  it('offers Platinum only when the caller asks for it', () => {
    const { rerender } = render(<PaywallModal open onClose={() => {}} />)
    expect(screen.queryByTestId('paywall-option-platinum')).not.toBeInTheDocument()
    rerender(<PaywallModal open onClose={() => {}} includePlatinum defaultChoice="platinum" />)
    expect(screen.getByTestId('paywall-option-platinum')).toHaveAttribute('aria-checked', 'true')
  })

  it('surfaces a payment failure without leaving the form', async () => {
    api.post.mockRejectedValue({ response: { data: { message: 'Card declined' } } })
    render(<PaywallModal open onClose={() => {}} />)

    fireEvent.click(screen.getByTestId('paywall-cta'))

    await waitFor(() => expect(screen.getByTestId('paywall-error')).toHaveTextContent('Card declined'))
    expect(screen.getByTestId('paywall-cta')).toBeInTheDocument()
  })
})
