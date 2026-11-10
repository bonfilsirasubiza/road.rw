import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./client', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))

import api from './client'
import { paymentsApi, bookingChargePayload, PAYMENT_PURPOSES } from './payments'

describe('payments api', () => {
  beforeEach(() => vi.clearAllMocks())

  it('creates an intent through the payments endpoint', async () => {
    api.post.mockResolvedValue({ data: { id: 7, status: 'REQUIRES_PAYMENT_METHOD' } })
    const res = await paymentsApi.createIntent({ purpose: 'BOOKING', currency: 'USD', baseAmountMinor: 130000 })
    expect(api.post).toHaveBeenCalledWith('/payments/intents', {
      purpose: 'BOOKING', currency: 'USD', baseAmountMinor: 130000,
    })
    expect(res.data.id).toBe(7)
  })

  it('lists and confirms intents', async () => {
    api.get.mockResolvedValue({ data: { content: [] } })
    await paymentsApi.listIntents({ page: 0, size: 20 })
    expect(api.get).toHaveBeenCalledWith('/payments/intents', { params: { page: 0, size: 20 } })

    api.post.mockResolvedValue({ data: { status: 'SUCCEEDED' } })
    await paymentsApi.confirm(7)
    expect(api.post).toHaveBeenCalledWith('/payments/intents/7/confirm')
  })

  it('sends the base amount so the server prices the charge', () => {
    const body = bookingChargePayload({
      baseAmountMinor: 130000, currency: 'USD', paymentMethod: 'card', idempotencyKey: 'k1', description: 'City tour',
    })
    expect(body).toEqual({
      purpose: PAYMENT_PURPOSES.booking,
      currency: 'USD',
      paymentMethod: 'card',
      baseAmountMinor: 130000,
      idempotencyKey: 'k1',
      description: 'City tour',
    })
  })

  it('omits optional fields when they are not provided', () => {
    const body = bookingChargePayload({ baseAmountMinor: 5000, currency: 'RWF' })
    expect(body).toEqual({ purpose: 'BOOKING', currency: 'RWF', paymentMethod: 'CARD', baseAmountMinor: 5000 })
    expect('idempotencyKey' in body).toBe(false)
    expect('description' in body).toBe(false)
  })
})
