import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { providerApi } from '../../api/provider'
import {
  useProviderTheme,
  PageHeader,
  MetricCard,
  StatusBadge,
  EmptyState,
  ErrorBar,
} from '../../components/provider/ProviderUI'
import { LayoutDashboard, LayoutGrid, CalendarCheck, CalendarClock, CalendarDays, BadgeCheck, ShieldAlert, TrendingUp, ArrowRight, Clock } from 'lucide-react'
import VerificationTierPanel from '../../components/provider/VerificationTierPanel'

const toneFor = (s) =>
  s === 'CONFIRMED' || s === 'LIVE' || s === 'ACTIVE' ? 'green'
  : s === 'REQUESTED' || s === 'PENDING' ? 'amber'
  : s === 'COMPLETED' || s === 'CANCELLED' ? 'blue'
  : 'neutral'

export default function ProviderDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const t = useProviderTheme()

  useEffect(() => {
    providerApi
      .dashboard()
      .then(({ data }) => setData(data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard'))
      .finally(() => setLoading(false))
  }, [])

  if (loading)
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
        <p className={t.sub}>Loading dashboard...</p>
      </div>
    )

  if (!data || !data.profile)
    return (
      <div className="space-y-5">
        <PageHeader Icon={LayoutDashboard} eyebrow="Provider" title="Dashboard" sub="Your performance and status at a glance." />
        <EmptyState
          icon={ShieldAlert}
          title="You have not completed onboarding yet"
          sub="Set up your provider profile to start accepting bookings."
          action={
            <Link to="/provider/onboarding" className="inline-flex items-center gap-1.5 rounded-xl bg-accent-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 hover:shadow-primary/40">
              Complete onboarding <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      </div>
    )

  const counts = data.count

  return (
    <div className="space-y-6">
      {/* Hero band */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-red-50 via-white to-white shadow-sm ring-1 ring-slate-200">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-6 px-7 py-6 sm:px-9">
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="flex items-center justify-center gap-2 sm:justify-start">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Welcome back</h1>
              <StatusBadge tone={data.verified ? 'green' : 'neutral'}>{data.verified ? 'Verified' : 'Not verified'}</StatusBadge>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {data.profile.displayName || 'You'} · {data.profile.providerType}
            </p>

            {/* Profile completeness */}
            <div className="mx-auto mt-4 max-w-md sm:mx-0">
              <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
                <span>Profile completeness</span>
                <span className="font-semibold text-slate-900">{Math.round(data.completeness * 100)}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-accent-gradient transition-all" style={{ width: `${data.completeness * 100}%` }} />
              </div>
              <div className="mt-3 flex flex-wrap justify-center gap-1.5 sm:justify-start">
                {(data.completenessItems || []).map((item) => (
                  <span
                    key={item.label}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      item.done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {item.done ? (
                      <BadgeCheck className="h-3 w-3" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    )}
                    {item.label}
                  </span>
                ))}
              </div>
              {data.missingSteps > 0 && (
                <Link to="/provider/onboarding" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary transition hover:text-primary">
                  {data.missingSteps} step(s) remaining — improve your profile <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>

          {/* Trust score */}
          <div className="mx-auto flex flex-col items-center rounded-2xl bg-accent-gradient px-7 py-5 text-center shadow-lg shadow-primary/25">
            <TrendingUp className="h-5 w-5 text-white" />
            <div className="mt-2 text-4xl font-extrabold text-white">{data.trustScore}</div>
            <div className="text-xs text-white/80">Trust score / 100</div>
          </div>
        </div>
      </div>

      <ErrorBar message={error} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <MetricCard label="Live listings" value={counts.liveListings} Icon={LayoutGrid} to="/provider/listings" />
        <MetricCard label="Requested" value={counts.requestedBookings} Icon={CalendarClock} accent="text-amber-400" to="/provider/bookings" />
        <MetricCard label="Confirmed" value={counts.confirmedBookings} Icon={CalendarCheck} accent="text-red-400" to="/provider/bookings" />
        <MetricCard label="Completed" value={counts.completedBookings} Icon={BadgeCheck} accent="text-emerald-400" to="/provider/bookings" />
      </div>

      <VerificationTierPanel
        loadStatus={providerApi.verificationStatus}
        mark={{ phone: providerApi.verifyPhone, email: providerApi.verifyEmail }}
      />

      <div className="grid gap-4 md:grid-cols-2">
        <section className={`rounded-2xl p-5 ${t.card}`}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className={`flex items-center gap-2 font-semibold ${t.text}`}>
              <CalendarDays className="h-4 w-4 text-primary-light" /> Upcoming bookings
            </h2>
            <Link to="/provider/bookings" className={`inline-flex items-center gap-1 text-xs font-semibold ${dLink(t)}`}>
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {data.upcomingBookings.length === 0 && (
            <p className={t.sub}>No confirmed upcoming bookings.</p>
          )}
          <div className="space-y-2">
            {data.upcomingBookings.map((b) => (
              <div key={b.id} className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm ${t.border} ${t.d ? 'bg-white/[0.03]' : 'bg-slate-50'}`}>
                <div className="min-w-0">
                  <div className={`truncate font-medium ${t.text}`}>{b.listingTitle}</div>
                  <div className={`mt-0.5 flex items-center gap-1 text-xs ${t.sub}`}>
                    <Clock className="h-3 w-3" /> {new Date(b.slotStart).toLocaleString()} · {b.guests} guest(s) · {b.clientName || '—'}
                  </div>
                </div>
                {statusDot(b.status)}
              </div>
            ))}
          </div>
        </section>

        <section className={`rounded-2xl p-5 ${t.card}`}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className={`flex items-center gap-2 font-semibold ${t.text}`}>
              <ShieldAlert className="h-4 w-4 text-amber-400" /> Moderation queue
            </h2>
            <Link to="/provider/listings" className={`inline-flex items-center gap-1 text-xs font-semibold ${dLink(t)}`}>
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className={t.sub}>
            {counts.pendingListings > 0
              ? `${counts.pendingListings} listing(s) awaiting approval.`
              : 'No listings awaiting approval.'}
          </div>
          {data.pendingListings.length > 0 && (
            <div className="mt-3 space-y-2">
              {data.pendingListings.map((l) => (
                <div key={l.id} className={`rounded-xl px-3 py-2.5 text-sm ${t.border} ${t.d ? 'bg-white/[0.03]' : 'bg-slate-50'}`}>
                  <span className={`font-medium ${t.text}`}>{l.title}</span>{' '}
                  {statusDot(l.status)}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function dLink(t) {
  return t.d ? 'text-primary-light hover:text-primary' : 'text-primary hover:text-primary-dark'
}

function statusDot(s) {
  const tone = toneFor(s)
  const dot = {
    green: 'bg-emerald-400',
    amber: 'bg-amber-400',
    blue: 'bg-red-400',
    red: 'bg-red-400',
    neutral: 'bg-slate-400',
  }[tone]
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white">
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {s}
    </span>
  )
}