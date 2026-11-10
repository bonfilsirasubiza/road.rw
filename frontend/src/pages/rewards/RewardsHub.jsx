import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Gift, Star, Wallet, Award, Zap, Link2, Trophy, ClipboardList,
  CheckCircle2, Loader2, CreditCard, CalendarDays, ArrowDownToLine, ArrowUpFromLine,
  Copy, Check, Share2, Lock,
} from 'lucide-react'
import RoadStatusLadder from './RoadStatusLadder'
import MoneyPanel from '../../components/rewards/MoneyPanel'
import RewardCatalogue from '../../components/rewards/RewardCatalogue'
import PointHistory from '../../components/rewards/PointHistory'
import VoucherList from '../../components/rewards/VoucherList'
import Tabs from '../../components/ui/Tabs'
import { fill, rewardsCopy } from '../../content/rewardsCopy'
import { useRewards, rewardsActions, isPending } from '../../store/rewardsStore'
import { useToast } from '../../context/ToastContext'

const fmt = (v) => Number(v || 0).toLocaleString('en-US')
const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'

const TAB_KEYS = ['status', 'missions', 'milestones', 'referral', 'history', 'rules']
const TAB_LABELS = {
  status: 'Status & Points',
  missions: 'Missions',
  milestones: 'Milestones',
  referral: 'Referrals',
  history: 'Point History',
  rules: 'Earn Rules',
}

function ReferralCode({ code }) {
  const toast = useToast()
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    if (!code) return
    try {
      await navigator.clipboard?.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
      toast.success(rewardsCopy.referral.copied)
    } catch {
      /* clipboard unavailable */
    }
  }

  const share = async () => {
    if (!code) return
    const data = { title: 'ROAD.rw', text: `Join me on ROAD.rw. My code is ${code}.`, url: window.location.origin }
    if (navigator.share) {
      try { await navigator.share(data) } catch { /* dismissed */ }
    } else {
      copy()
    }
  }

  return (
    <div className="flex items-center gap-2">
      <code data-testid="referral-code" className="rounded-lg bg-slate-900 px-3 py-1.5 font-mono text-sm font-bold tracking-wider text-white">{code || '—'}</code>
      <button type="button" onClick={copy} data-testid="referral-copy" aria-label={rewardsCopy.referral.copy} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-slate-500 hover:bg-slate-50">
        {copied ? <Check className="h-4 w-4 text-brand-600" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
      </button>
      <button type="button" onClick={share} aria-label={rewardsCopy.referral.share} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-slate-500 hover:bg-slate-50">
        <Share2 className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  )
}

function MissionCard({ m }) {
  const busy = isPending(`claimMission:${m.id}`)
  const claim = async () => {
    try {
      await rewardsActions.claimMission({ missionId: m.id }, `claimMission:${m.id}`)
    } catch {
      /* the store keeps the last good state; the locked styling remains */
    }
  }
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-bold text-heading">{m.title}</h3>
        <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">+{m.points}</span>
      </div>
      <p className="mt-1 text-sm text-slate-500">{m.detail}</p>
      {m.state === 'claimed' && (
        <p data-testid={`mission-claimed-${m.id}`} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {rewardsCopy.missions.claimed}
        </p>
      )}
      {m.state === 'available' && (
        <button type="button" onClick={claim} disabled={busy} data-testid={`mission-claim-${m.id}`} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-60">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />} {fill(rewardsCopy.missions.available, { n: m.points })}
        </button>
      )}
      {m.state === 'locked' && (
        <Link to={m.href || '/rewards'} className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" /> {m.title}
        </Link>
      )}
    </div>
  )
}

