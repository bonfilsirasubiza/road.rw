import { useEffect, useState } from 'react'
import { organizationApi } from '../../api/organization'
import { useProviderTheme, MetricCard, PageHeader, ErrorBar } from '../../components/provider/ProviderUI'
import VerificationTierPanel from '../../components/provider/VerificationTierPanel'
import { Building2, Users, Store, CalendarDays, Star, Wallet, ShieldAlert, TrendingUp } from 'lucide-react'

const WEEK_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function OrganizationDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const t = useProviderTheme()

  useEffect(() => {
    organizationApi
      .orgDashboard()
      .then(({ data }) => setData(data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard'))
      .finally(() => setLoading(false))
  }, [])

  if (loading)
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
        <p className={t.sub}>Loading overview...</p>
      </div>
    )

  if (error) return <ErrorBar message={error} />

  const kpis = [
    { label: 'Managed profiles', value: data.managedProfileCount, Icon: Users, accent: 'text-primary-light', to: '/organization/managed-profiles' },
    { label: 'Live listings', value: `${data.liveListings} / ${data.totalListings}`, Icon: Store, accent: 'text-red-400', to: '/organization/listings' },
    { label: 'Bookings', value: data.totalBookings, Icon: CalendarDays, accent: 'text-emerald-400', to: '/organization/bookings' },
    { label: 'Avg rating', value: data.totalReviews ? data.averageRating.toFixed(2) : '—', Icon: Star, accent: 'text-amber-400', to: '/organization/reviews' },
    { label: 'Net earnings', value: Number(data.totalNetEarnings ?? 0).toFixed(2), Icon: Wallet, accent: 'text-red-400', to: '/organization/earnings' },
    { label: 'Open reports', value: data.openSafetyReports, Icon: ShieldAlert, accent: 'text-red-400', to: '/organization/safety' }
  ]

  const max = Math.max(1, ...Object.values(data.weeklyBookings || {}).map(Number))
  const week = WEEK_ORDER.map((day) => ({ day, n: Number((data.weeklyBookings || {})[day] || 0) }))

  return (
    <div className="space-y-6">
      <PageHeader Icon={Building2} eyebrow="Agency" title="Organization Overview" sub="Live analytics across your managed profiles." />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {kpis.map((k) => (
          <MetricCard key={k.label} label={k.label} value={k.value} Icon={k.Icon} accent={k.accent} to={k.to} />
        ))}
      </div>

      <VerificationTierPanel
        loadStatus={organizationApi.verificationStatus}
        mark={{ phone: organizationApi.verifyPhone, email: organizationApi.verifyEmail }}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className={`rounded-2xl p-5 ${t.card}`}>
          <div className={`text-sm font-semibold ${t.text}`}>Bookings — last 7 days</div>
          <div className="mt-4 flex items-end justify-between gap-2 h-40">
            {week.map((w) => (
              <div key={w.day} className="flex flex-1 flex-col items-center justify-end gap-1 self-stretch">
                <div
                  className="w-full max-w-[36px] rounded-t-lg bg-accent-gradient transition-all"
                  style={{ height: `${Math.round((w.n / max) * 120)}px`, minHeight: w.n ? '4px' : '2px', opacity: w.n ? 1 : 0.15 }}
                />
                <div className={`text-[10px] ${t.muted}`}>{w.day}</div>
                <div className={`text-xs font-semibold ${t.text}`}>{w.n}</div>
              </div>
            ))}
          </div>
        </div>

        <div className={`rounded-2xl p-5 ${t.card}`}>
          <div className={`text-sm font-semibold ${t.text}`}>Booking funnel</div>
          <div className="mt-4 space-y-3">
            {[
              { label: 'Requested', n: data.requestedBookings, color: 'bg-red-400' },
              { label: 'Confirmed', n: data.confirmedBookings, color: 'bg-emerald-400' },
              { label: 'Completed', n: data.completedBookings, color: 'bg-accent-gradient' }
            ].map((s) => (
              <div key={s.label}>
                <div className={`flex items-center justify-between text-xs ${t.sub}`}>
                  <span>{s.label}</span>
                  <span className={`font-semibold ${t.text}`}>{s.n}</span>
                </div>
                <div className={`mt-1 h-2 rounded-full ${t.d ? 'bg-white/10' : 'bg-slate-100'}`}>
                  <div className={`h-2 rounded-full ${s.color}`} style={{ width: `${data.totalBookings ? Math.round((s.n / data.totalBookings) * 100) : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={`flex items-center gap-3 rounded-2xl p-4 ${t.card}`}>
        <TrendingUp className="h-5 w-5 text-primary-light" />
        <p className={`text-sm ${t.sub}`}>Track performance across every managed profile in one place.</p>
      </div>
    </div>
  )
}