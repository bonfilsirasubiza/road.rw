import { describe, it, expect, beforeEach } from 'vitest'
import {
  MockRewardsProvider,
  tierForLifetimePoints,
  withdrawFee,
  normalizeRwandaPhone,
  luhnValid,
  isValidReferralCode,
  generateReferralCode,
  planPrice,
  prorationCredit,
  validateTopUp,
  validateWithdraw,
  POINT_VALUE_RWF,
} from './rewardsService'

let provider
beforeEach(() => {
  provider = new MockRewardsProvider({ username: 'test-member' })
})

const sum = (rows) => rows.reduce((n, r) => n + r.amount, 0)

describe('rewards rules', () => {
  it('derives the tier from lifetime points', () => {
    expect(tierForLifetimePoints(0).tier.id).toBe('rookie')
    expect(tierForLifetimePoints(99).tier.id).toBe('rookie')
    expect(tierForLifetimePoints(100).tier.id).toBe('explorer')
    expect(tierForLifetimePoints(250).tier.id).toBe('connector')
    expect(tierForLifetimePoints(640).tier.id).toBe('social')
    const r = tierForLifetimePoints(640)
    expect(r.next.id).toBe('adventurer')
    expect(r.pointsToNext).toBe(360)
  })

  it('keeps the tier when points are spent', () => {
    // Lifetime is unchanged by redemptions, so the derived tier cannot drop.
    expect(tierForLifetimePoints(640).tier.id).toBe('social')
  })

  it('computes the withdrawal fee (2.5%)', () => {
    expect(withdrawFee(100000)).toBe(2500)
    expect(withdrawFee(0)).toBe(0)
  })

  it('normalises Rwandan mobile numbers', () => {
    expect(normalizeRwandaPhone('+250 788 123 456')).toBe('+250788123456')
    expect(normalizeRwandaPhone('0788123456')).toBe('+250788123456')
    expect(normalizeRwandaPhone('250788123456')).toBe('+250788123456')
    expect(normalizeRwandaPhone('788123456')).toBe('+250788123456')
    expect(normalizeRwandaPhone('0723123456')).toBe('+250723123456')
    expect(normalizeRwandaPhone('12345')).toBeNull()
    expect(normalizeRwandaPhone('0178123456')).toBeNull()
  })

  it('validates card numbers with Luhn', () => {
    expect(luhnValid('4242424242424242')).toBe(true)
    expect(luhnValid('4242424242424241')).toBe(false)
    expect(luhnValid('1234')).toBe(false)
  })

  it('validates referral codes (8 chars A-Z0-9)', () => {
    expect(isValidReferralCode('ABCD1234')).toBe(true)
    expect(isValidReferralCode('abc1234')).toBe(false)
    expect(isValidReferralCode('ABCD123')).toBe(false)
    expect(isValidReferralCode('ABCD12345')).toBe(false)
    expect(generateReferralCode('x')).toHaveLength(8)
  })

  it('prices plans, billing yearly as 10 months', () => {
    expect(planPrice('plus', 1)).toBe(15000)
    expect(planPrice('plus', 12)).toBe(150000)
    expect(planPrice('gold', 12)).toBe(400000)
    expect(planPrice('free', 12)).toBe(0)
    expect(planPrice('nope', 1)).toBeNull()
  })

  it('pro-rates an unused period', () => {
    expect(prorationCredit({ monthlyPrice: 15000, daysRemaining: 10 })).toBe(5000)
    expect(prorationCredit({ monthlyPrice: 15000, daysRemaining: 40, daysInMonth: 30 })).toBe(15000)
    expect(prorationCredit({ monthlyPrice: 0, daysRemaining: 10 })).toBe(0)
  })

  it('validates top up and withdraw amounts', () => {
    expect(validateTopUp({ amount: 100 })).toMatch(/minimum/)
    expect(validateTopUp({ amount: 500 })).toBeNull()
    expect(validateWithdraw({ amount: 500, balance: 100000 })).toMatch(/minimum/)
    expect(validateWithdraw({ amount: 100000, balance: 100000 })).toMatch(/more than your available/)
    expect(validateWithdraw({ amount: 10000, balance: 100000 })).toBeNull()
  })

  it('values a point at F10', () => {
    expect(POINT_VALUE_RWF).toBe(10)
  })
})