export default function RewardsHub() {
  const rewards = useRewards()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [money, setMoney] = useState(null)
  const [discountsOpen, setDiscountsOpen] = useState(false)
  const [refInput, setRefInput] = useState('')
  const [refError, setRefError] = useState('')

  const rawTab = searchParams.get('tab')
  const tab = TAB_KEYS.includes(rawTab) ? rawTab : 'status'
  const setTab = (key) => {
    const next = new URLSearchParams(searchParams)
    next.set('tab', key)
    setSearchParams(next, { replace: true })
  }

  const points = Number(rewards.points) || 0
  const wallet = Number(rewards.wallet) || 0
  const tier = rewards.tier || { label: 'Rookie' }
  const pointsToNext = Number(rewards.pointsToNext) || 0
  const progress = Number(rewards.tierProgress) || 0
  const nextLine = rewards.nextTier
    ? fill(rewardsCopy.toNext, { n: fmt(pointsToNext), level: rewards.nextTier.label })
    : rewardsCopy.topTier

  const roadStatus = {
    label: tier.label,
    points: Number(rewards.lifetimePoints) || 0,
    toNext: pointsToNext,
  }

  const applyRef = async () => {
    setRefError('')
    try {
      await rewardsActions.applyReferral({ code: refInput.trim() })
      setRefInput('')
    } catch (e) {
      setRefError(e?.message || rewardsCopy.referral.error)
    }
  }

  const tabs = TAB_KEYS.map((k) => ({ value: k, label: TAB_LABELS[k] }))

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-5xl px-4 pb-2 pt-6 sm:px-6 sm:pt-8">
        <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-brand-700">
          <Gift className="h-3 w-3" aria-hidden="true" /> {rewardsCopy.label}
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-heading sm:text-3xl">{rewardsCopy.headline}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500 sm:text-base">{rewardsCopy.subtitle}</p>

        {/* Hero: balance + progress + inline money panel */}
        <section data-testid="rewards-hero" className="mt-5 rounded-portal-card border border-line bg-white p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Star className="h-4 w-4 text-brand-600" aria-hidden="true" /> {rewardsCopy.pointsLabel}
              </div>
              <div data-testid="points-balance" className="mt-1 text-4xl font-extrabold tracking-tight text-heading">{fmt(points)}</div>
              <div data-testid="points-value" className="mt-1 text-xs text-slate-400">{fill(rewardsCopy.estValue, { n: fmt(rewards.pointsValueRwf) })}</div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="open-topup"
                onClick={() => setMoney(m => (m === 'topup' ? null : 'topup'))}
                aria-expanded={money === 'topup'}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                <ArrowUpFromLine className="h-4 w-4" aria-hidden="true" /> {rewardsCopy.hero.topUp}
              </button>
              <button
                type="button"
                data-testid="open-withdraw"
                onClick={() => setMoney(m => (m === 'withdraw' ? null : 'withdraw'))}
                aria-expanded={money === 'withdraw'}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700"
              >
                <ArrowDownToLine className="h-4 w-4" aria-hidden="true" /> {rewardsCopy.hero.withdraw}
              </button>
            </div>
          </div>
          <div className="mt-5">
            <div className="flex items-center justify-between gap-3 text-xs font-semibold text-slate-500">
              <span>{rewardsCopy.progressLabel} · {tier.label}</span>
              <span data-testid="points-to-next">{nextLine}</span>
            </div>
            <div data-testid="points-progressbar" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={rewardsCopy.progressLabel} className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <div data-testid="points-progress" className="h-full rounded-full bg-brand-500" style={{ width: `${progress}%` }} />
            </div>
          </div>

          {money && (
            <MoneyPanel
              open
              mode={money}
              balance={wallet}
              onClose={() => setMoney(null)}
              onToast={(text) => toast.success(text)}
            />
          )}
        </section>
      </div>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Stat row */}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><Star className="h-4 w-4 text-brand-600" aria-hidden="true" /> {rewardsCopy.jobs.points}</div>
            <div className="mt-1.5 text-2xl font-extrabold text-heading">{fmt(points)}</div>
            <div className="text-xs text-slate-400">{fill(rewardsCopy.estValue, { n: fmt(rewards.pointsValueRwf) })}</div>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><Wallet className="h-4 w-4 text-brand-600" aria-hidden="true" /> {rewardsCopy.jobs.wallet}</div>
            {/* wallet balance removed */}
            <div className="text-xs text-slate-400">{rewardsCopy.hero.walletHint}</div>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><Trophy className="h-4 w-4 text-brand-600" aria-hidden="true" /> {rewardsCopy.jobs.status}</div>
            <div className="mt-1.5 inline-flex rounded-full bg-brand-50 px-2.5 py-1 text-sm font-bold text-brand-700">{tier.label}</div>
            <div className="mt-1 text-xs text-slate-400">{rewards.nextTier ? fill(rewardsCopy.jobs.toNext, { n: fmt(pointsToNext), level: rewards.nextTier.label }) : rewardsCopy.jobs.top}</div>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><Link2 className="h-4 w-4 text-brand-600" aria-hidden="true" /> {rewardsCopy.jobs.referral}</div>
            <div className="mt-1.5"><ReferralCode code={rewards.referralCode} /></div>
          </div>
        </div>

        {/* Spend points */}
        <div className="mt-5">
          <RewardCatalogue />
        </div>

        {/* Discounts & vouchers */}
        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-heading">{rewardsCopy.discounts.title}</h2>
              <p className="mt-1 text-sm text-slate-500">{rewardsCopy.discounts.subtitle}</p>
            </div>
            <button
              type="button"
              data-testid="open-discounts"
              onClick={() => setDiscountsOpen(o => !o)}
              aria-expanded={discountsOpen}
              className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Gift className="h-4 w-4 text-brand-600" aria-hidden="true" /> {rewardsCopy.discounts.title}
              {rewards.vouchers.length > 0 && <span className="rounded-full bg-brand-50 px-1.5 text-[11px] font-bold text-brand-700">{rewards.vouchers.length}</span>}
            </button>
          </div>
          {(discountsOpen || rewards.vouchers.length > 0) && (
            <VoucherList vouchers={rewards.vouchers} onClose={rewards.vouchers.length > 0 ? () => setDiscountsOpen(false) : undefined} />
          )}
        </div>

        {/* Tabs */}
        <div className="mt-8 border-b border-line">
          <Tabs tabs={tabs} value={tab} onChange={setTab} aria-label="Rewards sections" />
        </div>

        <div className="mt-6">
          {tab === 'status' && (
            <div className="rounded-portal-card border border-line bg-white p-6">
              <h2 className="text-lg font-bold text-heading">Road Status ladder</h2>
              <p className="mt-1 text-sm text-slate-500">Show up for people and climb, one stop at a time.</p>
              <RoadStatusLadder status={roadStatus} />
              <BoostRow />
            </div>
          )}

          {tab === 'missions' && (
            <div className="grid gap-4 sm:grid-cols-2">
              {rewards.missions.map((m) => <MissionCard key={m.id} m={m} />)}
            </div>
          )}

          {tab === 'milestones' && (
            <div className="rounded-portal-card border border-line bg-white p-6">
              <h2 className="text-lg font-bold text-heading">{rewardsCopy.milestones.title}</h2>
              <p className="mt-1 text-sm text-slate-500">{rewardsCopy.milestones.subtitle}</p>
              <div className="mt-5 space-y-3">
                {rewards.milestones.map((m) => <MilestoneRow key={m.id} m={m} />)}
              </div>
            </div>
          )}

          {tab === 'referral' && (
            <div className="rounded-portal-card border border-line bg-white p-6">
              <h2 className="text-lg font-bold text-heading">{rewardsCopy.referral.title}</h2>
              <p className="mt-1 text-sm text-slate-500">{rewardsCopy.referral.subtitle}</p>
              <div className="mt-5 max-w-md">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{rewardsCopy.referral.yourCode}</p>
                <div className="mt-2"><ReferralCode code={rewards.referralCode} /></div>
              </div>
              <div className="mt-6 max-w-md">
                {rewards.linkedReferral ? (
                  <p className="inline-flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700">
                    <CheckCircle2 className="h-4 w-4 text-brand-600" aria-hidden="true" /> {fill(rewardsCopy.referral.linked, { name: rewards.linkedReferral })}
                  </p>
                ) : (
                  <>
                    <label htmlFor="referral-input" className="block text-sm font-semibold text-slate-700">{rewardsCopy.referral.enterCode}</label>
                    <div className="mt-2 flex gap-2">
                      <input
                        id="referral-input"
                        value={refInput}
                        onChange={(e) => { setRefInput(e.target.value); setRefError('') }}
                        data-testid="referral-input"
                        className="min-h-11 flex-1 rounded-xl border border-line px-4 text-sm outline-none focus:border-brand-500"
                      />
                      <button type="button" onClick={applyRef} data-testid="referral-apply" className="inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-700">{rewardsCopy.referral.link}</button>
                    </div>
                    {refError && <p data-testid="referral-error" className="mt-2 text-xs font-semibold text-brand-700">{refError}</p>}
                  </>
                )}
              </div>
            </div>
          )}

          {tab === 'history' && <PointHistory history={rewards.history} />}

          {tab === 'rules' && (
            <div className="overflow-hidden rounded-portal-card border border-line bg-white">
              <div className="border-b border-line px-5 py-4">
                <h2 className="text-lg font-bold text-heading">{rewardsCopy.rules.title}</h2>
                <p className="mt-0.5 text-sm text-slate-500">{rewardsCopy.rules.subtitle}</p>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                  <tr><th className="px-5 py-3">{rewardsCopy.rules.action}</th><th className="px-5 py-3 text-right">{rewardsCopy.rules.points}</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rewards.earnRules.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 text-slate-700">{r.label}</td>
                      <td className="px-5 py-3 text-right font-bold text-brand-700">+{r.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Movement links */}
        <div className="mt-6 flex flex-wrap gap-2">
          <Link to="/rewards/events" className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            <CalendarDays className="h-4 w-4" aria-hidden="true" /> Events
          </Link>
        </div>
      </main>
    </div>
  )
}

