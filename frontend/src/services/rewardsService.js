/**
 * RewardsService — the single source of truth for points, status, wallet,
 * missions, boosts, referrals and the reward catalogue.
 *
 * The UI never computes a tier, a fee or a phone number itself: every rule is a
 * pure function here so it can be unit-tested, and the stateful operations run
 * through a swappable provider. The shipped provider is a deterministic,
 * in-memory mock (there is no rewards backend in this sandbox); a real adapter
 * can be dropped in with `setRewardsProvider(...)` without touching a component.
 */
import { feeFor as paymentFeeFor } from './paymentService'

// ---- Constants -----------------------------------------------------------

/** 1 point is worth about F10 — one display constant, used everywhere. */
export const POINT_VALUE_RWF = 10

/** Tiers are derived from LIFETIME points; spending never lowers a tier. */
export const TIERS = [
  { id: 'rookie', label: 'Rookie', min: 0 },
  { id: 'explorer', label: 'Explorer', min: 100 },
  { id: 'connector', label: 'Connector', min: 250 },
  { id: 'social', label: 'Social', min: 500 },
  { id: 'adventurer', label: 'Adventurer', min: 1000 },
  { id: 'influencer', label: 'Influencer', min: 2500 },
  { id: 'road-star', label: 'Road Star', min: 5000 },
]

export const TOPUP_MIN = 500
export const WITHDRAW_MIN = 1000
export const WITHDRAW_FEE_RATE = 0.025
export const BOOST_COST_RWF = 10000
export const BOOST_DURATION_MS = 24 * 60 * 60 * 1000
export const REFERRAL_CODE_LENGTH = 8

// ---- Pure rules ----------------------------------------------------------

/** The tier a member has reached, plus how far they are from the next one. */
export function tierForLifetimePoints(lifetimePoints = 0) {
  const lifetime = Math.max(0, Math.floor(Number(lifetimePoints) || 0))
  let index = 0
  for (let i = 0; i < TIERS.length; i += 1) {
    if (lifetime >= TIERS[i].min) index = i
  }
  const tier = TIERS[index]
  const next = TIERS[index + 1] || null
  const pointsToNext = next ? next.min - lifetime : 0
  const span = next ? next.min - tier.min : 1
  const progress = next ? Math.min(100, Math.round(((lifetime - tier.min) / span) * 100)) : 100
  return { tier, next, pointsToNext, progress }
}

export function withdrawFee(amount) {
  const value = Number(amount) || 0
  if (value <= 0) return 0
  return Math.round(value * WITHDRAW_FEE_RATE)
}

/**
 * Normalise a Rwandan mobile number to +250 7 day form. Accepts +250 7xx,
 * 07xx and 250 7xx (spaces, dashes and dots allowed). Returns null when the
 * number is not a valid Rwandan mobile. The normalised value is never logged.
 */
export function normalizeRwandaPhone(input) {
  const digits = String(input || '').replace(/[^\d+]/g, '')
  let national = null
  if (/^\+2507\d{8}$/.test(digits)) national = digits.slice(4)
  else if (/^2507\d{8}$/.test(digits)) national = digits.slice(3)
  else if (/^07\d{8}$/.test(digits)) national = digits.slice(1)
  else if (/^7\d{8}$/.test(digits)) national = digits
  if (!national || national.length !== 9) return null
  if (!/^7[2389]\d{7}$/.test(national)) return null
  return `+250${national}`
}

/** Luhn check for card numbers (used only for client-side validation). */
export function luhnValid(number) {
  const digits = String(number || '').replace(/\D/g, '')
  if (digits.length < 12) return false
  let sum = 0
  let alt = false
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = Number(digits[i])
    if (alt) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
    alt = !alt
  }
  return sum % 10 === 0
}

export function isValidReferralCode(code) {
  return new RegExp(`^[A-Z0-9]{${REFERRAL_CODE_LENGTH}}$`).test(String(code || ''))
}

/** Deterministic-but-arbitrary code generator for the mock provider. */
export function generateReferralCode(seed = 'ROADNET') {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let h = 2166136261
  const s = String(seed)
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  let out = ''
  for (let i = 0; i < REFERRAL_CODE_LENGTH; i += 1) {
    h = Math.imul(h ^ (h >>> 13), 16777619)
    out += alphabet[(h >>> 0) % alphabet.length]
  }
  return out
}

