/**
 * PaymentService — the one door every money movement in Rewards goes through.
 *
 * The rest of the UI never talks to a gateway directly: it calls the active
 * provider. The shipped provider is a deterministic mock so the flows (fee
 * preview, validation, double-submit protection) are fully testable and
 * swappable for a real adapter without touching a single component.
 */

export const PAYMENT_METHODS = [
  { id: 'mobile_money', label: 'Mobile money', hint: 'MTN · Airtel', icon: 'phone' },
  { id: 'card', label: 'Card', hint: 'Visa · Mastercard', icon: 'card' },
  { id: 'bank', label: 'Bank transfer', hint: '1–2 business days', icon: 'bank' },
]

// Fee shape per method. Withdrawals are charged to the member; top-ups are
// charged on top of the amount so the wallet receives the full figure.
const FEES = {
  mobile_money: { pct: 0.01, flat: 50 },
  card: { pct: 0.029, flat: 100 },
  bank: { pct: 0, flat: 500 },
}

export const MIN_AMOUNT = 1000

const round = (n) => Math.round(n)

/** The fee for one transaction, as a pure function so it is easy to assert. */
export function feeFor(amount, method) {
  const value = Number(amount) || 0
  const rule = FEES[method]
  if (!rule || value <= 0) return 0
  return round(value * rule.pct + rule.flat)
}

/**
 * Validate an amount + method pair. Returns an error string, or null when the
 * request may proceed. Shared by every entry point so the rules cannot drift.
 */
export function validatePayment({ amount, method, availableBalance, mode = 'withdraw' } = {}) {
  const value = Number(amount)
  if (!value || Number.isNaN(value) || value <= 0) return 'Enter an amount to continue.'
  if (value < MIN_AMOUNT) return `The minimum is ${MIN_AMOUNT.toLocaleString('en-US')} RWF.`
  if (!method) return 'Choose a payment method.'
  if (mode === 'withdraw') {
    const total = value + feeFor(value, method)
    if (availableBalance != null && total > availableBalance) return 'That is more than your available balance including fees.'
  }
  return null
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

class MockPaymentProvider {
  id = 'mock'

  getMethods() {
    return PAYMENT_METHODS
  }

  getFeePreview({ amount, method, mode = 'withdraw' }) {
    const value = Number(amount) || 0
    const fee = feeFor(value, method)
    if (mode === 'withdraw') {
      return { fee, total: value + fee, net: value }
    }
    return { fee, total: value + fee, net: value }
  }

  validate(payload) {
    return validatePayment(payload)
  }

  // eslint-disable-next-line no-unused-vars
  async withdraw({ amount, method, idempotencyKey } = {}) {
    await delay(600)
    const error = validatePayment({ amount, method, mode: 'withdraw' })
    if (error) throw new Error(error)
    return { id: `wd_${Date.now()}`, amount: Number(amount), method, status: 'SUCCESS' }
  }

  // eslint-disable-next-line no-unused-vars
  async topUp({ amount, method, idempotencyKey } = {}) {
    await delay(600)
    const error = validatePayment({ amount, method, mode: 'topup' })
    if (error) throw new Error(error)
    return { id: `tu_${Date.now()}`, amount: Number(amount), method, status: 'SUCCESS' }
  }

  async redeem({ rewardId, points } = {}) {
    await delay(500)
    if (!rewardId) throw new Error('That reward is no longer available.')
    return { id: `rd_${Date.now()}`, rewardId, points: Number(points) || 0, status: 'SUCCESS' }
  }
}

let activeProvider = new MockPaymentProvider()

export function setPaymentProvider(provider) {
  activeProvider = provider || new MockPaymentProvider()
}

export function getActivePaymentProvider() {
  return activeProvider
}

export const PaymentService = {
  getMethods: (...args) => activeProvider.getMethods(...args),
  getFeePreview: (...args) => activeProvider.getFeePreview(...args),
  validate: (...args) => activeProvider.validate(...args),
  withdraw: (...args) => activeProvider.withdraw(...args),
  topUp: (...args) => activeProvider.topUp(...args),
  redeem: (...args) => activeProvider.redeem(...args),
}

export default PaymentService
