import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { trustApi } from '../api/trust'
import {
  ShieldCheck, Award, TrendingUp, Users, Star, CheckCircle2,
  AlertCircle, ArrowUpRight, ArrowDownRight, HelpCircle, ArrowRight, Check,
} from 'lucide-react'
import { useTheme, themes } from '../theme/ThemeContext'

const TIER_ORDER = ['UNRANKED', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM']
const TIER_THRESHOLDS = { BRONZE: 25, SILVER: 50, GOLD: 75, PLATINUM: 90 }
const TIER_COLORS = {
  UNRANKED: { bg: 'bg-slate-100 text-slate-600', border: 'border-slate-200', icon: 'text-slate-400' },
  BRONZE: { bg: 'bg-amber-100 text-amber-700', border: 'border-amber-200', icon: 'text-amber-500' },
  SILVER: { bg: 'bg-slate-100 text-slate-700', border: 'border-slate-200', icon: 'text-slate-400' },
  GOLD: { bg: 'bg-yellow-100 text-yellow-700', border: 'border-yellow-200', icon: 'text-yellow-500' },
  PLATINUM: { bg: 'bg-red-100 text-red-700', border: 'border-red-200', icon: 'text-red-500' },
}
const TIER_ICONS = {
  UNRANKED: HelpCircle, BRONZE: Award, SILVER: Award, GOLD: Award, PLATINUM: Award,
}

// `max` mirrors the points each factor contributes in TrustService#compute, so the
// bars show real headroom rather than an arbitrary scale.
const FACTOR_DEFS = [
  { key: 'completeness', label: 'Profile completeness', icon: CheckCircle2, desc: 'How complete your profile is', max: 100 },
  { key: 'liveListings', label: 'Active listings', icon: TrendingUp, desc: 'Live experiences you offer', max: 5 },
  { key: 'completedBookings', label: 'Completed bookings', icon: Users, desc: 'Successful bookings fulfilled', max: 5 },
  { key: 'totalBookings', label: 'Total bookings', icon: Users, desc: 'All bookings (completed + pending)', max: 50 },
  { key: 'reviewCount', label: 'Reviews received', icon: Star, desc: 'Number of guest reviews', max: 5 },
  { key: 'avgRating', label: 'Average rating', icon: Star, desc: 'Mean rating from reviews (1–5)', max: 5 },
  { key: 'decided', label: 'Bookings decided', icon: ShieldCheck, desc: 'Inbound bookings you answered', max: 50 },
]

function ProgressBar({ value, max, color }) {
  const pct = max > 0 ? Math.min(100, Math.round((Number(value || 0) / max) * 100)) : 0
  const colorMap = {
    primary: 'bg-accent-gradient', emerald: 'bg-emerald-500', amber: 'bg-amber-500',
    red: 'bg-red-500', slate: 'bg-slate-300',
  }
  return (
    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
      <div
        className={`h-full transition-all duration-500 ${colorMap[color] || colorMap.primary}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

function FactorRow({ factor, value }) {
  const Icon = factor.icon
  const display = typeof value === 'number' ? value : 0
  const ratio = factor.max > 0 ? display / factor.max : 0
  const color = ratio >= 0.8 ? 'emerald' : ratio >= 0.5 ? 'amber' : 'red'

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 ${
            color === 'emerald' ? 'text-emerald-500' : color === 'amber' ? 'text-amber-500' : 'text-red-500'
          }`}>
            <Icon className="h-4 w-4" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-900">{factor.label}</p>
            <p className="truncate text-xs text-slate-500">{factor.desc}</p>
          </div>
        </div>
        <span className="w-16 shrink-0 text-right text-sm font-mono font-bold tabular-nums text-slate-900">
          {display}
        </span>
      </div>
      <ProgressBar value={display} max={factor.max} color={color} />
    </div>
  )
}

function ActionRow({ action, onGo }) {
  const done = action.completed
  return (
    <li
      className={`flex items-start gap-3 rounded-xl border p-3 transition ${
        done ? 'border-emerald-100 bg-emerald-50/50' : 'border-slate-200 hover:border-primary/30'
      }`}
    >
      <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
        done ? 'bg-emerald-100 text-emerald-600' : 'bg-primary/10 text-primary'
      }`}>
        {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <ArrowRight className="h-3.5 w-3.5" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className={`text-sm font-semibold ${done ? 'text-emerald-800' : 'text-slate-900'}`}>{action.label}</p>
          {!done && <span className="shrink-0 text-[10px] font-bold text-primary">+{action.maxPoints} pts</span>}
        </div>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{action.detail}</p>
      </div>
      {!done && (
        <button
          onClick={() => onGo(action.route)}
          className="shrink-0 self-center rounded-lg bg-primary px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-primary/90"
        >
          Do it
        </button>
      )}
    </li>
  )
}

export default function TrustExplanationPanel() {
  const { user } = useAuth()
  const { theme } = useTheme()
  const navigate = useNavigate()
  const d = theme === themes.dark
  const [scoreData, setScoreData] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [scoreRes, histRes] = await Promise.all([
          trustApi.getMyScore(),
          trustApi.getMyHistory(),
        ])
        if (!cancelled) {
          setScoreData(scoreRes.data)
          setHistory(histRes.data || [])
        }
      } catch (e) {
        if (!cancelled) setError(e.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [user?.id])

  if (loading) {
    return (
      <div className={`rounded-2xl p-6 ${d ? 'bg-night-800 border border-white/5' : 'bg-white border border-slate-100'}`}>
        <div className="mb-4 flex items-center gap-3">
          <div className="h-10 w-10 animate-pulse rounded-xl bg-slate-100" />
          <div className="flex-1">
            <div className="h-5 w-3/12 animate-pulse rounded bg-slate-100" />
            <div className="mt-2 h-4 w-1/4 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
        <div className="space-y-4">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="h-8 w-8 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-6 flex-1 animate-pulse rounded bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={`rounded-2xl p-6 ${d ? 'bg-night-800 border border-white/5' : 'bg-white border border-slate-100'}`}>
        <div className="flex items-center gap-3 text-red-500">
          <AlertCircle className="h-5 w-5" />
          <p className="text-sm">Could not load trust score: {error}</p>
        </div>
      </div>
    )
  }

  if (!scoreData) return null

  const score = Number(scoreData.score ?? scoreData.trustScore ?? 0)
  const tier = String(scoreData.tier || 'UNRANKED').toUpperCase()
  const factors = scoreData.factors || {}
  const actions = scoreData.actions || []
  const tierInfo = TIER_COLORS[tier] || TIER_COLORS.UNRANKED
  const TierIcon = TIER_ICONS[tier] || HelpCircle
  const nextThreshold = TIER_THRESHOLDS[TIER_ORDER[TIER_ORDER.indexOf(tier) + 1]]

  return (
    <section className={`rounded-2xl p-6 ${d ? 'bg-night-800 border border-white/5' : 'bg-white border border-slate-100'}`}>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tierInfo.bg} ${tierInfo.border}`}>
            <TierIcon className={`h-6 w-6 ${tierInfo.icon}`} />
          </span>
          <div>
            <h3 className={`text-lg font-extrabold ${d ? 'text-white' : 'text-slate-900'}`}>Community Trust Score</h3>
            <p className={`text-sm ${d ? 'text-[#9CA3AF]' : 'text-slate-500'}`}>Your standing in the ROAD.rw community</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <div className="text-center">
            <p className="text-4xl font-extrabold tabular-nums" style={{ color: 'var(--color-primary)' }}>{score}</p>
            <p className="text-xs text-slate-400">/ 100</p>
          </div>
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${tierInfo.bg} ${tierInfo.border}`}>
            {tier}
          </span>
        </div>
      </div>

      <div className="relative mb-2 h-3">
        <div className="absolute inset-0 h-3 rounded-full bg-slate-100" />
        <div
          className="absolute inset-y-0 left-0 h-3 rounded-full bg-accent-gradient transition-all duration-700"
          style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
        />
      </div>
      <div className="mb-6 flex h-5">
        {Object.entries(TIER_THRESHOLDS).map(([t, threshold]) => (
          <div key={t} className="relative flex-1">
            <div className="absolute top-0 left-0 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-slate-300" style={{ left: `${threshold}%` }} />
            <span className="absolute top-1.5 left-0 -translate-x-1/2 whitespace-nowrap text-[10px] text-slate-400">
              {threshold}+
            </span>
          </div>
        ))}
      </div>

      {nextThreshold && (
        <div className={`mb-6 flex items-center justify-between text-xs ${d ? 'text-[#9CA3AF]' : 'text-slate-500'}`}>
          <span>Next tier: {Object.keys(TIER_THRESHOLDS).find((t) => TIER_THRESHOLDS[t] === nextThreshold)}</span>
          <span className="font-medium text-primary">{Math.max(0, nextThreshold - score)} pts to go</span>
        </div>
      )}

      {actions.length > 0 && (
        <div className="mb-6 space-y-3 border-t pt-6" style={{ borderColor: d ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }}>
          <h4 className={`text-sm font-bold uppercase tracking-wide ${d ? 'text-[#9CA3AF]' : 'text-slate-500'}`}>
            Five ways to raise your trust
          </h4>
          <ul className="space-y-2">
            {actions.map((a) => (
              <ActionRow key={a.key} action={a} onGo={(route) => route && navigate(route)} />
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-4 border-t pt-6" style={{ borderColor: d ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }}>
        <h4 className={`text-sm font-bold uppercase tracking-wide ${d ? 'text-[#9CA3AF]' : 'text-slate-500'}`}>Trust Factors</h4>
        <div className="grid gap-4 sm:grid-cols-2">
          {FACTOR_DEFS.map((factor) => (
            <FactorRow key={factor.key} factor={factor} value={factors[factor.key] ?? 0} />
          ))}
        </div>
      </div>

      {history.length > 0 && (
        <div className="mt-6 space-y-3 border-t pt-6" style={{ borderColor: d ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }}>
          <h4 className={`text-sm font-bold uppercase tracking-wide ${d ? 'text-[#9CA3AF]' : 'text-slate-500'}`}>Recent Trust Events</h4>
          <div className="space-y-2">
            {history.slice(0, 10).map((evt, i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl p-3" style={{ background: d ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)' }}>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${evt.action === 'GRANTED' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>
                  {evt.action === 'GRANTED'
                    ? <ArrowUpRight className="h-4 w-4" strokeWidth={2.5} />
                    : <ArrowDownRight className="h-4 w-4" strokeWidth={2.5} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-medium ${d ? 'text-white' : 'text-slate-900'}`}>
                    {evt.action === 'GRANTED' ? 'Trust granted' : 'Trust revoked'}
                    {evt.reason ? ` — ${evt.reason}` : ''}
                  </p>
                  <p className={`text-xs ${d ? 'text-[#9CA3AF]' : 'text-slate-500'}`}>
                    {evt.previousTier} → {evt.newTier} · {new Date(evt.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${evt.action === 'GRANTED' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-red-500/10 text-red-600'}`}>
                  {evt.action}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 border-t pt-4 text-xs" style={{ borderColor: d ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }}>
        <p className={d ? 'text-[#9CA3AF]' : 'text-slate-500'}>
          Your trust score is calculated from verification, profile completeness, live listings, completed bookings,
          reviews and how many booking requests you answer. It updates automatically — only admins can grant or
          revoke Community Trusted status.
        </p>
      </div>
    </section>
  )
}