export function validateTopUp({ amount } = {}) {  const value = Number(amount)
  if (!value || Number.isNaN(value) || value <= 0) return 'Enter an amount to continue.'
  if (value < TOPUP_MIN) return `The minimum top up is F${TOPUP_MIN.toLocaleString('en-US')}.`
  return null
}

export function validateWithdraw({ amount, balance } = {}) {
  const value = Number(amount)
  if (!value || Number.isNaN(value) || value <= 0) return 'Enter an amount to continue.'
  if (value < WITHDRAW_MIN) return `The minimum withdrawal is F${WITHDRAW_MIN.toLocaleString('en-US')}.`
  const total = value + withdrawFee(value)
  if (balance != null && total > balance) return 'That is more than your available balance including the fee.'
  return null
}

// Membership pricing. Yearly is billed as 10 months (2 months free).
export const PLANS = {
  free: { id: 'free', label: 'Road Free', price: 0 },
  plus: { id: 'plus', label: 'Road Plus', price: 15000 },
  gold: { id: 'gold', label: 'Road Gold', price: 40000 },
  platinum: { id: 'platinum', label: 'Road Platinum', price: 90000 },
}

/** Price for a plan over `periods` months; 12 months bills as 10. */
export function planPrice(planId, periods = 1) {
  const plan = PLANS[planId]
  if (!plan) return null
  const months = periods === 12 ? 10 : periods
  return plan.price * months
}

/** Pro-rated credit for the unused part of a paid period. */
export function prorationCredit({ monthlyPrice = 0, daysRemaining = 0, daysInMonth = 30 } = {}) {
  const value = Number(monthlyPrice) || 0
  const days = Math.min(Math.max(Number(daysRemaining) || 0, 0), daysInMonth)
  return Math.max(0, Math.round((value / daysInMonth) * days))
}

// ---- Catalogue & missions ------------------------------------------------

export const REWARD_CATALOGUE = [
  { id: 'coffee', title: 'Coffee for two', cost: 500, category: 'Food', description: 'Two flat whites at a partner café in town.' },
  { id: 'movie', title: 'Movie night', cost: 1200, category: 'Nights out', description: 'Two tickets to a weekend screening.' },
  { id: 'hike', title: 'Weekend hike', cost: 2500, category: 'Outdoors', description: 'A guided morning hike with the community.' },
  { id: 'music', title: 'Live music pass', cost: 3200, category: 'Nights out', description: 'Entry to a live session at a partner venue.' },
  { id: 'dinner', title: 'Dinner experience', cost: 4000, category: 'Food', description: 'A curated dinner for two, drinks included.' },
  { id: 'tour', title: 'City tour', cost: 1500, category: 'Culture', description: 'A walk-through with a local guide.' },
]

export const MISSIONS = [
  { id: 'complete-profile', title: 'Complete your profile', detail: 'Add a photo, a bio and your interests.', points: 20, rule: 'profileComplete', href: '/profile' },
  { id: 'first-intro', title: 'Send your first introduction', detail: 'Reach out to someone you would like to meet.', points: 15, rule: 'introductionsSent', href: '/discover' },
  { id: 'accept-invite', title: 'Accept an invitation', detail: 'Accept a meetup or event invitation.', points: 10, rule: 'invitationsAccepted', href: '/connection' },
  { id: 'attend-event', title: 'Attend a Road Event', detail: 'Show up to a Road Event near you.', points: 20, rule: 'eventsAttended', href: '/events' },
  { id: 'first-card', title: 'Send your first Road Card', detail: 'Brighten someone’s day with a card.', points: 15, rule: 'cardsSent', href: '/rewards/cards' },
  { id: 'fund-wallet', title: 'Fund your Road Wallet', detail: 'Top up your wallet for the first time.', points: 10, rule: 'walletFunded', href: '/rewards' },
]

export const EARN_RULES = [
  { id: 'profile', label: 'Complete profile', points: 10, href: '/profile' },
  { id: 'phone', label: 'Phone verification', points: 10, href: '/verify-phone' },
  { id: 'identity', label: 'Identity verification', points: 30, href: '/profile' },
  { id: 'interaction', label: 'Meaningful interaction', points: 3, href: '/connection' },
  { id: 'match', label: 'Successful match', points: 5, href: '/matches' },
  { id: 'card', label: 'Send a Road Card', points: 10, href: '/rewards/cards' },
  { id: 'event', label: 'Attend an event', points: 20, href: '/events' },
  { id: 'friend', label: 'Bring a verified friend', points: 15, href: '/rewards' },
]

