import { useEffect, useState } from 'react'
import { Check, X, RefreshCw, Mail, Phone, Fingerprint } from 'lucide-react'
import { listVerifications, approveVerification, rejectVerification } from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import StatusBadge from '../../../components/StatusBadge'
import ConfirmModal from '../../../components/ConfirmModal'
import Avatar from '../../../components/Avatar'
import { formatDate, titleCase } from '../../../lib/format'

const CHANNELS = [
  { key: '', label: 'All', icon: null },
  { key: 'EMAIL', label: 'Email', icon: Mail },
  { key: 'PHONE', label: 'Phone', icon: Phone },
  { key: 'ID', label: 'ID', icon: Fingerprint }
]

const STATUSES = [
  { key: '', label: 'All statuses' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' }
]

export default function VerificationManagement() {
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [channel, setChannel] = useState('')
  const [status, setStatus] = useState('')

  const [confirm, setConfirm] = useState(null)
  const [acting, setActing] = useState(false)

  const fetchRows = async () => {
    setLoading(true)
    const params = {}
    if (channel) params.channel = channel
    if (status) params.status = status
    try {
      const r = await listVerifications(params)
      setRows(r.data)
    } catch {
      toast.error('Failed to load verification records')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRows()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel, status])

  const act = async () => {
    setActing(true)
    try {
      if (confirm.approve) await approveVerification(confirm.id)
      else await rejectVerification(confirm.id)
      toast.success(confirm.approve ? 'Verification approved' : 'Verification rejected')
      setConfirm(null)
      fetchRows()
    } catch {
      toast.error('Action failed')
    } finally {
      setActing(false)
    }
  }

  const counts = {
    all: rows.length,
    email: rows.filter((r) => r.channel === 'EMAIL').length,
    phone: rows.filter((r) => r.channel === 'PHONE').length,
    id: rows.filter((r) => r.channel === 'ID').length,
    pending: rows.filter((r) => r.status === 'PENDING').length
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Verification Management</h2>
          <p className="mt-0.5 text-sm text-slate-600">Review identity and contact verification requests from members</p>
        </div>
        <button onClick={fetchRows} className="btn-ghost self-start sm:self-auto">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <SummaryCard label="Records fetched" value={counts.all} tone="text-slate-600" />
        <SummaryCard label="Pending" value={counts.pending} tone="text-amber-600" />
        <SummaryCard label="Approved" value={rows.filter((r) => r.status === 'APPROVED').length} tone="text-green-700" />
        <SummaryCard label="Rejected" value={rows.filter((r) => r.status === 'REJECTED').length} tone="text-red-600" />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2">
          {CHANNELS.map((c) => (
            <button
              key={c.key}
              onClick={() => setChannel(c.key)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${channel === c.key ? 'border-primary bg-primary/10 text-primary' : 'border-line text-slate-600 hover:text-slate-900'}`}
            >
              {c.icon && <c.icon size={13} />} {c.label}
            </button>
          ))}
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-dark max-w-[160px]">
          {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="card p-12 text-center text-sm text-slate-500">Loading verification records…</div>
      ) : rows.length === 0 ? (
        <div className="card p-12 text-center text-sm text-slate-500">No verification records found.</div>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.id} className="card p-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={r.displayName} size="lg" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">{r.displayName}</h3>
                      <StatusBadge status={r.channel} dot />
                      <StatusBadge status={r.status} dot />
                      {r.verified ? <StatusBadge status="verified" dot /> : <StatusBadge status="unverified" dot />}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{r.email} · Submitted {formatDate(r.createdAt)}{r.reviewedAt ? ` · Reviewed ${formatDate(r.reviewedAt)}` : ''}</p>
                    {r.evidenceRef && <p className="mt-1 text-[11px] text-slate-500">Evidence: {r.evidenceRef}</p>}
                  </div>
                </div>
                {r.status === 'PENDING' ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button onClick={() => setConfirm({ id: r.id, approve: false })} className="inline-flex items-center gap-1.5 rounded-lg bg-danger/10 border border-danger/30 text-red-600 text-xs font-semibold px-3 py-2 hover:opacity-90 transition">
                      <X size={14} /> Reject
                    </button>
                    <button onClick={() => setConfirm({ id: r.id, approve: true })} className="inline-flex items-center gap-1.5 rounded-lg bg-green-500/10 border border-green-500/30 text-green-700 text-xs font-semibold px-3 py-2 hover:opacity-90 transition">
                      <Check size={14} /> Approve
                    </button>
                  </div>
                ) : (
                  <div className="shrink-0">
                    <StatusBadge status={r.status} dot />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={act}
        loading={acting}
        danger={confirm && !confirm.approve}
        title={confirm?.approve ? 'Approve verification' : 'Reject verification'}
        description={confirm?.approve ? `Approve this member's ${confirm ? titleCase(confirm.channel) : ''} verification.` : `Reject this member's ${confirm ? titleCase(confirm.channel) : ''} verification request.`}
        confirmLabel={confirm?.approve ? 'Approve' : 'Reject'}
      />
    </div>
  )
}

function SummaryCard({ label, value, tone }) {
  return (
    <div className="card p-5">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-1 text-3xl font-bold ${tone}`}>{value}</p>
    </div>
  )
}
