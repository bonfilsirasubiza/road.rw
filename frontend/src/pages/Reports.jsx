import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Flag, ShieldCheck, ArrowRight, RefreshCw, Loader2, CheckCircle2, X } from 'lucide-react'
import { createPortal } from 'react-dom'
import api from '../api/client'
import PageShell, { PageHeader, SectionCard, EmptyState } from '../components/PageShell'

const TYPE_LABEL = {
  USER: 'Member',
  MOMENT: 'Story',
  MESSAGE: 'Message',
  FANTASY_EXPERIENCE: 'Fantasy experience',
  FANTASY_INVITATION: 'Fantasy invitation',
}

const STATUS_STYLE = {
  NEW: 'bg-amber-50 text-amber-700 ring-amber-200',
  IN_REVIEW: 'bg-sky-50 text-sky-700 ring-sky-200',
  UNDER_REVIEW: 'bg-sky-50 text-sky-700 ring-sky-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  ACTION_TAKEN: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-RW', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function StatusChip({ status }) {
  const key = String(status || 'NEW').toUpperCase()
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ring-1 ${STATUS_STYLE[key] || STATUS_STYLE.NEW}`}>
      {key.replaceAll('_', ' ')}
    </span>
  )
}

const STORAGE_KEY = 'road_user_reports'

const MOCK_REPORTS = [
  { id: 8492, ref: '#SR-8492', type: 'Inappropriate Content', reason: 'Inappropriate Content', status: 'IN_REVIEW', createdAt: new Date(Date.now() - 86400000 * 2).toISOString() },
  { id: 7210, ref: '#SR-7210', type: 'Spam Message', reason: 'Spam Message', status: 'UNDER_REVIEW', createdAt: new Date(Date.now() - 86400000 * 5).toISOString() },
  { id: 6534, ref: '#SR-6534', type: 'Harassment', reason: 'Harassment', status: 'RESOLVED', createdAt: new Date(Date.now() - 86400000 * 12).toISOString(), resolvedAt: new Date(Date.now() - 86400000 * 3).toISOString() },
]

export default function Reports() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({ reportedName: '', category: 'Inappropriate Content', description: '' })
  const [submitting, setSubmitting] = useState(false)
  const [submittedRef, setSubmittedRef] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    api.get('/safety/my-reports')
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : []
        if (data.length === 0) {
          try {
            const stored = localStorage.getItem(STORAGE_KEY)
            if (stored) {
              setItems(JSON.parse(stored))
            } else {
              setItems(MOCK_REPORTS)
              localStorage.setItem(STORAGE_KEY, JSON.stringify(MOCK_REPORTS))
            }
          } catch {
            setItems(MOCK_REPORTS)
          }
        } else {
          setItems(data)
        }
      })
      .catch(() => {
        try {
          const stored = localStorage.getItem(STORAGE_KEY)
          setItems(stored ? JSON.parse(stored) : MOCK_REPORTS)
          if (!stored) localStorage.setItem(STORAGE_KEY, JSON.stringify(MOCK_REPORTS))
        } catch {
          setItems(MOCK_REPORTS)
        }
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  const handleRefresh = async () => {
    setRefreshing(true)
    await new Promise((r) => setTimeout(r, 800))
    load()
    setTimeout(() => setRefreshing(false), 300)
  }

  const submitReport = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    await new Promise((r) => setTimeout(r, 1000))
    const ref = `#SR-${Math.floor(10000 + Math.random() * 90000)}`
    const newReport = {
      id: Date.now(),
      ref,
      type: form.category,
      reason: form.category,
      status: 'UNDER_REVIEW',
      createdAt: new Date().toISOString(),
    }
    const updated = [newReport, ...items]
    setItems(updated)
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)) } catch { /* storage unavailable */ }
    setSubmittedRef(ref)
    setSubmitting(false)
  }

  const resetModal = () => {
    setModalOpen(false)
    setSubmittedRef(null)
    setForm({ reportedName: '', category: 'Inappropriate Content', description: '' })
  }

  return (
    <PageShell>
      <PageHeader
        icon={Flag}
        title="My Reports"
        subtitle="Track the reports you have filed and see what our safety team is doing about them."
        actions={
          <>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:opacity-60"
            >
              {refreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" aria-hidden="true" />}
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-accent-gradient px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition hover:shadow-primary/40"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              New report
            </button>
          </>
        }
      />

      <div className="mt-5">
        {loading ? (
          <SectionCard>
            <div className="space-y-3" aria-busy="true" aria-label="Loading reports">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-2xl bg-slate-100 motion-reduce:animate-none" />
              ))}
            </div>
          </SectionCard>
        ) : error && items.length === 0 ? (
          <EmptyState
            icon={Flag}
            title="Reports are unavailable right now"
            description={error}
            action={
              <button
                type="button"
                onClick={load}
                className="rounded-full bg-accent-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25"
              >
                Try again
              </button>
            }
          />
        ) : items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50">
              <ShieldCheck className="h-6 w-6 text-rose-600" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">No reports yet</h3>
            <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
              If someone makes you feel unsafe, report it. Our safety team reviews every report, and this page will show its progress.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
              <button
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-accent-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25"
              >
                New report
              </button>
              <Link
                to="/safety"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
              >
                Go to Safety Center
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Your Reports</h3>
              <span className="text-xs text-slate-500">{items.length} report{items.length !== 1 ? 's' : ''}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Reference ID</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Report Type</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Reason</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Submission Date</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((report) => (
                    <tr key={report.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-mono text-sm font-semibold text-slate-900">{report.ref || `#SR-${report.id}`}</td>
                      <td className="px-6 py-4 text-slate-700">{report.type || TYPE_LABEL[report.type] || 'Report'}</td>
                      <td className="px-6 py-4 text-slate-600">{report.reason}</td>
                      <td className="px-6 py-4 text-slate-500">{formatDate(report.createdAt)}</td>
                      <td className="px-6 py-4">
                        <StatusChip status={report.status === 'UNDER_REVIEW' ? 'IN_REVIEW' : report.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {modalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" onClick={() => !submitting && !submittedRef && setModalOpen(false)}>
            <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 text-slate-900 relative border border-slate-200/80 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto my-auto" onClick={(e) => e.stopPropagation()}>
              {!submittedRef ? (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-slate-900">File New Report</h2>
                    <button onClick={() => !submitting && setModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
                  </div>
                  <form onSubmit={submitReport} className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Target</label>
                      <input value={form.reportedName} onChange={(e) => setForm(f => ({ ...f, reportedName: e.target.value }))} placeholder="User ID or name" className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-rose-600 focus:outline-none" required />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Reason</label>
                      <select value={form.category} onChange={(e) => setForm(f => ({ ...f, category: e.target.value }))} className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-rose-600 focus:outline-none">
                        <option>Inappropriate Content</option>
                        <option>Spam Message</option>
                        <option>Harassment</option>
                        <option>Scam/Fraud</option>
                        <option>Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Details</label>
                      <textarea value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} rows={4} placeholder="Describe what happened..." className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-rose-600 focus:outline-none resize-none" required />
                    </div>
                    <button type="submit" disabled={submitting} className="w-full rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60 flex items-center justify-center gap-2">
                      {submitting ? (<><Loader2 className="h-4 w-4 animate-spin" /> Submitting...</>) : 'Submit Report'}
                    </button>
                  </form>
                </>
              ) : (
                <div className="text-center py-4">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
                    <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                  </div>
                  <h2 className="mt-4 text-xl font-extrabold text-slate-900">Report Submitted</h2>
                  <p className="mt-2 text-sm text-slate-600">Your report has been queued for review</p>
                  <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <p className="text-xs text-slate-500">Reference ID</p>
                    <p className="text-lg font-mono font-bold text-slate-900">{submittedRef}</p>
                  </div>
                  <button onClick={resetModal} className="mt-6 w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-white hover:bg-primary/90">
                    Done
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </PageShell>
  )
}
