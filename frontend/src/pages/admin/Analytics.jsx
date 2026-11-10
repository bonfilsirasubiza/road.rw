import { useEffect, useMemo, useState } from 'react'
import {
  Users,
  UserRound,
  HeartHandshake,
  DollarSign,
  Globe2,
  RefreshCw,
  Download,
  BarChart3,
  Sparkles,
  Mail,
  ShieldCheck
} from 'lucide-react'
import {
  getUserGrowth,
  getGeoDistribution,
  getMatchingAnalytics,
  getConnectionFunnel,
  getMarketplaceAnalytics,
  getRevenueAnalytics,
  getSafetyAnalytics,
  exportAnalytics
} from '../../api/admin'
import { useToast } from '../../context/ToastContext'
import KpiCard from '../../components/KpiCard'
import LineChart from '../../components/LineChart'
import BarChart from '../../components/BarChart'
import DonutChart from '../../components/DonutChart'
import { titleCase } from '../../lib/format'

const SUBNAV = [
  { key: 'overview', label: 'Overview', icon: BarChart3 },
  { key: 'users', label: 'Users', icon: Users },
  { key: 'engagement', label: 'Engagement', icon: HeartHandshake },
  { key: 'revenue', label: 'Revenue', icon: DollarSign },
  { key: 'geography', label: 'Geography', icon: Globe2 }
]

const RANGES = [
  { value: '7d', label: '7d' },
  { value: '30d', label: '30d' },
  { value: '90d', label: '90d' }
]

