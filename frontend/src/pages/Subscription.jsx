import { useState, useEffect, useCallback, Fragment } from 'react'
import { createPortal } from 'react-dom'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import Reveal, { RevealGroup } from '../components/motion/Reveal'
import Drawer from '../components/Drawer'
import BookingModal from '../components/booking/BookingModal'
import { setBookingProvider, createRealBookingProvider } from '../services/bookingService'
import { Crown, Check, Sparkles, X, Zap, Star, Wallet, ShieldCheck, Gift, Minus, ChevronDown, ArrowRight, Info, Layers, Calendar } from 'lucide-react'
import { formatMoney } from '../utils/money'
import PaywallModal from '../components/PaywallModal'

const fmtRwf = (v) => `₣${Number(v || 0).toLocaleString('en-US')}`

const TIER_ORDER = ['FREE', 'PLUS', 'GOLD', 'PLATINUM']

// Yearly billing is billed for 10 months — the classic "2 months free" framing.
const YEARLY_MONTHS = 10
const yearlyPrice = (monthly) => Math.round((Number(monthly) || 0) * YEARLY_MONTHS)
const SAVINGS_LABEL = 'Save 2 months'

// Each tier carries its own visual identity so the four cards read as a
// progression rather than four copies of the same box. `highlight` is the
// recommended plan; `accent` drives icon tile, top rule and badge tint.
const TIER_META = {
  FREE: { Icon: Sparkles, price: 0, priceLabel: 'Free', highlight: false, accent: 'slate', blurb: 'Meet the community and get a feel for the road.' },
  PLUS: { Icon: Zap, price: 15000, priceLabel: '15,000', highlight: true, accent: 'rose', blurb: 'More freedom to connect, send and be seen.' },
  GOLD: { Icon: Star, price: 40000, priceLabel: '40,000', highlight: false, accent: 'amber', blurb: 'Stand out with badges and premium reach.' },
  PLATINUM: { Icon: Crown, price: 90000, priceLabel: '90,000', highlight: false, accent: 'stone', blurb: 'The full ROAD.rw experience, without limits.' },
}

const ACCENT_TILES = {
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
  rose: 'bg-red-50 text-red-600 ring-red-200',
  amber: 'bg-amber-50 text-amber-600 ring-amber-200',
  stone: 'bg-stone-100 text-stone-700 ring-stone-300',
}

const ACCENT_BADGES = {
  slate: 'bg-slate-100 text-slate-600 ring-slate-300',
  rose: 'bg-red-50 text-red-700 ring-red-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  stone: 'bg-stone-100 text-stone-800 ring-stone-300',
}

const ACCENT_RULES = {
  slate: 'from-slate-300 to-slate-400',
  rose: 'from-red-400 to-rose-500',
  amber: 'from-amber-400 to-amber-500',
  stone: 'from-stone-500 to-stone-800',
}

const FALLBACK_SERVICES = {
  FREE: ['Basic matching', '10 likes / day', 'Standard events', '1 purchased Boost / week'],
  PLUS: ['Wallet-covered · 15,000 RWF', 'Unlimited daily likes', 'Premium card catalogue', '2 purchased Boosts / week', 'Priority visibility'],
  GOLD: ['Wallet-covered · 40,000 RWF', 'Unlimited daily likes', 'Premium card catalogue', '4 purchased Boosts / week', 'Generous & Wealth badges'],
  PLATINUM: ['Wallet-covered · 90,000 RWF', 'Unlimited daily likes', 'Premium card catalogue', 'Unlimited purchased Boosts', 'Highest priority visibility'],
}

const ACCESS_FEATURES = [
  { key: 'basicMatching', label: 'Basic matching' },
  { key: 'unlimitedLikes', label: 'Unlimited likes — no daily cap' },
  { key: 'dailyLikeLimit', label: 'Daily like limit' },
  { key: 'messagingVerifiedOnly', label: 'Message verified members first' },
  { key: 'cardAccess', label: 'Road Card gifting' },
  { key: 'premiumCards', label: 'Premium collectible cards' },
  { key: 'rewinds', label: 'Rewinds on Discover' },
  { key: 'passport', label: 'Passport / travel mode' },
  { key: 'picturesVideo', label: 'Pictures & video gallery' },
  { key: 'premiumEvents', label: 'Premium event access' },
  { key: 'vipExperiences', label: 'VIP experiences' },
  { key: 'generousWealthBadges', label: 'Generous & Wealth badges' },
]