function BoostRow() {
  const rewards = useRewards()
  const toast = useToast()
  const busy = isPending('activateBoost')
  const active = rewards.boost?.active
  const activate = async () => {
    try {
      await rewardsActions.activateBoost({}, 'activateBoost')
      toast.success('Boost is on for the next 24 hours.')
    } catch (e) {
      toast.error(e?.message || rewardsCopy.boost.error)
    }
  }
  return (
    <div className="mt-6 rounded-2xl border border-line bg-white p-4 ring-1 ring-black/[0.03]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700"><Zap className="h-5 w-5" aria-hidden="true" /></span>
          <div>
            <p className="text-sm font-bold text-heading">{rewardsCopy.boost.title}</p>
            <p className="text-xs text-slate-500">{active ? fill(rewardsCopy.boost.active, { date: fmtDate(rewards.boost.until) }) : rewardsCopy.boost.subtitle}</p>
          </div>
        </div>
        <button type="button" onClick={activate} disabled={busy || active} data-testid="boost-activate" className="inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Zap className="h-4 w-4" aria-hidden="true" />}
          {active ? rewardsCopy.boost.inactive : rewardsCopy.boost.activate}
        </button>
      </div>
      <p className="mt-2 pl-[3.25rem] text-xs text-slate-400">{fill(rewardsCopy.boost.cost, { n: fmt(10000) })}</p>
    </div>
  )
}