export const MILESTONES = [
  { id: 'boost', label: 'Free Boost', detail: 'A 24-hour boost on the house.', points: 100, manual: false },
  { id: 'discovery', label: '24-hour premium discovery', detail: 'Your profile leads Discover for a day.', points: 250, manual: false },
  { id: 'discount', label: 'Event discount', detail: 'A discount code for your next Road Event.', points: 500, manual: true },
  { id: 'experience', label: 'Exclusive experience', detail: 'A hand-picked experience, on us.', points: 1000, manual: true },
]

// ---- Provider ------------------------------------------------------------

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const nowIso = () => new Date().toISOString()

/**
 * In-memory rewards provider. Deterministic starting balance so tests and the
 * demo pages agree; every mutation is idempotent and appends to a ledger whose
 * sum always equals the reported balance.
 */
export class MockRewardsProvider {
  id = 'mock'

  constructor(seed = {}) {
    this.listeners = new Set()
    this.seen = new Map() // idempotencyKey -> result
    this.claimTimes = []
    this.withdrawTimes = []
    this._snapshot = null
    this._code = generateReferralCode(seed.username || seed.displayName || 'ROADNET')
    this._state = {
      points: 140,
      lifetimePoints: 640,
      wallet: 52000,
      trustScore: 62,
      referralCode: this._code,
      linkedReferral: null,
      plan: 'free',
      boostUntil: 0,
      vouchers: [],
      pointsLedger: [
        { id: 'seed-1', type: 'earned', title: 'Welcome bonus', detail: 'Joining ROAD.rw', amount: 100, balanceAfter: 100, timestamp: nowIso() },
        { id: 'seed-2', type: 'earned', title: 'Profile completed', detail: 'Photo, bio and interests', amount: 40, balanceAfter: 140, timestamp: nowIso() },
      ],
      walletLedger: [
        { id: 'seed-w1', type: 'received', title: 'Top up', detail: 'Card ····4242', amount: 52000, balanceAfter: 52000, timestamp: nowIso() },
      ],
      claims: {}, // missionId -> timestamp
      activity: { profileComplete: true, introductionsSent: 0, invitationsAccepted: 0, eventsAttended: 0, cardsSent: 0, walletFunded: true },
    }
  }

  subscribe(listener) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  emit() {
    this._snapshot = null
    for (const l of this.listeners) l()
  }

  /** Missions annotated with their real completion + claim state. */
  _missions() {
    return MISSIONS.map((m) => {
      const done = Boolean(this._state.activity[m.rule])
      const claimed = Boolean(this._state.claims[m.id])
      const state = claimed ? 'claimed' : done ? 'available' : 'locked'
      return { ...m, completed: done, claimed, state }
    })
  }

  /** Milestones annotated with reached / points-to-go and manual-claim state. */
  _milestones() {
    return MILESTONES.map((m) => {
      const reached = this._state.lifetimePoints >= m.points
      const claimed = Boolean(this._state.claims[`milestone:${m.id}`])
      return { ...m, reached, claimed, toGo: Math.max(0, m.points - this._state.lifetimePoints) }
    })
  }

  getState() {
    if (!this._snapshot) {
      const t = tierForLifetimePoints(this._state.lifetimePoints)
      const boostActive = this._state.boostUntil > Date.now()
      this._snapshot = {
        ...this._state,
        claims: { ...this._state.claims },
        activity: { ...this._state.activity },
        tier: t.tier,
        nextTier: t.next,
        pointsToNext: t.pointsToNext,
        tierProgress: t.progress,
        missions: this._missions(),
        milestones: this._milestones(),
        catalogue: REWARD_CATALOGUE,
        earnRules: EARN_RULES,
        history: [...this._state.pointsLedger].reverse(),
        boost: {
          active: boostActive,
          until: this._state.boostUntil,
          remainingMs: boostActive ? this._state.boostUntil - Date.now() : 0,
        },
        pointsValueRwf: this._state.points * POINT_VALUE_RWF,
        walletValueRwf: this._state.wallet,
      }
    }
    return this._snapshot
  }

