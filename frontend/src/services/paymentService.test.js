import { describe, it, expect } from 'vitest'
import {
  feeFor,
  validatePayment,
  PaymentService,
  MIN_AMOUNT,
  setPaymentProvider,
  getActivePaymentProvider,
} from './paymentService'

describe('paymentService', () => {
  describe('feeFor', () => {
    it('charges pct + flat per method', () => {
      expect(feeFor(5000, 'mobile_money')).toBe(100) // 0.01*5000 + 50
      expect(feeFor(5000, 'card')).toBe(245) // 0.029*5000 + 100
      expect(feeFor(5000, 'bank')).toBe(500) // 0 + 500
    })

    it('returns 0 for an unknown method or a non-positive amount', () => {
      expect(feeFor(5000, 'crypto')).toBe(0)
      expect(feeFor(0, 'card')).toBe(0)
      expect(feeFor(-5, 'card')).toBe(0)
    })
  })

  describe('validatePayment', () => {
    it('rejects empty, non-numeric and below-minimum amounts', () => {
      expect(validatePayment({ amount: '', method: 'card' })).toMatch(/Enter an amount/)
      expect(validatePayment({ amount: 'abc', method: 'card' })).toMatch(/Enter an amount/)
      expect(validatePayment({ amount: 500, method: 'card' })).toMatch(
        new RegExp(MIN_AMOUNT.toLocaleString('en-US')),
      )
    })

    it('requires a method', () => {
      expect(validatePayment({ amount: 5000 })).toMatch(/payment method/i)
    })

    it('checks the balance including fees on a withdrawal', () => {
      // card total = 5000 + 245 = 5245 which exceeds a 5000 balance.
      expect(validatePayment({ amount: 5000, method: 'card', availableBalance: 5000 })).toMatch(
        /available balance/i,
      )
      expect(validatePayment({ amount: 5000, method: 'card', availableBalance: 6000 })).toBeNull()
    })

    it('ignores the balance on a top-up', () => {
      expect(
        validatePayment({ amount: 5000, method: 'card', availableBalance: 100, mode: 'topup' }),
      ).toBeNull()
    })

    it('passes a valid withdrawal', () => {
      expect(
        validatePayment({ amount: 5000, method: 'mobile_money', availableBalance: 10000 }),
      ).toBeNull()
    })
  })

  describe('getFeePreview', () => {
    it('reports the fee, total and net', () => {
      expect(PaymentService.getFeePreview({ amount: 5000, method: 'card' })).toEqual({
        fee: 245,
        total: 5245,
        net: 5000,
      })
    })
  })

  describe('withdraw / topUp / redeem (mock provider)', () => {
    it('resolves a valid withdrawal', async () => {
      const res = await PaymentService.withdraw({ amount: 5000, method: 'mobile_money' })
      expect(res).toMatchObject({ amount: 5000, method: 'mobile_money', status: 'SUCCESS' })
      expect(res.id).toMatch(/^wd_/)
    })

    it('rejects an invalid withdrawal', async () => {
      await expect(PaymentService.withdraw({ amount: 100, method: 'card' })).rejects.toThrow(
        /minimum/i,
      )
    })

    it('resolves a valid top-up', async () => {
      const res = await PaymentService.topUp({ amount: 2000, method: 'bank' })
      expect(res).toMatchObject({ amount: 2000, method: 'bank', status: 'SUCCESS' })
    })

    it('rejects a redemption without a reward id', async () => {
      await expect(PaymentService.redeem({})).rejects.toThrow(/no longer available/i)
    })
  })

  describe('provider swap', () => {
    it('routes calls to the active provider and can be reset', async () => {
      const custom = {
        id: 'custom',
        getMethods: () => [{ id: 'x' }],
        getFeePreview: () => ({ fee: 1, total: 2, net: 1 }),
        validate: () => null,
        withdraw: async () => ({ id: 'custom-withdraw' }),
        topUp: async () => ({ id: 'custom-topup' }),
        redeem: async () => ({ id: 'custom-redeem' }),
      }
      setPaymentProvider(custom)
      expect(PaymentService.getMethods()).toEqual([{ id: 'x' }])
      expect(await PaymentService.withdraw({ amount: 5000, method: 'card' })).toEqual({
        id: 'custom-withdraw',
      })
      setPaymentProvider(null)
      expect(getActivePaymentProvider().id).toBe('mock')
    })
  })
})
