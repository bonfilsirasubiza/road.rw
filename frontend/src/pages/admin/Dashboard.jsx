import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  UserPlus,
  ShieldCheck,
  DollarSign,
  Activity,
  RefreshCw,
  Pencil,
  CheckCircle2,
  ShieldOff,
  KeyRound,
  CreditCard,
  ExternalLink
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { roleLabel } from '../../config/roles'
import { useToast } from '../../context/ToastContext'
import KpiCard from '../../components/KpiCard'
import StatusBadge from '../../components/StatusBadge'
import DonutChart from '../../components/DonutChart'
import BarChart from '../../components/BarChart'
import { getDashboardSummary, getPaymentSummary, getAuditLog } from '../../api/admin'
import { timeAgo, titleCase, formatDateTime } from '../../lib/format'

const ROLE_COLORS = ['#D43325', '#F76A60', '#E84A3D', '#FF9A93', '#B0271D', '#76211C', '#FFC4BF']

function money(v) {
  return `$${Math.round(Number(v) || 0).toLocaleString()}`
}

function LiveChip() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
      <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
      Live data
    </span>
  )
}

function actionTone(action = '') {
  const a = String(action).toUpperCase()
  if (/(DELETE|REMOVE|BAN|SUSPEND|REJECT|FLAG|FAIL)/.test(a)) return { icon: ShieldOff, bg: 'bg-danger/10', text: 'text-danger' }
  if (/(CREATE|APPROVE|ACTIVATE|VERIFY|PUBLISH|RESOLVE|ACCEPT|COMPLETE)/.test(a)) return { icon: CheckCircle2, bg: 'bg-success/10', text: 'text-success' }
  if (/(LOGIN|LOGOUT|AUTH|TOKEN|PASSWORD)/.test(a)) return { icon: KeyRound, bg: 'bg-info/10', text: 'text-info' }
  if (/(UPDATE|MODERATE|ESCALATE|EDIT|CHANGE)/.test(a)) return { icon: Pencil, bg: 'bg-primary/10', text: 'text-primary' }
  return { icon: Activity, bg: 'bg-slate-100', text: 'text-slate-600' }
}