  /** Run a mutation once per idempotency key. */
  async _once(key, fn) {
    if (key && this.seen.has(key)) return this.seen.get(key)
    const result = await fn()
    if (key) this.seen.set(key, result)
    this.emit()
    return result
  }

  _appendPointsLedger(entry) {
    const balanceAfter = this._state.points + entry.amount
    const row = { id: `pt_${Date.now()}_${Math.floor(Math.random() * 1e4)}`, balanceAfter, timestamp: nowIso(), ...entry }
    this._state.pointsLedger = [...this._state.pointsLedger, row]
    this._state.points = balanceAfter
    if (entry.amount > 0 && (entry.type === 'earned' || entry.type === 'received')) {
      this._state.lifetimePoints += entry.amount
    }
    return row
  }

  _appendWalletLedger(entry) {
    const balanceAfter = this._state.wallet + entry.amount
    const row = { id: `wl_${Date.now()}_${Math.floor(Math.random() * 1e4)}`, balanceAfter, timestamp: nowIso(), ...entry }
    this._state.walletLedger = [...this._state.walletLedger, row]
    this._state.wallet = balanceAfter
    return row
  }

  _rateLimit(bucket, limit, windowMs) {
    const now = Date.now()
    const times = (bucket === 'withdraw' ? this.withdrawTimes : this.claimTimes).filter((t) => now - t < windowMs)
    if (times.length >= limit) {
      const err = new Error('Too many requests just now. Please try again in a minute.')
      throw err
    }
    times.push(now)
    if (bucket === 'withdraw') this.withdrawTimes = times
    else this.claimTimes = times
  }

  async claimMission({ missionId, idempotencyKey } = {}) {
    await delay(300)
    return this._once(idempotencyKey, async () => {
      const mission = MISSIONS.find((m) => m.id === missionId)
      if (!mission) throw new Error('That mission is no longer available.')
      if (this._state.claims[missionId]) throw new Error('That mission is already claimed.')
      if (!this._state.activity[mission.rule]) throw new Error('Not completed yet')
      this._rateLimit('claim', 5, 60000)
      this._state.claims = { ...this._state.claims, [missionId]: nowIso() }
      this._appendPointsLedger({ type: 'earned', title: mission.title, detail: 'Mission complete', amount: mission.points })
      return { missionId, points: mission.points }
    })
  }

  async claimMilestone({ milestoneId, idempotencyKey } = {}) {
    await delay(300)
    return this._once(idempotencyKey, async () => {
      const milestone = MILESTONES.find((m) => m.id === milestoneId)
      if (!milestone) throw new Error('That milestone is no longer available.')
      const key = `milestone:${milestoneId}`
      if (this._state.claims[key]) throw new Error('That milestone is already claimed.')
      if (this._state.lifetimePoints < milestone.points) {
        throw new Error(`Need ${milestone.points - this._state.lifetimePoints} more points`)
      }
      this._state.claims = { ...this._state.claims, [key]: nowIso() }
      return { milestoneId, points: milestone.points }
    })
  }

  async redeem({ rewardId, idempotencyKey } = {}) {
    await delay(300)
    return this._once(idempotencyKey, async () => {
      const reward = REWARD_CATALOGUE.find((r) => r.id === rewardId)
      if (!reward) throw new Error('That reward is no longer available.')
      if (this._state.points < reward.cost) {
        throw new Error(`Need ${reward.cost - this._state.points} more points`)
      }
      this._appendPointsLedger({ type: 'redeemed', title: reward.title, detail: 'Reward redeemed', amount: -reward.cost })
      const voucher = {
        id: `vch_${Date.now()}`,
        code: `RD-${generateReferralCode(reward.id)}`,
        title: reward.title,
        value: reward.cost * POINT_VALUE_RWF,
        points: reward.cost,
        expiry: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'active',
      }
      this._state.vouchers = [voucher, ...this._state.vouchers]
      return { voucher }
    })
  }

  async topUp({ amount, method, idempotencyKey } = {}) {
    await delay(500)
    return this._once(idempotencyKey, async () => {
      const error = validateTopUp({ amount })
      if (error) throw new Error(error)
      const value = Number(amount)
      const fee = paymentFeeFor(value, method)
      this._appendWalletLedger({ type: 'received', title: 'Top up', detail: method ? `via ${method}` : 'Wallet top up', amount: value, fee })
      this._state.activity = { ...this._state.activity, walletFunded: true }
      return { amount: value, fee, balance: this._state.wallet }
    })
  }

