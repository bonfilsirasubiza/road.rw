import api from './client'

/**
 * Real payment intents. Nothing here is simulated: the server talks to the
 * configured provider, prices the charge in the chosen currency at a locked
 * rate, and only a provider-confirmed intent ever produces a receipt.
 */
export const PAYMENT_PURPOSES = {
  booking: 'BOOKING',
  subscription: 'SUBSCRIPTION',
  walletTopUp: 'WALLET_TOPUP',
  experience: 'EXPERIENCE',
}

/**
 * The request body for a checkout charge.
 *
 * Send `baseAmountMinor` (RWF, the platform's base currency) rather than a
 * pre-converted amount: the server derives the charged amount in `currency` and
 * locks the rate onto the intent, so the client can never set its own price.
 */
export function bookingChargePayload({
  baseAmountMinor,
  currency,
  paymentMethod = 'CARD',
  idempotencyKey,
  description,
} = {}) {
  const body = {
    purpose: PAYMENT_PURPOSES.booking,
    currency,
    paymentMethod,
  }
  if (baseAmountMinor != null) body.baseAmountMinor = baseAmountMinor
  if (idempotencyKey) body.idempotencyKey = idempotencyKey
  if (description) body.description = description
  return body
}

export const paymentsApi = {
  createIntent: (payload) => api.post('/payments/intents', payload),
  listIntents: (params) => api.get('/payments/intents', { params }),
  getIntent: (id) => api.get(`/payments/intents/${id}`),
  confirm: (id) => api.post(`/payments/intents/${id}/confirm`),
  cancel: (id) => api.post(`/payments/intents/${id}/cancel`),
}

export default paymentsApi