export default function Dashboard() {
  const { user } = useAuth()
  const toast = useToast()

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [summary, setSummary] = useState(null)
  const [payment, setPayment] = useState(null)
  const [activity, setActivity] = useState([])

  const load = async (silent = false) => {
    if (silent) setRefreshing(true)
    else setLoading(true)
    try {
      const [s, p, a] = await Promise.all([
        getDashboardSummary(),
        getPaymentSummary(),
        getAuditLog({ page: 0, size: 6 })
      ])
      setSummary(s.data)
      setPayment(p.data)
      setActivity(a?.data?.content || [])
    } catch (err) {
      if (!silent) toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

  // Users by role -> donut slices
  const roleSlices = useMemo(() => {
    return Object.entries(summary?.usersByRole || {}).map(([label, value], i) => ({
      label,
      value,
      color: ROLE_COLORS[i % ROLE_COLORS.length]
    }))
  }, [summary])

  // 30-day sign-ups -> weekly bar buckets (cleaner than dense daily points)
  const growthWeekly = useMemo(() => {
    const trend = summary?.userTrendLast30Days || []
    const buckets = []
    for (let i = 0; i < trend.length; i += 7) {
      const slice = trend.slice(i, i + 7)
      const total = slice.reduce((s, d) => s + Number(d.count || 0), 0)
      const label = slice[0]?.date
        ? new Date(slice[0].date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
        : `W${buckets.length + 1}`
      buckets.push({ label, value: total })
    }
    return buckets
  }, [summary])

  // Transaction status metrics
  const txn = useMemo(() => {
    const c = Number(payment?.completedTransactions || 0)
    const p = Number(payment?.pendingTransactions || 0)
    const f = Number(payment?.failedTransactions || 0)
    const max = Math.max(c, p, f, 1)
    return { c, p, f, max }
  }, [payment])

  const kpis = [
    {
      label: 'Total Users',
      value: summary ? summary.totalUsers.toLocaleString() : '—',
      icon: Users,
      iconTone: 'primary',
      delta: summary != null ? `+${summary.newUsersLast7Days.toLocaleString()}` : null,
      deltaLabel: 'new this week',
      footer: (
        <p className="text-xs text-slate-500">
          {roleSlices.length} account types registered
        </p>
      )
    },
    {
      label: 'Verified Profiles',
      value: summary ? summary.verifiedUsers.toLocaleString() : '—',
      icon: ShieldCheck,
      iconTone: 'success',
      delta: summary != null ? `${summary.verificationRate}%` : null,
      deltaLabel: 'verification rate',
      footer: (
        <p className="text-xs text-slate-500">
          {summary ? `${summary.unverifiedUsers.toLocaleString()} awaiting verification` : '—'}
        </p>
      )
    },
    {
      label: 'New Users (30d)',
      value: summary ? summary.newUsersLast30Days.toLocaleString() : '—',
      icon: UserPlus,
      iconTone: 'brand',
      delta:
        summary != null
          ? `${summary.userGrowthRate >= 0 ? '+' : ''}${summary.userGrowthRate}%`
          : null,
      deltaLabel: 'vs prev 7 days',
      footer: (
        <p className="text-xs text-slate-500">{summary ? `${summary.newUsersPrev7Days} users previous week` : '—'}</p>
      )
    },
    {
      label: 'Paid This Month',
      value: payment ? money(payment.paidThisMonth) : '—',
      icon: DollarSign,
      iconTone: 'warning',
      footer: (
        <p className="text-xs text-slate-500">
          {payment ? `${payment.completedTransactions} completed transactions` : '—'}
        </p>
      )
    }
  ]

  return (
    <div className="space-y-6 p-0">
      {/* ------------------------------------------------ Header */}
      <div className="card p-6 bg-brand-gradient-soft">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-primary">{today}</p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              Welcome back, {user?.displayName || user?.username}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Here’s the live pulse of ROAD.rw — members, activity, and revenue at a glance.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status="active" dot />
            <span className="mr-1 text-xs text-slate-600">{roleLabel(user?.role)}</span>
            <button
              onClick={() => load(true)}
              disabled={refreshing}
              className="btn-ghost text-xs"
              title="Refresh dashboard"
            >
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /> Refresh
            </button>
            <Link to="/admin/analytics" className="btn-primary text-xs">
              Full report <ExternalLink size={13} />
            </Link>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------ KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <KpiCard key={k.label} {...k} />
        ))}
      </div>

      {/* ------------------------------------------------ Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card lg:col-span-2">
          <div className="card-header">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">User Growth</h3>
              <p className="text-xs text-slate-500">New member sign-ups · weekly · last 30 days</p>
            </div>
            <LiveChip />
          </div>
          <div className="p-4">
            {loading || growthWeekly.length === 0 ? (
              <div className="flex h-[240px] items-center justify-center text-sm text-slate-500">
                {loading ? 'Loading growth data…' : 'No sign-up data in the last 30 days yet.'}
              </div>
            ) : (
              <BarChart
                height={240}
                data={growthWeekly}
                color="#E84A3D"
                colorTop="#D43325"
                showValue
              />
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Members by Role</h3>
              <p className="text-xs text-slate-500">Distribution across account types</p>
            </div>
            <LiveChip />
          </div>
          <div className="p-4 flex flex-col items-center gap-4">
            {loading || roleSlices.length === 0 ? (
              <div className="flex h-[180px] items-center justify-center text-sm text-slate-500">
                {loading ? 'Loading…' : 'No members yet.'}
              </div>
            ) : (
              <>
                <DonutChart
                  data={roleSlices}
                  size={170}
                  thickness={20}
                  centerValue={summary?.totalUsers.toLocaleString()}
                  centerLabel="users"
                />
                <div className="w-full space-y-2">
                  {roleSlices.map((row) => (
                    <div key={row.label} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 text-slate-700">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: row.color }} />
                        {titleCase(row.label)}
                      </span>
                      <span className="font-medium text-slate-900 tabular-nums">
                        {row.value.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ------------------------------------------------ Activity + Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recent activity — real audit log */}
        <div className="card lg:col-span-2">
          <div className="card-header">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Recent Activity</h3>
              <p className="text-xs text-slate-500">Latest admin &amp; moderation actions on ROAD.rw</p>
            </div>
            <Link to="/admin/users" className="text-xs text-primary hover:underline inline-flex items-center gap-1">
              View all <ExternalLink size={12} />
            </Link>
          </div>

          {loading ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500">Loading recent activity…</div>
          ) : activity.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500">
              No admin activity recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-line">
              {activity.map((a) => {
                const tone = actionTone(a.action)
                const Icon = tone.icon
                return (
                  <div key={a.id} className="flex items-start gap-3.5 px-5 py-3.5">
                    <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone.bg}`}>
                      <Icon size={16} className={tone.text} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-slate-900">
                        <span className="font-medium">{titleCase(a.action)}</span>
                        <span className="text-slate-500"> · {titleCase(a.entityType)} #{a.entityId}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        By admin #{a.adminUserId}
                        {a.ipAddress ? ` · via ${a.ipAddress}` : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-0.5">
                      <span className="text-xs font-medium text-slate-600">{timeAgo(a.createdAt)}</span>
                      <span className="text-[10px] text-slate-400">{formatDateTime(a.createdAt)}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Transactions — real payment activity */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Transactions</h3>
              <p className="text-xs text-slate-500">Real payment activity</p>
            </div>
            <Link to="/admin/payments" className="text-xs text-primary hover:underline inline-flex items-center gap-1">
              Manage <ExternalLink size={12} />
            </Link>
          </div>
          {loading || !payment ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500">Loading transactions…</div>
          ) : (
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-line p-3 text-center">
                  <p className="text-xs text-slate-500">Completed</p>
                  <p className="mt-1 text-lg font-bold text-success tabular-nums">{txn.c}</p>
                </div>
                <div className="rounded-xl border border-line p-3 text-center">
                  <p className="text-xs text-slate-500">Pending</p>
                  <p className="mt-1 text-lg font-bold text-primary tabular-nums">{txn.p}</p>
                </div>
                <div className="rounded-xl border border-line p-3 text-center">
                  <p className="text-xs text-slate-500">Failed</p>
                  <p className="mt-1 text-lg font-bold text-danger tabular-nums">{txn.f}</p>
                </div>
              </div>

              <div className="space-y-3">
                {[
                  { label: 'Completed', value: txn.c, className: 'bg-success' },
                  { label: 'Pending', value: txn.p, className: 'bg-primary' },
                  { label: 'Failed', value: txn.f, className: 'bg-danger' }
                ].map((row) => (
                  <div key={row.label}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="text-slate-600">{row.label}</span>
                      <span className="text-slate-900 tabular-nums">
                        {Math.round((row.value / txn.max) * 100)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-600">
                      <div
                        className={`h-full rounded-full ${row.className}`}
                        style={{ width: `${(row.value / txn.max) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-line pt-3 grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <CreditCard size={14} className="text-primary" />
                  Total revenue
                  <span className="ml-auto font-semibold text-slate-900 tabular-nums">
                    {money(payment.totalRevenue)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Activity size={14} className="text-warning" />
                  Refunds
                  <span className="ml-auto font-semibold text-slate-900 tabular-nums">
                    {money(payment.totalRefunds)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}