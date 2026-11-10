import { useEffect, useState } from 'react'
import { ShieldAlert, Check, ChevronUp, RefreshCw } from 'lucide-react'
import { listAgeFlags, resolveAgeFlag, escalateAgeFlag } from '../../api/admin'
import { useToast } from '../../context/ToastContext'
import StatusBadge from '../../components/StatusBadge'
import Modal from '../../components/Modal'
import ConfirmModal from '../../components/ConfirmModal'
import { formatDate, titleCase } from '../../lib/format'

const FLAG_OPTIONS = ['OPEN', 'ESCALATED', 'RESOLVED']

export default function Compliance() {
  const toast = useToast()
  const [flags, setFlags] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')

  const [selected, setSelected] = useState(null)
  const [resolve, setResolve] = useState(null)
  const [escalate, setEscalate] = useState(null)
  const [acting, setActing] = useState(false)
  const [resolveForm, setResolveForm] = useState({ outcome: 'confirm', note: '' })

  const fetchFlags = async (nextStatus = status) => {
    setLoading(true)
    try {
      const r = await listAgeFlags(nextStatus ? { status: nextStatus } : {})
      setFlags(r.data)
    } catch {
      toast.error('Failed to load compliance flags')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFlags()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  const parseEvidence = (evidence) => {
    if (!evidence) return null
    try {
      return typeof evidence === 'string' ? JSON.parse(evidence) : evidence
    } catch {
      return null
    }
  }

  const submitResolve = async () => {
    setActing(true)
    try {
      await resolveAgeFlag(resolve.id, { outcome: resolveForm.outcome, note: resolveForm.note })
      toast.success('Flag resolved')
      setResolve(null)
      setResolveForm({ outcome: 'confirm', note: '' })
      fetchFlags()
      refreshSelected()
    } catch {
      toast.error('Could not resolve flag')
    } finally {
      setActing(false)
    }
  }

  const submitEscalate = async () => {
    setActing(true)
    try {
      await escalateAgeFlag(escalate.id)
      toast.success('Flag escalated')
      setEscalate(null)
      fetchFlags()
      refreshSelected()
    } catch {
      toast.error('Could not escalate flag')
    } finally {
      setActing(false)
    }
  }

  const refreshSelected = async () => {
    if (selected) {
      const r = await listAgeFlags({})
      const updated = r.data.find((f) => f.id === selected.id)
      if (updated) setSelected(updated)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Age & Identity Compliance</h2>
          <p className="mt-0.5 text-sm text-slate-600">Review flags on member age and verified identity</p>
        </div>
        <button onClick={() => fetchFlags()} className="btn-ghost self-start sm:self-auto">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SummaryCard label="Open flags" value={flags.filter((f) => f.flagStatus === 'OPEN').length} tone="warning" />
        <SummaryCard label="Escalated" value={flags.filter((f) => f.flagStatus === 'ESCALATED').length} tone="danger" />
        <SummaryCard label="Resolved" value={flags.filter((f) => f.flagStatus === 'RESOLVED').length} tone="success" />
      </div>

      {/* Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setStatus('')}
          className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${!status ? 'border-primary bg-primary/10 text-primary' : 'border-line text-slate-600 hover:text-slate-900'}`}
        >
          All
        </button>
        {FLAG_OPTIONS.map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${status === s ? 'border-primary bg-primary/10 text-primary' : 'border-line text-slate-600 hover:text-slate-900'}`}
          >
            {titleCase(s)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card p-12 text-center text-sm text-slate-500">Loading flags…</div>
      ) : flags.length === 0 ? (
        <div className="card p-12 text-center text-sm text-slate-500">No compliance flags found.</div>
      ) : (
        <div className="space-y-3">
          {flags.map((flag) => (
            <div key={flag.id} className="card p-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 shrink-0 rounded-xl border border-line bg-ink-600 flex items-center justify-center text-amber-600">
                    <ShieldAlert size={18} />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">{flag.displayName}</h3>
                      <StatusBadge status={flag.flagStatus} dot />
                      {flag.verified ? <StatusBadge status="verified" dot /> : <StatusBadge status="unverified" dot />}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{flag.email}</p>
                    <p className="mt-2 text-sm text-slate-700">{flag.flagReason}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => setSelected(flag)} className="btn-ghost py-2 px-3 text-xs">
                    Details
                  </button>
                  {flag.flagStatus !== 'RESOLVED' && (
                    <>
                      <button onClick={() => setResolve(flag)} className="inline-flex items-center gap-1.5 rounded-xl bg-green-500/10 border border-green-500/30 text-green-700 text-xs font-semibold px-3 py-2 hover:opacity-90 transition">
                        <Check size={14} /> Resolve
                      </button>
                      {flag.flagStatus !== 'ESCALATED' && (
                        <button onClick={() => setEscalate(flag)} className="btn-ghost py-2 px-3 text-xs">
                          <ChevronUp size={14} /> Escalate
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.displayName}
        description="Flag details and evidence summary"
        size="lg"
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={selected.flagStatus} dot />
              <StatusBadge status={selected.userStatus || selected.status} dot />
              {selected.verified ? <StatusBadge status="verified" dot /> : <StatusBadge status="unverified" dot />}
            </div>
            <p className="text-sm text-slate-700">{selected.flagReason}</p>
            <div className="grid grid-cols-2 gap-3">
              <Detail label="Member email" value={selected.email} />
              <Detail label="DOB on file" value={formatDate(selected.dob)} />
              <Detail label="Flagged" value={formatDate(selected.createdAt)} />
              <Detail label="Flag ID" value={`#${selected.id}`} />
            </div>
            {parseEvidence(selected.evidence) && (
              <div>
                <p className="mb-1.5 text-xs text-slate-600">Evidence summary</p>
                <div className="rounded-xl border border-line bg-ink-DEFAULT/50 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {Object.entries(parseEvidence(selected.evidence)).map(([k, v]) => (
                    <div key={k}>
                      <p className="text-xs text-slate-500">{titleCase(k)}</p>
                      <p className="text-sm text-slate-600">{String(v)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Resolve modal */}
      <Modal
        open={!!resolve}
        onClose={() => setResolve(null)}
        title={`Resolve flag · ${resolve?.displayName || ''}`}
        description="Decide the outcome of this age/identity flag"
        size="md"
        footer={
          <>
            <button onClick={() => setResolve(null)} className="btn-ghost">Cancel</button>
            <button onClick={submitResolve} disabled={acting} className="btn-primary">{acting ? 'Working…' : 'Resolve'}</button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Outcome</span>
            <select value={resolveForm.outcome} onChange={(e) => setResolveForm((f) => ({ ...f, outcome: e.target.value }))} className="input-dark">
              <option value="confirm">Confirm — no action (flag valid/false)</option>
              <option value="suspend">Suspend account alongside resolution</option>
              <option value="ban">Ban account alongside resolution</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Note (optional)</span>
            <textarea
              value={resolveForm.note}
              onChange={(e) => setResolveForm((f) => ({ ...f, note: e.target.value }))}
              rows={3}
              placeholder="Reason for this decision…"
              className="input-dark resize-none"
            />
          </label>
        </div>
      </Modal>

      <ConfirmModal
        open={!!escalate}
        onClose={() => setEscalate(null)}
        onConfirm={submitEscalate}
        loading={acting}
        title="Escalate flag"
        description="Move this flag to the escalated priority queue for senior review."
        confirmLabel="Escalate"
      />
    </div>
  )
}

function SummaryCard({ label, value, tone }) {
  const toneColors = {
    warning: 'text-amber-600',
    danger: 'text-red-600',
    success: 'text-green-700'
  }
  return (
    <div className="card p-5">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-1 text-3xl font-bold ${toneColors[tone]}`}>{value}</p>
    </div>
  )
}

function Detail({ label, value }) {
  return (
    <div className="rounded-lg border border-line bg-ink-DEFAULT/40 px-3.5 py-2.5">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-slate-900">{value || '—'}</p>
    </div>
  )
}
