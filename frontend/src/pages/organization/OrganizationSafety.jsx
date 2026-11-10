import { useEffect, useState } from 'react'
import { organizationApi } from '../../api/organization'
import { useProviderTheme, PageHeader, ErrorBar, NoticeBar, EmptyState } from '../../components/provider/ProviderUI'
import { ShieldCheck, Flag, Ban, Check, X } from 'lucide-react'

const STATUS_TONE = {
  OPEN: 'red',
  UNDER_REVIEW: 'amber',
  RESOLVED: 'green',
  DISMISSED: 'neutral'
}

export default function OrganizationSafety() {
  const [profiles, setProfiles] = useState([])
  const [reports, setReports] = useState([])
  const [overview, setOverview] = useState({ totalReports: 0, openReports: 0, underReviewReports: 0, extremeFlags: 0 })
  const [profileId, setProfileId] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const t = useProviderTheme()

  const loadProfiles = () =>
    organizationApi
      .listManagedProfiles()
      .then(({ data }) => setProfiles(Array.isArray(data) ? data : []))
      .catch(() => setProfiles([]))

  const load = () => {
    setLoading(true)
    const params = {}
    if (profileId) params.profileId = profileId
    if (status) params.status = status
    organizationApi
      .safetyReports(params)
      .then(({ data }) => setReports(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load reports'))
      .finally(() => setLoading(false))
  }

  const loadOverview = () =>
    organizationApi.safetyOverview()
      .then(({ data }) => setOverview(data))

  useEffect(() => {
    loadProfiles()
    loadOverview()
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId, status])

  const act = async (fn, id, msg) => {
    setError(null); setNotice(null)
    try {
      await fn(id)
      setNotice(msg)
      await load()
      await loadOverview()
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed')
    }
  }

  const stats = [
    { label: 'Total reports', value: overview.totalReports, Icon: ShieldCheck, accent: 'text-primary-light' },
    { label: 'Open', value: overview.openReports, Icon: Flag, accent: 'text-amber-400' },
    { label: 'Under review', value: overview.underReviewReports, Icon: Flag, accent: 'text-red-400' },
    { label: 'Extreme flags (block)', value: overview.extremeFlags, Icon: Ban, accent: 'text-red-400' }
  ]

  return (
    <div className="space-y-6">
      <PageHeader Icon={ShieldCheck} eyebrow="Agency" title="Safety Center" sub="Organization oversight of reports across your managed profiles." />

      <ErrorBar message={error} />
      <NoticeBar message={notice} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={`rounded-2xl p-4 ${t.card}`}>
            <div className="flex items-center justify-between">
              <p className={`text-xs font-medium ${t.sub}`}>{s.label}</p>
              <s.Icon className={`h-4.5 w-4.5 ${s.accent}`} />
            </div>
            <div className={`mt-1 text-2xl font-bold tracking-tight ${s.value > 0 && s.label.includes('Extreme') ? 'text-red-400' : t.text}`}>{s.value}</div>
          </div>
        ))}
      </div>

      <div className={`flex flex-wrap items-center gap-2 rounded-2xl p-3 text-sm ${t.card}`}>
        <select value={profileId} onChange={(e) => setProfileId(e.target.value)} className={t.input}>
          <option value="">All profiles</option>
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>{p.businessName || p.displayName || `#${p.id}`}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={t.input}>
          <option value="">All statuses</option>
          {['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
          <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
          <p className={t.sub}>Loading reports...</p>
        </div>
      ) : reports.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="No reports" sub="No reports against your managed profiles." />
      ) : (
        <div className="space-y-3">
          {reports.map(({ profileId: pid, profileName, report }) => (
            <div key={report.id} className={`rounded-2xl p-4 ${t.card}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`font-semibold ${t.text}`}>{profileName}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold uppercase ${t.d ? 'bg-white/5 text-[#9CA3AF] ring-1 ring-white/10' : 'bg-slate-100 text-slate-600'}`}>{report.type}</span>
                    <Badge status={report.status} />
                  </div>
                  {report.category && <div className={`mt-1 text-xs ${t.sub}`}>Category: {report.category}</div>}
                  {report.description && <div className={`mt-1 text-sm ${t.sub}`}>“{report.description}”</div>}
                  <div className={`mt-1 text-xs ${t.muted}`}>{new Date(report.createdAt).toLocaleString()}</div>
                </div>
                {report.status === 'OPEN' || report.status === 'UNDER_REVIEW' ? (
                  <div className="flex shrink-0 gap-2">
                    <button onClick={() => act(organizationApi.resolveSafetyReport, report.id, 'Report resolved.')} className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold bg-emerald-500 text-white hover:bg-emerald-600`}>
                      <Check className="h-3.5 w-3.5" /> Resolve
                    </button>
                    <button onClick={() => act(organizationApi.dismissSafetyReport, report.id, 'Report dismissed.')} className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs ${t.ghost}`}>
                      <X className="h-3.5 w-3.5" /> Dismiss
                    </button>
                  </div>
                ) : (
                  <span className={`shrink-0 text-xs text-right ${t.muted}`}>{report.status}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Badge({ status }) {
  const t = useProviderTheme()
  const tone = STATUS_TONE[status] || 'neutral'
  const map = {
    red: t.d ? 'bg-red-500/15 text-red-400 ring-red-400/30' : 'bg-red-50 text-red-700 ring-red-200',
    amber: t.d ? 'bg-amber-500/15 text-amber-400 ring-amber-400/30' : 'bg-amber-50 text-amber-700 ring-amber-200',
    green: t.d ? 'bg-emerald-500/15 text-emerald-400 ring-emerald-400/30' : 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    neutral: t.d ? 'bg-slate-500/15 text-slate-300 ring-slate-400/30' : 'bg-slate-100 text-slate-600 ring-slate-200',
  }
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${map[tone]}`}>{status}</span>
}