export default function Subscription() {
  const { refreshUser } = useAuth()
  const [plans, setPlans] = useState([])
  const [access, setAccess] = useState({ walletBalance: 0, roadStatus: '', boosts: { allowancePerWeek: 0 } })
  const [current, setCurrent] = useState(null)
  const [catalog, setCatalog] = useState({ services: [], categories: [] })
  const [loading, setLoading] = useState(true)
  const [expandedTiers, setExpandedTiers] = useState({})
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [billing, setBilling] = useState('monthly')
  const [compareOpen, setCompareOpen] = useState(false)
  const [bookingPlan, setBookingPlan] = useState(null)
  const [dailyPaywallOpen, setDailyPaywallOpen] = useState(false)
  // The shared BookingModal owns the upgrade checkout; point it at the real
  // subscription purchase endpoint while this page owns the flow.
  useEffect(() => {
    setBookingProvider(createRealBookingProvider(api))
    return () => setBookingProvider(null)
  }, [])

  const load = useCallback(() => {
    setLoading(true)
    Promise.all([
      api.get('/subscription'),
      api.get('/subscription/plans'),
      api.get('/subscription/access'),
      api.get('/subscription/services'),
      // /subscription/access has no wallet field, so the page used to render a
      // hardcoded 0. /me/access is the endpoint that actually carries it.
      api.get('/me/access'),
    ])
      .then(([cur, pl, ax, sv, me]) => {
        setCurrent(cur.data?.plan || 'FREE')
        setPlans(pl.data || [])
        setAccess({ ...ax.data, walletBalance: me.data?.walletBalance ?? ax.data?.walletBalance })
        setCatalog({ services: sv.data?.services || [], categories: sv.data?.categories || [] })
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load subscription.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  const requestPlan = (key) => {
    if (!key || key === 'FREE' || key === current) return
    setError(null)
    setSuccess(null)
    const meta = TIER_META[key]
    const p = plans.find((x) => x.tier === key)
    setBookingPlan({
      id: key,
      title: p?.name || `Road ${key}`,
      plan: key,
      billing,
      priceRwf: billing === 'yearly' ? yearlyPrice(meta?.price) : meta?.price,
      currency: 'RWF',
    })
  }

  const [roadManagerModal, setRoadManagerModal] = useState(false)

  const onUpgradeConfirmed = (res) => {
    const plan = res?.plan || bookingPlan?.plan
    if (plan) setCurrent(plan)
    // The purchase response is not the /subscription/access payload, so trusting
    // it wiped the wallet balance and road status on screen. Re-read the
    // authoritative access row, and refresh the session copy of the member so
    // tier-aware UI (upgrade prompts, announcements) sees the new plan.
    refreshUser().catch(() => {})
    api.get('/me/access').then((r) => setAccess((a) => ({ ...a, walletBalance: r.data?.walletBalance }))).catch(() => {})
    setSuccess(`You are now on ${plan}. Enjoy the open road.`)
    setBookingPlan(null)
    // When upgrading to Platinum, ask if they want to become Road Manager
    if (plan === 'PLATINUM') {
      setRoadManagerModal(true)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
        <p className="text-sm text-slate-400">Loading plans...</p>
      </div>
    )
  }

  const featureValue = (key) => {
    const f = access?.features
    if (!f) return null
    if (key === 'dailyLikeLimit') return f.dailyLikeLimit > 0 ? `${f.dailyLikeLimit} likes / day` : 'Unlimited'
    const v = f[key]
    if (typeof v === 'boolean') return v
    if (typeof v === 'number') return v > 0 ? `${v} prioritised` : 'Not included'
    return v
  }

  return (
    <div className="relative isolate min-h-full bg-white">
      <div className="relative">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <Reveal dir="none" tone="soft" className="mx-auto max-w-5xl px-4 pb-2 pt-16 text-center sm:px-6 sm:pt-20 lg:pt-24">
          <span className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-red-700 ring-1 ring-red-200">
            <Crown className="h-3 w-3" /> Subscription
          </span>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
            The door opens with a plan,{' '}
            <span className="bg-accent-gradient bg-clip-text text-transparent">your status defines the room</span>
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-500">
            {current && current !== 'FREE'
              ? `You are on the ${current} plan.`
              : 'Road Wallet-covered plans. Free gives you a taste — Plus, Gold and Platinum open premium experiences.'}
          </p>

          {/* Monthly / yearly toggle */}
          <div className="mt-6 flex flex-col items-center gap-2">
            <div className="inline-flex items-center rounded-full bg-slate-100 p-1" role="group" aria-label="Billing period">
              {[{ key: 'monthly', label: 'Monthly' }, { key: 'yearly', label: 'Yearly' }].map((b) => (
                <button
                  key={b.key}
                  type="button"
                  data-testid={`billing-${b.key}`}
                  aria-pressed={billing === b.key}
                  onClick={() => setBilling(b.key)}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                    billing === b.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <Gift className="h-3.5 w-3.5" /> {SAVINGS_LABEL} on yearly billing
            </span>
            {/* Daily‑pass CTA */}
            <button
              type="button"
              onClick={() => setDailyPaywallOpen(true)}
              data-testid="daily-pass-cta"
className="mt-2 inline-flex items-center gap-2 rounded-full bg-accent-gradient px-4 py-2.5 text-sm font-semibold text-white shadow-primary/25 hover:shadow-primary/40"
            >
              <Calendar className="h-4 w-4" /> Daily pass – 1,000 FRW
            </button>
          </div>

          {access && (
            <RevealGroup className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1.5 font-semibold text-emerald-700 ring-1 ring-emerald-200">
                <Wallet className="h-3.5 w-3.5" /> Wallet {fmtRwf(access.walletBalance)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 ring-1 ring-slate-200">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" /> {access.roadStatus} status
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 ring-1 ring-slate-200">
                <Gift className="h-3.5 w-3.5 text-primary" /> {access.boosts.allowancePerWeek > 0 ? `${access.boosts.allowancePerWeek} purchased boost/wk` : 'unlimited purchased boosts'}
              </span>
            </RevealGroup>
          )}

          <div className="mt-7 flex flex-col items-center gap-2">
            <div className="inline-flex items-center rounded-full bg-white p-1 ring-1 ring-slate-200" data-testid="billing-toggle" role="tablist" aria-label="Billing period">
              <button
                type="button"
                role="tab"
                aria-selected={billing === 'monthly'}
                onClick={() => setBilling('monthly')}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${billing === 'monthly' ? 'bg-[#E11D2E] text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Monthly
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={billing === 'yearly'}
                onClick={() => setBilling('yearly')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${billing === 'yearly' ? 'bg-[#E11D2E] text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Yearly
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${billing === 'yearly' ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700'}`}>{SAVINGS_LABEL}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              data-testid="compare-plans"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 underline-offset-2 transition hover:text-slate-800 hover:underline"
            >
              <Layers className="h-3.5 w-3.5" /> Compare every plan
            </button>
          </div>
        </Reveal>
      </section>

      </div>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {error && (
          <div className="mb-6 flex items-center justify-between rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-red-200">
            <span className="flex items-center gap-2"><X className="h-4 w-4" /> {error}</span>
            <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">✕</button>
          </div>
        )}
        {success && (
          <div className="mb-6 flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 ring-1 ring-emerald-200">
            <Check className="h-4 w-4" /> {success}
          </div>
        )}

        {/* Plan cards — two per row, compact by default with a features expander */}
        <RevealGroup className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4" data-testid="plan-cards">
          {TIER_ORDER.map((key) => {
            const meta = TIER_META[key]
            const p = plans.find((x) => x.tier === key)
            const name = p?.name || `Road ${key}`
            const isCurrent = current === key
            const Icon = meta.Icon
            const expanded = !!expandedTiers[key]
            const services = (Array.isArray(p?.services) && p.services.length) ? p.services : (FALLBACK_SERVICES[key] || [])
            const shownPrice = meta.price <= 0 ? 'Free' : billing === 'yearly' ? yearlyPrice(meta.price).toLocaleString('en-US') : meta.priceLabel
            return (
              <article
                key={key}
                data-testid={`plan-${key}`}
                className={`group relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm border transition duration-300 hover:-translate-y-1 hover:shadow-xl ${
                  meta.highlight
                    ? 'border-red-500 ring-1 ring-red-500 shadow-xl shadow-red-500/15'
                    : isCurrent
                      ? 'border-primary ring-1 ring-primary'
                      : 'border-slate-200'
                }`}
              >
                {/* Tier colour rule at the very top of the card */}
                <span className={`h-1 w-full bg-gradient-to-r ${ACCENT_RULES[meta.accent]} ${meta.highlight ? 'rd-sheen' : ''}`} aria-hidden="true" />

                {meta.highlight && (
                  <span className="absolute right-4 top-4 rounded-full bg-accent-gradient px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow">
                    Most popular
                  </span>
                )}
                {isCurrent && !meta.highlight && (
                  <span className="absolute right-4 top-4 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow">
                    Current
                  </span>
                )}

                <div className="flex flex-1 flex-col p-6">
                  <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ring-1 transition duration-300 group-hover:scale-105 ${ACCENT_TILES[meta.accent]}`}>
                    <Icon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-4 text-lg font-extrabold text-slate-900">{name}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{meta.blurb}</p>

                  <p className="mt-4 flex items-baseline gap-1" data-testid={`plan-price-${key}`}>
                    <span className="text-3xl font-extrabold tracking-tight text-slate-900">{shownPrice}</span>
                    {meta.price > 0 && (
                      <span className="text-xs font-medium text-slate-400">RWF / {billing === 'monthly' ? '30 days' : 'year'}</span>
                    )}
                  </p>
                  {billing === 'yearly' && meta.price > 0 && (
                    <p className="mt-0.5 text-[11px] font-semibold text-emerald-600">{SAVINGS_LABEL} · billed yearly</p>
                  )}

                  <span className={`mt-3 inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${ACCENT_BADGES[meta.accent]}`}>
                    {services.length} services included
                  </span>

                  <ul className="mt-5 flex-1 space-y-2.5 border-t border-slate-100 pt-5">
                    {meta.price > 0 && (
                      <li className="flex items-start gap-2 text-[13px] font-semibold text-slate-700">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-50 text-primary">
                          <Wallet className="h-3 w-3" />
                        </span>
                        Wallet-covered · {meta.priceLabel} RWF
                      </li>
                    )}
                    {services.slice(0, expanded ? services.length : 3).map((f) => (
                      <li key={f} className="flex items-start gap-2 text-[13px] leading-snug text-slate-600">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-50 text-primary">
                          <Check className="h-3 w-3" />
                        </span>
                        {f}
                      </li>
                    ))}
                  </ul>

                  {services.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setExpandedTiers(prev => ({ ...prev, [key]: !prev[key] }))}
                      data-testid={`plan-expand-${key}`}
                      className="mt-1 inline-flex min-h-[32px] items-center gap-1 px-1 text-[12px] font-semibold text-primary transition hover:opacity-80"
                    >
                      {expanded ? 'See fewer features' : 'See all features'}
                      <ChevronDown className={`h-3.5 w-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                    </button>
                  )}

                  <button
                    onClick={() => requestPlan(key)}
                    disabled={isCurrent}
                    data-testid={`plan-choose-${key}`}
                    className={`mt-6 inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition disabled:opacity-60 ${
                      isCurrent
                        ? 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'
                        : meta.highlight
                          ? 'rd-sheen bg-accent-gradient text-white shadow-lg shadow-primary/25 hover:shadow-primary/40'
                          : 'bg-portal-accent text-white shadow-lg shadow-portal-glow hover:shadow-portal-glow-lg'
                    }`}
                  >
                    {isCurrent
                      ? 'Current plan'
                      : key === 'FREE'
                        ? 'Current FREE plan'
                        : `Choose ${key}`}
                    {!isCurrent && (
                      <ArrowRight className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </article>
            )
          })}
        </RevealGroup>

        {/* Access formula matrix */}
        <Reveal dir="up" className="mt-14">
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm border border-slate-200">
          <div className="border-b border-slate-100 px-6 py-5">
            <h2 className="text-lg font-extrabold text-slate-900">Your current access</h2>
            <p className="mt-1 text-sm text-slate-500">
              Plan + status decide how far you go. Status is earned with Road Points on your profile.
            </p>
          </div>
          <div className="grid gap-x-8 gap-y-1 p-6 sm:grid-cols-2">
            {ACCESS_FEATURES.map((f) => {
              const v = featureValue(f.key)
              const on = f.key === 'dailyLikeLimit' ? (access?.features?.dailyLikeLimit || 0) > 0 : v === true || (typeof v === 'number' && v > -1)
              return (
                <div key={f.key} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="text-slate-600">{f.label}</span>
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${on ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-slate-50 text-slate-400 ring-slate-200'}`}>
                    {on ? <><Check className="h-3 w-3" /> {typeof v === 'string' && f.key === 'dailyLikeLimit' && v !== 'Unlimited' ? v : v}</> : <>Not active</>}
                  </span>
                </div>
              )
            })}
          </div>
          <div className="border-t border-slate-100 bg-slate-50/60 px-6 py-4 text-xs text-slate-500">
            Purchases are paid from your Road Wallet in RWF. Invite quality members to earn points toward higher Road Status.
          </div>
        </div>
        </Reveal>

        {/* Full service comparison */}
        {catalog.services.length > 0 && (
          <Reveal dir="up" className="mt-14">
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm border border-slate-200">
            <div className="border-b border-slate-100 px-6 py-5">
              <h2 className="text-lg font-extrabold text-slate-900">Every service, every plan</h2>
              <p className="mt-1 text-sm text-slate-500">
                The complete ROAD.rw service catalogue — {catalog.services.length} services across {catalog.categories.length} categories.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-500">
                    <th className="px-6 py-3 text-left text-xs font-bold uppercase tracking-wide">Service</th>
                    {TIER_ORDER.map((t) => (
                      <th key={t} className={`px-4 py-3 text-center text-xs font-bold uppercase tracking-wide ${current === t ? 'text-primary' : ''}`}>
                        {t}
                        {current === t && <span className="ml-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">you</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {catalog.categories.map((cat) => (
                    <Fragment key={cat}>
                      <tr className="bg-primary/[0.04]">
                        <td colSpan={5} className="px-6 py-2 text-[11px] font-extrabold uppercase tracking-wider text-primary">{cat}</td>
                      </tr>
                      {catalog.services.filter((s) => s.category === cat).map((s) => (
                        <tr key={s.key} className="border-t border-slate-100 hover:bg-slate-50/60">
                          <td className="px-6 py-2.5 text-slate-600">{s.label}</td>
                          {TIER_ORDER.map((t) => {
                            const on = (s.tiers || []).includes(t)
                            return (
                              <td key={t} className={`px-4 py-2.5 text-center ${current === t ? 'bg-primary/[0.03]' : ''}`}>
                                {on
                                  ? <Check className="mx-auto h-4 w-4 text-emerald-500" />
                                  : <Minus className="mx-auto h-4 w-4 text-slate-300" />}
                              </td>
                            )
                          })}
                        </tr>
                      ))}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-100 bg-slate-50/60 px-6 py-4 text-xs text-slate-500">
              A dash means the service is not included in that plan. Some services also depend on your earned Road Status.
            </div>
            {/* Daily‑pass CTA */}
            <button
              type="button"
              onClick={() => setDailyPaywallOpen(true)}
              data-testid="daily-pass-cta"
              className="mt-2 inline-flex items-center gap-2 rounded-full bg-accent-gradient px-4 py-2.5 text-sm font-semibold text-white shadow-primary/25 hover:shadow-primary/40"
            >
              <Calendar className="h-4 w-4" /> Daily pass – 1,000 FRW
            </button>
          </div>
          </Reveal>
        )}

        <Reveal dir="up" tone="soft" className="mt-10">
          <p className="flex items-start gap-2.5 rounded-2xl bg-red-50/60 px-5 py-4 text-xs leading-relaxed text-slate-600 ring-1 ring-red-100">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              Plans renew every 30 days from your Road Wallet and are covered by your balance at the time of
              renewal. Road Status is earned separately with Road Points, so a plan raises your ceiling while
              status raises your standing.
            </span>
          </p>
        </Reveal>
      </div>

      {/* Plan comparison drawer — the full service matrix on demand */}
      <Drawer open={compareOpen} onClose={() => setCompareOpen(false)} title="Compare plans" description="Every ROAD.rw service, side by side." width="2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-500">
                <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide">Feature</th>
                {TIER_ORDER.map((t) => (
                  <th key={t} className={`px-3 py-3 text-center text-xs font-bold uppercase tracking-wide ${current === t ? 'text-primary' : ''}`}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ACCESS_FEATURES.map((f) => {
                const v = featureValue(f.key)
                const on = f.key === 'dailyLikeLimit' ? (access?.features?.dailyLikeLimit || 0) > 0 : v === true || (typeof v === 'number' && v > -1)
                return (
                  <tr key={f.key} className="border-t border-slate-100">
                    <td className="px-4 py-2.5 text-slate-600">{f.label}</td>
                    {TIER_ORDER.map((t) => (
                      <td key={t} className={`px-3 py-2.5 text-center ${current === t ? 'bg-primary/[0.03]' : ''}`}>
                        {(t === 'FREE' || on)
                          ? <Check className="mx-auto h-4 w-4 text-emerald-500" />
                          : <Minus className="mx-auto h-4 w-4 text-slate-300" />}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Drawer>

{/* The upgrade checkout runs in the one shared BookingModal */}
      <BookingModal
        open={!!bookingPlan}
        kind="membership"
        item={bookingPlan || {}}
        onClose={() => setBookingPlan(null)}
        onConfirmed={onUpgradeConfirmed}
      />
      <PaywallModal
        open={dailyPaywallOpen}
        onClose={() => setDailyPaywallOpen(false)}
        feature="daily_pass"
        onSuccess={() => {
          setDailyPaywallOpen(false)
          api.get('/me/access').then((r) => setAccess((a) => ({ ...a, walletBalance: r.data?.walletBalance }))).catch(() => {})
        }}
      />
      {/* Road Manager modal — offered when upgrading to Platinum */}
      {roadManagerModal &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" onClick={() => setRoadManagerModal(false)}>
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 text-slate-900 relative border border-slate-200/80 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto my-auto" onClick={(e) => e.stopPropagation()}>
              <div className="flex flex-col items-center text-center">
                <Crown className="h-10 w-10 text-primary mb-4" />
                <h2 className="text-xl font-extrabold text-slate-900">Become a Road Manager?</h2>
                <p className="mt-2 text-sm text-slate-600">
                  Road Managers can create City Hubs, approve join requests, and help moderate the community. Enable Road Manager to unlock these capabilities.
                </p>
                <div className="mt-6 flex w-full gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setRoadManagerModal(false)
                    }}
                    className="flex-1 px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
                  >
                    Not now
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRoadManagerModal(false)
                    }}
                    className="flex-1 px-5 py-2.5 rounded-xl bg-primary text-white font-semibold shadow-md shadow-primary/25 transition hover:bg-primary/90"
                  >
                    Enable Road Manager
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}