  async withdraw({ amount, method, idempotencyKey } = {}) {
    await delay(500)
    return this._once(idempotencyKey, async () => {
      const error = validateWithdraw({ amount, balance: this._state.wallet })
      if (error) throw new Error(error)
      this._rateLimit('withdraw', 3, 60000)
      const value = Number(amount)
      const fee = withdrawFee(value)
      this._appendWalletLedger({ type: 'sent', title: 'Withdrawal', detail: method ? `to ${method}` : 'Wallet withdrawal', amount: -(value + fee), fee })
      return { amount: value, fee, balance: this._state.wallet }
    })
  }

  async activateBoost({ idempotencyKey } = {}) {
    await delay(300)
    return this._once(idempotencyKey, async () => {
      if (this._state.boostUntil > Date.now()) throw new Error('A boost is already active.')
      if (this._state.wallet < BOOST_COST_RWF) throw new Error('Not enough in your wallet for a boost.')
      this._appendWalletLedger({ type: 'sent', title: 'Boost', detail: '24-hour boost', amount: -BOOST_COST_RWF })
      this._state.boostUntil = Date.now() + BOOST_DURATION_MS
      return { boostUntil: this._state.boostUntil }
    })
  }

  async applyReferral({ code, idempotencyKey } = {}) {
    await delay(300)
    return this._once(idempotencyKey, async () => {
      const value = String(code || '').trim().toUpperCase()
      if (!isValidReferralCode(value)) throw new Error('That code does not look right.')
      if (value === this._state.referralCode) throw new Error('You cannot link your own code.')
      if (this._state.linkedReferral) throw new Error('A referral code is already linked.')
      this._state.linkedReferral = value
      return { linkedReferral: value }
    })
  }

  async purchasePlan({ planId, periods = 1, idempotencyKey } = {}) {
    await delay(500)
    return this._once(idempotencyKey, async () => {
      const price = planPrice(planId, periods)
      if (price == null) throw new Error('That plan is not available.')
      if (price > this._state.wallet) throw new Error(`Top up F${(price - this._state.wallet).toLocaleString('en-US')} to continue.`)
      if (price > 0) this._appendWalletLedger({ type: 'sent', title: 'Membership', detail: `${planId} · ${periods} month(s)`, amount: -price })
      this._state.plan = planId
      return { plan: planId, price }
    })
  }

  async joinHub({ hubId, idempotencyKey } = {}) {
    await delay(200)
    return this._once(idempotencyKey, async () => {
      this._appendPointsLedger({ type: 'earned', title: 'Joined a hub', detail: hubId, amount: 15 })
      return { hubId, points: 15 }
    })
  }

  async book({ kind, id, points = 0, idempotencyKey } = {}) {
    await delay(200)
    return this._once(idempotencyKey, async () => {
      if (points > 0) {
        this._appendPointsLedger({ type: 'earned', title: `Booked ${kind}`, detail: id, amount: points })
      }
      return { kind, id, points }
    })
  }
}

let activeProvider = new MockRewardsProvider()

export function setRewardsProvider(provider) {
  activeProvider = provider || new MockRewardsProvider()
  return activeProvider
}

export function getRewardsProvider() {
  return activeProvider
}

/** Thin stable facade so components import one name, not the provider. */
export const RewardsService = {
  subscribe: (cb) => activeProvider.subscribe(cb),
  getState: () => activeProvider.getState(),
  claimMission: (...a) => activeProvider.claimMission(...a),
  claimMilestone: (...a) => activeProvider.claimMilestone(...a),
  redeem: (...a) => activeProvider.redeem(...a),
  topUp: (...a) => activeProvider.topUp(...a),
  withdraw: (...a) => activeProvider.withdraw(...a),
  activateBoost: (...a) => activeProvider.activateBoost(...a),
  applyReferral: (...a) => activeProvider.applyReferral(...a),
  purchasePlan: (...a) => activeProvider.purchasePlan(...a),
  joinHub: (...a) => activeProvider.joinHub(...a),
  book: (...a) => activeProvider.book(...a),
}

export default RewardsService