function MilestoneRow({ m }) {
  const busy = isPending(`claimMilestone:${m.id}`)
  const toast = useToast()
  const progress = Math.min(100, Math.round(((m.points - m.toGo) / Math.max(m.points, 1)) * 100))
  const claim = async () => {
    try {
      await rewardsActions.claimMilestone({ milestoneId: m.id }, `claimMilestone:${m.id}`)
      toast.success(`${m.label} unlocked.`)
    } catch (e) {
      toast.error(e?.message || 'We could not claim that reward.')
    }
  }
  return (
    <div data-testid="milestone-row" className={`flex items-center gap-4 rounded-2xl border px-4 py-3 ${m.reached ? 'border-brand-200 bg-brand-50/50' : 'border-line bg-white'}`}>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-extrabold ${m.reached ? 'bg-brand-500 text-white' : 'bg-slate-100 text-slate-500'}`}>{m.points}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-bold text-heading">{m.label}</p>
          {m.reached && <Award className="h-4 w-4 text-brand-600" aria-hidden="true" />}
        </div>
        <p className="text-xs text-slate-500">{m.detail}</p>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className={`h-full rounded-full ${m.reached ? 'bg-brand-500' : 'bg-slate-300'}`} style={{ width: `${m.reached ? 100 : progress}%` }} />
        </div>
        <p className="mt-1 text-xs text-slate-400">{m.reached ? rewardsCopy.milestones.reached : fill(rewardsCopy.milestones.toGo, { n: fmt(m.toGo) })}</p>
      </div>
      {m.reached && m.manual && !m.claimed && (
        <button type="button" onClick={claim} disabled={busy} data-testid={`milestone-claim-${m.id}`} className="shrink-0 rounded-full bg-brand-500 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-60">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : rewardsCopy.milestones.claim}
        </button>
      )}
      {m.claimed && <span className="shrink-0 text-xs font-semibold text-brand-700">{rewardsCopy.milestones.claimed}</span>}
    </div>
  )
}