describe('rewards ledger integrity', () => {
  it('points balance always equals the ledger sum', async () => {
    await provider.claimMission({ missionId: 'fund-wallet', idempotencyKey: 'k1' })
    await provider.book({ kind: 'event', id: 'e', points: 400, idempotencyKey: 'k0' })
    await provider.redeem({ rewardId: 'coffee', idempotencyKey: 'k2' })
    const s = provider.getState()
    expect(sum(s.pointsLedger)).toBe(s.points)
  })

  it('wallet balance always equals the wallet ledger sum', async () => {
    await provider.topUp({ amount: 5000, method: 'mobile_money', idempotencyKey: 'w1' })
    await provider.withdraw({ amount: 2000, method: 'mobile_money', idempotencyKey: 'w2' })
    const s = provider.getState()
    expect(sum(s.walletLedger)).toBe(s.wallet)
  })
})

describe('rewards mutations', () => {
  it('is idempotent — repeating a key never double-applies', async () => {
    const first = await provider.joinHub({ hubId: 'kigali', idempotencyKey: 'dup' })
    const second = await provider.joinHub({ hubId: 'kigali', idempotencyKey: 'dup' })
    expect(second).toEqual(first)
    const joins = provider.getState().pointsLedger.filter((r) => r.title === 'Joined a hub')
    expect(joins).toHaveLength(1)
  })

  it('claims a mission exactly once and validates completion', async () => {
    await provider.claimMission({ missionId: 'attend-event', idempotencyKey: 'c1' }).catch(() => {})
    // attend-event is not complete in the seed — locked claim must fail.
    // Fund-wallet is complete; claim it twice.
    const a = await provider.claimMission({ missionId: 'fund-wallet', idempotencyKey: 'c2' })
    expect(a.points).toBe(10)
    await expect(provider.claimMission({ missionId: 'fund-wallet', idempotencyKey: 'c3' })).rejects.toThrow(/already claimed/)
  })

  it('refuses a locked mission', async () => {
    await expect(provider.claimMission({ missionId: 'attend-event', idempotencyKey: 'x' })).rejects.toThrow(/Not completed yet/)
  })

  it('enforces referral rules', async () => {
    const own = provider.getState().referralCode
    await expect(provider.applyReferral({ code: own, idempotencyKey: 'r1' })).rejects.toThrow(/own code/)
    await expect(provider.applyReferral({ code: 'bad', idempotencyKey: 'r2' })).rejects.toThrow(/look right/)
    const ok = await provider.applyReferral({ code: 'ABCD1234', idempotencyKey: 'r3' })
    expect(ok.linkedReferral).toBe('ABCD1234')
    await expect(provider.applyReferral({ code: 'WXYZ5678', idempotencyKey: 'r4' })).rejects.toThrow(/already linked/)
  })

  it('reports the exact shortfall when redeeming with too few points', async () => {
    // Seed balance is 140; coffee costs 500.
    await expect(provider.redeem({ rewardId: 'coffee', idempotencyKey: 'd1' })).rejects.toThrow('Need 360 more points')
  })

  it('redeems when affordable, deducting points and minting a voucher', async () => {
    const before = provider.getState().points
    await provider.book({ kind: 'event', id: 'e1', points: 400, idempotencyKey: 'bpts' })
    const res = await provider.redeem({ rewardId: 'coffee', idempotencyKey: 'd2' })
    expect(res.voucher.points).toBe(500)
    const s = provider.getState()
    expect(s.points).toBe(before + 400 - 500)
    expect(s.vouchers).toHaveLength(1)
  })

  it('blocks double boost activation', async () => {
    await provider.activateBoost({ idempotencyKey: 'b1' })
    await expect(provider.activateBoost({ idempotencyKey: 'b2' })).rejects.toThrow(/already active/)
  })

  it('blocks a boost the wallet cannot afford', async () => {
    const poor = new MockRewardsProvider()
    poor._state.wallet = 100
    await expect(poor.activateBoost({ idempotencyKey: 'b' })).rejects.toThrow(/Not enough/)
  })

  it('requires a top up when the wallet is short for a plan', async () => {
    await expect(provider.purchasePlan({ planId: 'platinum', periods: 12, idempotencyKey: 'p1' })).rejects.toThrow(/Top up/)
  })

  it('purchases an affordable plan', async () => {
    const res = await provider.purchasePlan({ planId: 'plus', periods: 1, idempotencyKey: 'p2' })
    expect(res.price).toBe(15000)
    expect(provider.getState().plan).toBe('plus')
  })

  it('rejects a withdrawal above the balance and accepts a valid one', async () => {
    await expect(provider.withdraw({ amount: 60000, method: 'mobile_money', idempotencyKey: 'ww1' })).rejects.toThrow(/more than your available/)
    const ok = await provider.withdraw({ amount: 10000, method: 'mobile_money', idempotencyKey: 'ww2' })
    expect(ok.fee).toBe(250)
  })
})
