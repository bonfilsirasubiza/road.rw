import { useEffect, useState } from 'react'
import { Check, X, RefreshCw, AlertTriangle } from 'lucide-react'
import { listMediaQueue, approveMedia, rejectMedia } from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import StatusBadge from '../../../components/StatusBadge'
import Modal from '../../../components/Modal'
import { titleCase } from '../../../lib/format'

const REASON_CODES = ['possible-nudity', 'prohibited-keyword', 'inappropriate-content', 'spam', 'other']

export default function MediaModerationQueue() {
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  const [rejectTarget, setRejectTarget] = useState(null)
  const [reasonCode, setReasonCode] = useState('')
  const [acting, setActing] = useState(false)

  const fetchQueue = async () => {
    setLoading(true)
    try {
      const r = await listMediaQueue()
      setRows(r.data)
    } catch {
      toast.error('Failed to load media queue')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchQueue()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const approve = async (m) => {
    setActing(true)
    try {
      await approveMedia(m.id)
      toast.success('Media approved')
      fetchQueue()
    } catch {
      toast.error('Could not approve media')
    } finally {
      setActing(false)
    }
  }

  const doReject = async () => {
    setActing(true)
    try {
      await rejectMedia(rejectTarget.id, { reasonCode })
      toast.success('Media rejected')
      setRejectTarget(null)
      setReasonCode('')
      fetchQueue()
    } catch {
      toast.error('Could not reject media')
    } finally {
      setActing(false)
    }
  }

  const flagged = rows.filter((m) => m.autoFlagReason)

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Media Moderation Queue</h2>
          <p className="mt-0.5 text-sm text-slate-600">Photos and videos awaiting review before being shown on profiles</p>
        </div>
        <button onClick={fetchQueue} className="btn-ghost self-start sm:self-auto">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SummaryCard label="Awaiting review" value={rows.length} tone="text-slate-600" />
        <SummaryCard label="Needs attention" value={flagged.length} tone="text-amber-600" />
        <SummaryCard label="Ready to approve" value={rows.length - flagged.length} tone="text-green-700" />
      </div>

      {loading ? (
        <div className="card p-12 text-center text-sm text-slate-500">Loading media queue…</div>
      ) : rows.length === 0 ? (
        <div className="card p-12 text-center text-sm text-slate-500">No media awaiting review.</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {rows.map((m) => (
            <div key={m.id} className="card p-3 flex flex-col gap-2">
              {m.type === 'VIDEO' ? (
                <div className="h-40 rounded-xl border border-line bg-ink-600 flex items-center justify-center text-slate-600 text-xs">
                  Video
                </div>
              ) : (
                <img src={m.url} alt="profile" className="h-40 w-full rounded-xl border border-line object-cover" />
              )}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{m.displayName || `Media #${m.id}`}</p>
                  <p className="text-xs text-slate-500 truncate">{m.email}</p>
                </div>
                <StatusBadge status={m.type} dot />
              </div>
              {m.autoFlagReason && (
                <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/5 px-2 py-1.5 text-[11px] text-amber-200">
                  <AlertTriangle size={12} /> {titleCase(m.autoFlagReason)}
                </div>
              )}
              <div className="mt-auto flex items-center gap-2">
                <button
                  onClick={() => approve(m)}
                  disabled={acting}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-green-500/10 border border-green-500/30 text-green-700 text-xs font-semibold px-2 py-2 hover:opacity-90 transition disabled:opacity-50"
                >
                  <Check size={14} /> Approve
                </button>
                <button
                  onClick={() => { setRejectTarget(m); setReasonCode(m.autoFlagReason || '') }}
                  disabled={acting}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-danger/10 border border-danger/30 text-red-600 text-xs font-semibold px-2 py-2 hover:opacity-90 transition disabled:opacity-50"
                >
                  <X size={14} /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={!!rejectTarget}
        onClose={() => setRejectTarget(null)}
        title="Reject media"
        description="Select why this media is being rejected. A reason is recorded for audit."
        size="md"
        footer={
          <>
            <button onClick={() => setRejectTarget(null)} className="btn-ghost">Cancel</button>
            <button onClick={doReject} disabled={acting || !reasonCode} className="inline-flex items-center justify-center gap-2 rounded-xl bg-danger text-white px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 hover:opacity-90">{acting ? 'Working…' : 'Reject'}</button>
          </>
        }
      >
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-600">Reason code</span>
          <select value={reasonCode} onChange={(e) => setReasonCode(e.target.value)} className="input-dark">
            <option value="">Select a reason…</option>
            {REASON_CODES.map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}
          </select>
        </label>
      </Modal>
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
