import { useEffect, useState } from 'react'
import { safetyApi } from '../../api/safety'
import { useProviderTheme, PageHeader, ErrorBar, NoticeBar, EmptyState } from '../../components/provider/ProviderUI'
import { ShieldCheck, Flag, Ban, Send, ShieldAlert } from 'lucide-react'

const REPORT_CATEGORIES = [
  'Harassment',
  'Inappropriate content',
  'Safety concern',
  'Misrepresentation',
  'Payment dispute',
  'Other'
]

const STATUS_TONE = {
  OPEN: 'amber',
  UNDER_REVIEW: 'blue',
  RESOLVED: 'green',
  DISMISSED: 'neutral'
}

export default function SafetyCenter() {
  const [summary, setSummary] = useState(null)
  const [form, setForm] = useState({ targetUserId: '', type: 'REPORT', category: '', description: '' })
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const t = useProviderTheme()

  const load = () => safetyApi.summary().then(({ data }) => setSummary(data)).catch((err) => setError(err.response?.data?.message || 'Failed to load safety summary'))

  useEffect(() => {
    load()
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError(null); setNotice(null)
    if (!form.targetUserId) {
      setError('Enter the user id of the account to report/block.')
      setBusy(false)
      return
    }
    try {
      await safetyApi.report({
        targetUserId: Number(form.targetUserId),
        type: form.type,
        category: form.category,
        description: form.description
      })
      setNotice(form.type === 'BLOCK' ? 'User blocked.' : 'Report submitted.')
      setForm({ targetUserId: '', type: 'REPORT', category: '', description: '' })
      load()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit')
    } finally {
      setBusy(false)
    }
  }

  if (!summary)
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
        <p className={t.sub}>Loading safety summary...</p>
      </div>
    )

  return (
    <div className="mx-auto max-w-4xl space-y-10 pb-8">
      <PageHeader Icon={ShieldCheck} eyebrow="Safety" title="Safety Center" sub="Report concerns or block accounts you do not want to interact with." />

      <ErrorBar message={error} />
      <NoticeBar message={notice} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Total reports" value={summary.totalReports} Icon={Flag} accent="text-primary-light" />
        <Stat label="Open / pending" value={summary.openReports} Icon={ShieldAlert} accent="text-amber-400" />
        <Stat label="Blocked users" value={summary.blockedUsers} Icon={Ban} accent="text-red-400" />
      </div>

      <form onSubmit={submit} className={`space-y-4 rounded-3xl p-6 sm:p-8 ${t.card}`}>
        <div>
          <h3 className={`text-base font-bold ${t.text}`}>Report or block an account</h3>
          <p className={`mt-1 text-sm ${t.sub}`}>Describe what happened so our trust team can review it quickly.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            value={form.targetUserId}
            onChange={(e) => setForm({ ...form, targetUserId: e.target.value })}
            placeholder="Target user id"
            type="number"
            className={t.input}
          />
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={t.input}>
            <option value="REPORT">Report</option>
            <option value="BLOCK">Block</option>
          </select>
        </div>
        {form.type === 'REPORT' && (
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={t.input}>
            <option value="">Reason / category…</option>
            {REPORT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        )}
        <textarea
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          rows="4"
          placeholder="Details (optional)"
          className={t.input}
        />
        <div className="flex items-center gap-3 pt-1">
          <button type="submit" disabled={busy} className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-50 ${t.primary}`}>
            <Send className="h-4 w-4" />
            {busy ? 'Submitting…' : form.type === 'BLOCK' ? 'Block user' : 'Submit report'}
          </button>
          <p className={`text-xs ${t.muted}`}>Your identity stays private and reports are confidential.</p>
        </div>
      </form>

      <div className="">
        <div className="mb-4">
          <h3 className={`text-base font-bold ${t.text}`}>My reports &amp; blocks</h3>
          <p className={`mt-1 text-sm ${t.sub}`}>Track the status of everything you have filed.</p>
        </div>
        <div className="space-y-3">
          {summary.reports.length === 0 && (
            <EmptyState icon={ShieldCheck} title="No activity yet" sub="Reports and blocks you file will appear here." />
          )}
          {summary.reports.map((r) => (
            <div key={r.id} className={`flex items-center justify-between gap-4 rounded-2xl px-5 py-4 ${t.card}`}>
              <div>
                <div className={`text-sm font-medium ${t.text}`}>
                  {r.type === 'BLOCK' ? 'Blocked user #' : 'Report on user #'}{r.targetUserId}
                  {r.category ? ` · ${r.category}` : ''}
                </div>
                {r.description && <div className={`mt-1 text-xs ${t.sub}`}>{r.description}</div>}
                <div className={`mt-1 text-xs ${t.muted}`}>Submitted {new Date(r.createdAt).toLocaleString()}</div>
              </div>
              <Badge status={r.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, Icon, accent }) {
  const t = useProviderTheme()
  return (
    <div className={`rounded-3xl p-5 sm:p-6 ${t.card}`}>
      <div className="flex items-center justify-between">
        <p className={`text-xs font-medium ${t.sub}`}>{label}</p>
        <Icon className={`h-4.5 w-4.5 ${accent}`} />
      </div>
      <div className={`mt-2 text-3xl font-bold tracking-tight ${t.text}`}>{value}</div>
    </div>
  )
}

function Badge({ status }) {
  const t = useProviderTheme()
  const tone = STATUS_TONE[status] || 'neutral'
  const map = {
    amber: t.d ? 'bg-amber-500/15 text-amber-400 ring-amber-400/30' : 'bg-amber-50 text-amber-700 ring-amber-200',
    blue: t.d ? 'bg-red-500/15 text-red-400 ring-red-400/30' : 'bg-red-50 text-red-700 ring-red-200',
    green: t.d ? 'bg-emerald-500/15 text-emerald-400 ring-emerald-400/30' : 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    neutral: t.d ? 'bg-slate-500/15 text-slate-300 ring-slate-400/30' : 'bg-slate-100 text-slate-600 ring-slate-200',
  }
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${map[tone]}`}>{status}</span>
}