export default function Analytics() {
  const toast = useToast()

  const [subNav, setSubNav] = useState('overview')
  const [range, setRange] = useState('30d')
  const [loading, setLoading] = useState(true)
  const [growth, setGrowth] = useState(null)
  const [geo, setGeo] = useState(null)
  const [matching, setMatching] = useState(null)
  const [funnel, setFunnel] = useState(null)
  const [marketplace, setMarketplace] = useState(null)
  const [revenue, setRevenue] = useState(null)
  const [safety, setSafety] = useState(null)
  const [exporting, setExporting] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const [g, geoR, m, f, mk, r, s] = await Promise.all([
        getUserGrowth({ groupBy: 'accountType', range }),
        getGeoDistribution(),
        getMatchingAnalytics(),
        getConnectionFunnel(),
        getMarketplaceAnalytics(),
        getRevenueAnalytics(),
        getSafetyAnalytics()
      ])
      setGrowth(g.data)
      setGeo(geoR.data)
      setMatching(m.data)
      setFunnel(f.data)
      setMarketplace(mk.data)
      setRevenue(r.data)
      setSafety(s.data)
    } catch {
      toast.error('Failed to load analytics data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range])

  const handleExport = async (type) => {
    setExporting(type)
    try {
      const r = await exportAnalytics({ type, format: 'csv' })
      toast.success(`Export ready: ${r.data.fileName}`)
    } catch {
      toast.error('Export failed')
    } finally {
      setExporting(null)
    }
  }

  // Build KPI values from real data
  const kpis = useMemo(() => {
    const totalUsers = growth?.totalNewUsers ?? 0
    const avgScore = matching?.averageCompatibility ?? 0
    const totalMatches = matching?.totalMatches ?? 0
    return [
      { label: 'New Users', value: totalUsers.toLocaleString(), delta: null, icon: Users, iconTone: 'primary' },
      { label: 'Active Profiles', value: (geo?.totalGeoTagged ?? 0).toLocaleString(), delta: null, icon: UserRound, iconTone: 'brand' },
      { label: 'Avg Compatibility', value: avgScore ? `${avgScore}%` : '—', delta: null, icon: Sparkles, iconTone: 'success' },
      { label: 'Revenue (30d)', value: '—', delta: 'Part 7', icon: DollarSign, iconTone: 'warning' }
    ]
  }, [growth, geo, matching])

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Analytics &amp; Reporting</h2>
          <p className="mt-0.5 text-sm text-slate-600">Trends, engagement, geography, and scheduled reporting</p>
        </div>
        <div className="flex items-center gap-2">
          {/* This Month / range selector */}
          <div className="card p-1 flex items-center">
            {RANGES.map((r) => (
              <button
                key={r.value}
                onClick={() => setRange(r.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  range === r.value ? 'border-b-2 border-primary text-slate-600' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button onClick={load} className="btn-ghost">
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {/* Sub-nav */}
      <div className="card p-1.5 flex flex-wrap gap-1">
        {SUBNAV.map((t) => (
          <button
            key={t.key}
            onClick={() => setSubNav(t.key)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              subNav === t.key ? 'border-b-2 border-primary text-slate-600' : 'border-b-2 border-transparent text-slate-600 hover:text-slate-900 hover:bg-ink-600'
            }`}
          >
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <KpiCard key={k.label} {...k} footer={<p className="text-xs text-slate-500">↺ {range === '7d' ? 'last 7 days' : range === '90d' ? 'last 90 days' : 'this month'}</p>} />
        ))}
      </div>

      {/* Content by sub-nav */}
      {loading ? (
        <div className="card p-16 text-center text-sm text-slate-500">Loading analytics…</div>
      ) : (
        <div className="space-y-4">
          {subNav === 'overview' && <OverviewTab growth={growth} geo={geo} matching={matching} range={range} onExport={handleExport} exporting={exporting} />}
          {subNav === 'users' && <UsersTab growth={growth} geo={geo} onExport={handleExport} exporting={exporting} range={range} />}
          {subNav === 'engagement' && <EngagementTab matching={matching} funnel={funnel} marketplace={marketplace} safety={safety} onExport={handleExport} exporting={exporting} />}
          {subNav === 'revenue' && <RevenueTab revenue={revenue} onExport={handleExport} exporting={exporting} />}
          {subNav === 'geography' && <GeographyTab geo={geo} onExport={handleExport} exporting={exporting} />}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------
// Overview tab
// ---------------------------------------------------------------------
function OverviewTab({ growth, geo, matching, range, onExport, exporting }) {
  const growthTrend = (growth?.trend || []).map((d) => ({ value: d.value }))
  const geoTop = (geo?.byCountry || []).slice(0, 8).map((d) => ({ label: d.country, value: d.users }))

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">User Growth Trend</h3>
            <p className="text-xs text-slate-500">New members · {range === '7d' ? '7 days' : range === '90d' ? '90 days' : '30 days'}</p>
          </div>
          <button onClick={() => onExport('user-growth')} className="btn-ghost text-xs px-3 py-1.5">
            <Download size={14} /> {exporting === 'user-growth' ? '…' : 'Export'}
          </button>
        </div>
        <div className="p-4">
          <LineChart height={240} data={growthTrend} />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Users by Country</h3>
            <p className="text-xs text-slate-500">Top regions</p>
          </div>
          <button onClick={() => onExport('geo')} className="btn-ghost text-xs px-3 py-1.5">
            <Download size={14} /> {exporting === 'geo' ? '…' : 'Export'}
          </button>
        </div>
        <div className="p-4">
          <BarChart height={240} data={geoTop} />
        </div>
      </div>

      <div className="card lg:col-span-2">
        <div className="card-header">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Matching Summary</h3>
            <p className="text-xs text-slate-500">Compatibility distribution</p>
          </div>
          <button onClick={() => onExport('matching')} className="btn-ghost text-xs px-3 py-1.5">
            <Download size={14} /> {exporting === 'matching' ? '…' : 'Export'}
          </button>
        </div>
        <div className="p-4 flex flex-col sm:flex-row items-center gap-6">
          <DonutChart
            data={matching?.scoreDistribution || []}
            size={180}
            thickness={22}
            centerValue={(matching?.totalMatches ?? 0).toLocaleString()}
            centerLabel="matches"
          />
          <div className="flex-1 w-full grid grid-cols-2 gap-2">
            {(matching?.scoreDistribution || []).map((d) => (
              <div key={d.label} className="rounded-xl border border-line p-3 flex items-center gap-2 text-sm">
                <span className="h-3 w-3 rounded-full" style={{ background: d.color }} />
                <span className="text-slate-600 flex-1">{d.label}</span>
                <span className="text-slate-900 tabular-nums">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------
// Users tab
// ---------------------------------------------------------------------
function UsersTab({ growth, geo, onExport, exporting, range }) {
  const segments = Object.entries(growth?.segments || {}).map(([label, value]) => ({ label, value }))
  const growthTrend = (growth?.trend || []).map((d) => ({ value: d.value }))
  const geoByCountry = (geo?.byCountry || []).map((d) => ({ label: d.country, value: d.users }))
  const countryList = geo?.byCountry || []

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="card lg:col-span-2">
        <div className="card-header">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Sign-up Trend</h3>
            <p className="text-xs text-slate-500">Last {range === '7d' ? '7' : range === '90d' ? '90' : '30'} days</p>
          </div>
          <button onClick={() => onExport('user-growth')} className="btn-ghost text-xs px-3 py-1.5">
            <Download size={14} /> {exporting === 'user-growth' ? '…' : 'Export'}
          </button>
        </div>
        <div className="p-4">
          <LineChart height={240} data={growthTrend} />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold text-slate-900">By Account Type</h3>
        </div>
        <div className="p-4 flex flex-col items-center gap-4">
          <DonutChart
            data={segments.map((s, i) => ({ ...s, color: i % 2 ? '#E84A3D' : '#F76A60' }))}
            size={150}
            centerValue={(growth?.totalNewUsers ?? 0).toLocaleString()}
            centerLabel="new users"
          />
          <div className="w-full space-y-2">
            {segments.map((s) => (
              <div key={s.label} className="flex items-center justify-between text-sm">
                <span className="text-slate-600">{titleCase(s.label)}</span>
                <span className="font-medium text-slate-900 tabular-nums">{s.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card lg:col-span-3">
        <div className="card-header">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Users by Country</h3>
            <p className="text-xs text-slate-500">{countryList.length} countries represented</p>
          </div>
          <button onClick={() => onExport('geo')} className="btn-ghost text-xs px-3 py-1.5">
            <Download size={14} /> {exporting === 'geo' ? '…' : 'Export'}
          </button>
        </div>
        <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <BarChart height={260} data={geoByCountry} horizontal />
          <div className="space-y-1.5">
            {countryList.slice(0, 10).map((c) => (
              <div key={c.country} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm">
                <span className="text-slate-700 flex items-center gap-2">
                  <Globe2 size={14} className="text-slate-500" />
                  {c.country}
                </span>
                <span className="text-slate-900 tabular-nums">
                  {c.users.toLocaleString()} <span className="text-slate-500 text-xs">({c.percent}%)</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------
// Engagement tab
// ---------------------------------------------------------------------
function EngagementTab({ matching, funnel, marketplace, safety, onExport, exporting }) {
  const funnelData = (funnel?.stages || []).map((s) => ({ label: s.label, value: s.value }))

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Matching summary - real data */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Matching</h3>
              <p className="text-xs text-slate-500">Compatibility analytics from real Match records</p>
            </div>
            <button onClick={() => onExport('matching')} className="btn-ghost text-xs px-3 py-1.5">
              <Download size={14} /> {exporting === 'matching' ? '…' : 'Export'}
            </button>
          </div>
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-line p-3">
                <p className="text-xs text-slate-600">Avg Compatibility</p>
                <p className="mt-1 text-xl font-bold text-slate-900">{matching?.averageCompatibility ? `${matching.averageCompatibility}%` : '—'}</p>
              </div>
              <div className="rounded-xl border border-line p-3">
                <p className="text-xs text-slate-600">Total Matches</p>
                <p className="mt-1 text-xl font-bold text-slate-900">{(matching?.totalMatches ?? 0).toLocaleString()}</p>
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-slate-600">Top match reasons</p>
              <div className="space-y-1.5">
                {(matching?.topReasons || []).map((r) => (
                  <div key={r.reason} className="flex items-center gap-2 text-sm">
                    <span className="text-slate-700 flex-1">{r.reason}</span>
                    <span className="text-slate-900 tabular-nums">{r.count}</span>
                  </div>
                ))}
                {!matching?.topReasons?.length && <p className="text-xs text-slate-500">No match records present yet.</p>}
              </div>
            </div>
          </div>
        </div>

        {/* Connection funnel - stub */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-sm font-semibold text-slate-900">Connection Funnel</h3>
            {funnel?.stub && <span className="text-xs text-warning">Pending data</span>}
          </div>
          {funnel?.stub ? (
            <StubPanel icon={Mail} title="Connection Funnel" message={funnel.message} />
          ) : (
            <div className="p-4">
              <BarChart height={240} data={funnelData} />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Marketplace - stub */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-sm font-semibold text-slate-900">Marketplace</h3>
            {marketplace?.stub && <span className="text-xs text-warning">Pending data</span>}
          </div>
          {marketplace?.stub ? (
            <StubPanel icon={BarChart3} title="Marketplace" message={marketplace.message} />
          ) : (
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-line p-3">
                  <p className="text-xs text-slate-600">Completion</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">{marketplace?.completionRate}%</p>
                </div>
                <div className="rounded-xl border border-line p-3">
                  <p className="text-xs text-slate-600">Cancellation</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">{marketplace?.cancellationRate}%</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Safety - stub */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-sm font-semibold text-slate-900">Safety</h3>
            {safety?.stub && <span className="text-xs text-warning">Pending data</span>}
          </div>
          {safety?.stub ? (
            <StubPanel icon={ShieldCheck} title="Safety & Moderation" message={safety.message} />
          ) : (
            <div className="p-4">
              <LineChart height={200} data={[]} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------
// Revenue tab
// ---------------------------------------------------------------------
function RevenueTab({ revenue, onExport, exporting }) {
  if (revenue?.stub) {
    return (
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold text-slate-900">Revenue</h3>
          <span className="text-xs text-warning">Pending data</span>
        </div>
        <StubPanel icon={DollarSign} title="Revenue Analytics" message={revenue.message} />
      </div>
    )
  }
  return (
    <div className="card">
      <div className="card-header">
        <h3 className="text-sm font-semibold text-slate-900">Revenue</h3>
        <button onClick={() => onExport('revenue')} className="btn-ghost text-xs px-3 py-1.5">
          <Download size={14} /> {exporting === 'revenue' ? '…' : 'Export'}
        </button>
      </div>
      <div className="p-4">
        <LineChart height={240} data={[]} />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------
// Geography tab
// ---------------------------------------------------------------------
function GeographyTab({ geo, onExport, exporting }) {
  const countryList = geo?.byCountry || []
  const chartData = countryList.map((d) => ({ label: d.country, value: d.users }))

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Geographic Distribution</h3>
          <p className="text-xs text-slate-500">{countryList.length} countries · {geo?.totalGeoTagged?.toLocaleString() ?? 0} geo-tagged users</p>
        </div>
        <button onClick={() => onExport('geo')} className="btn-ghost text-xs px-3 py-1.5">
          <Download size={14} /> {exporting === 'geo' ? '…' : 'Export'}
        </button>
      </div>
      {countryList.length === 0 ? (
        <EmptyState title="No geographic data yet" description="Country data appears once users register with a location." />
      ) : (
        <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <BarChart height={280} data={chartData} horizontal />
          <div className="space-y-1.5 max-h-[340px] overflow-y-auto admin-scroll">
            {countryList.map((c) => (
              <div key={c.country} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm">
                <span className="text-slate-700 flex items-center gap-2">
                  <Globe2 size={14} className="text-slate-500" />
                  {c.country}
                </span>
                <span className="text-slate-900 tabular-nums">
                  {c.users.toLocaleString()} <span className="text-slate-500 text-xs">({c.percent}%)</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------
// Stub panel
// ---------------------------------------------------------------------
function StubPanel({ icon: Icon, title, message }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="h-12 w-12 rounded-2xl border border-line bg-ink-600 flex items-center justify-center text-warning">
        <Icon size={22} />
      </div>
      <h4 className="mt-3 text-sm font-medium text-slate-900">{title}</h4>
      <p className="mt-1.5 max-w-sm text-sm text-slate-600">{message}</p>
      <span className="mt-3 rounded-full border border-warning/30 bg-warning/10 px-3 py-1 text-xs text-warning">
        Will populate automatically when module lands
      </span>
    </div>
  )
}

function EmptyState({ title, description }) {
  return (
    <div className="p-12 text-center">
      <p className="text-base text-slate-900">{title}</p>
      {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
    </div>
  )
}
