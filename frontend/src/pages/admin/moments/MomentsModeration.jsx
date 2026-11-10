import { useEffect, useState, useCallback } from 'react'
import {
  Sparkles, RefreshCw, ThumbsUp, AlertTriangle, TrendingUp,
  Shield, Eye, CheckCircle, XCircle, Trash2
} from 'lucide-react'
import { getMomentsQueue, approveMoment, removeMoment,
         getTrendingMoments, getRepeatOffenders,
         getContentFlags, reviewContentFlag } from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import KpiCard from '../../../components/KpiCard'
import StatusBadge from '../../../components/StatusBadge'
import Avatar from '../../../components/Avatar'
import Skeleton from '../../../components/Skeleton'
import EmptyState from '../../../components/EmptyState'
import ConfirmModal from '../../../components/ConfirmModal'
import Modal from '../../../components/Modal'
import { formatDate, titleCase } from '../../../lib/format'

export default function MomentsModeration() {
  const toast = useToast()
  const [tab, setTab] = useState('queue')
  const [queueTab, setQueueTab] = useState('new')
  const [loading, setLoading] = useState(true)
  const [moments, setMoments] = useState([])
  const [trending, setTrending] = useState([])
  const [offenders, setOffenders] = useState([])
  const [flags, setFlags] = useState([])
  const [removeTarget, setRemoveTarget] = useState(null)
  const [removeReason, setRemoveReason] = useState('')
  const [removing, setRemoving] = useState(false)
  const [flagReviewTarget, setFlagReviewTarget] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [q, tr, of2, fl] = await Promise.all([
        getMomentsQueue({ type: queueTab }),
        getTrendingMoments(),
        getRepeatOffenders(),
        getContentFlags()
      ])
      setMoments(q.data?.items || q.data || [])
      setTrending(tr.data?.items || tr.data || [])
      setOffenders(of2.data?.items || of2.data || [])
      setFlags(fl.data?.items || fl.data || [])
    } catch { toast.error('Failed to load moments data') }
    finally { setLoading(false) }
  }, [queueTab])

  useEffect(() => { load() }, [load])

  const doApprove = async (id) => {
    try { await approveMoment(id); toast.success('Moment approved'); load() }
    catch { toast.error('Failed to approve') }
  }

  const doRemove = async () => {
    if (!removeTarget) return
    setRemoving(true)
    try {
      await removeMoment(removeTarget.id, { reason: removeReason })
      toast.success('Moment removed')
      setRemoveTarget(null); setRemoveReason('')
      load()
    } catch { toast.error('Failed to remove') }
    finally { setRemoving(false) }
  }

  const doFlagReview = async (dismiss) => {
    if (!flagReviewTarget) return
    try {
      await reviewContentFlag(flagReviewTarget.id, { dismiss: String(dismiss) })
      toast.success(dismiss ? 'Flag dismissed' : 'Flag reviewed')
      setFlagReviewTarget(null)
      load()
    } catch { toast.error('Failed to review flag') }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Moments Moderation</h2>
          <p className="mt-0.5 text-sm text-slate-600">Review and moderate social content — moments, comments, reactions</p>
        </div>
        <button onClick={load} className="btn-ghost self-start"><RefreshCw size={15} /> Refresh</button>
      </div>

      {/* Tabs */}
      <div className="card p-1.5 flex flex-wrap gap-1">
        {[{ key: 'queue', label: 'Content Queue', icon: Sparkles },
          { key: 'trending', label: 'Trending', icon: TrendingUp },
          { key: 'offenders', label: 'Repeat Offenders', icon: AlertTriangle },
          { key: 'flags', label: 'Content Flags', icon: Shield }
        ].map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${tab === t.key ? 'border-b-2 border-primary text-slate-600' : 'border-b-2 border-transparent text-slate-600 hover:text-slate-900 hover:bg-ink-600'}`}>
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>

      {/* Content Queue */}
      {tab === 'queue' && (
        <div className="space-y-4">
          <div className="card p-1.5 flex gap-1">
            {[{ key: 'new', label: 'New' }, { key: 'reported', label: 'Reported' }].map((t) => (
              <button key={t.key} onClick={() => setQueueTab(t.key)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${queueTab === t.key ? 'bg-ink-600 text-slate-900' : 'text-slate-600 hover:text-slate-900'}`}>
                {t.label}
              </button>
            ))}
          </div>

          {loading ? <Skeleton rows={6} cols={4} /> : moments.length === 0 ? (
            <EmptyState title={`No ${queueTab} moments`} description="Nothing to review right now." />
          ) : (
            <div className="space-y-3">
              {moments.map((m) => (
                <div key={m.id} className="card p-4">
                  <div className="flex items-start gap-3">
                    <Avatar name={m.userName} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm text-slate-900 font-medium">{m.userName || `User #${m.userId}`}</span>
                        <StatusBadge status={m.status?.toLowerCase()} />
                        <span className="text-xs text-slate-500">{formatDate(m.createdAt)}</span>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">{m.text || 'No text'}</p>
                      {m.mediaRefs && <p className="text-xs text-slate-500 mt-1">{Array.isArray(m.mediaRefs) ? m.mediaRefs.length : 0} media files</p>}
                      <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                        <span className="flex items-center gap-1"><ThumbsUp size={12} /> {m.likes || 0}</span>
                        <span>{m.comments || 0} comments</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => doApprove(m.id)} className="p-2 rounded-lg text-green-600 hover:bg-green-500/10 transition" title="Approve">
                        <CheckCircle size={16} />
                      </button>
                      <button onClick={() => setRemoveTarget(m)} className="p-2 rounded-lg text-red-600 hover:bg-red-500/10 transition" title="Remove">
                        <XCircle size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Trending */}
      {tab === 'trending' && (
        <div className="space-y-3">
          {loading ? <Skeleton rows={4} cols={3} /> : trending.length === 0 ? (
            <EmptyState title="No trending moments" description="Popular content will appear here." />
          ) : trending.map((m) => (
            <div key={m.id} className="card p-4 flex items-center gap-4">
              <div className="text-center min-w-[60px]">
                <p className="text-xl font-bold text-primary">{m.reactions || 0}</p>
                <p className="text-xs text-slate-500">reactions</p>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <Avatar name={m.userName} size="sm" />
                  <span className="text-sm text-slate-900">{m.userName || `User #${m.userId}`}</span>
                  <StatusBadge status={m.status?.toLowerCase()} />
                </div>
                <p className="text-sm text-slate-600 truncate">{m.text || 'No text'}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Repeat Offenders */}
      {tab === 'offenders' && (
        <div className="card overflow-hidden">
          {loading ? <Skeleton rows={4} cols={3} /> : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-line">
                      <th className="px-4 py-3 font-medium">User</th>
                      <th className="px-4 py-3 font-medium">Removed Content</th>
                      <th className="px-4 py-3 font-medium">Flags</th>
                      <th className="px-4 py-3 font-medium">Last Flagged</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {(offenders || []).map((o) => (
                      <tr key={o.userId} className="hover:bg-ink-600/50 transition">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Avatar name={o.userName} size="sm" />
                            <span className="text-slate-700">{o.userName || `User #${o.userId}`}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-red-600 font-medium">{o.removedCount || 0}</td>
                        <td className="px-4 py-3 text-amber-600">{o.flagCount || 0}</td>
                        <td className="px-4 py-3 text-xs text-slate-500">{formatDate(o.lastFlaggedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {(!offenders || offenders.length === 0) && <EmptyState title="No repeat offenders" description="Users with multiple content violations will appear here." />}
            </>
          )}
        </div>
      )}

      {/* Content Flags */}
      {tab === 'flags' && (
        <div className="space-y-3">
          {loading ? <Skeleton rows={4} cols={2} /> : flags.length === 0 ? (
            <EmptyState title="No open flags" description="Content flags requiring review will appear here." />
          ) : flags.map((f) => (
            <div key={f.id} className="card p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Shield size={14} className="text-amber-600" />
                  <span className="text-xs text-slate-500">Flag #{f.id} — {f.entityType} #{f.entityId}</span>
                  <StatusBadge status={f.status?.toLowerCase()} />
                </div>
                <span className="text-xs text-slate-500">{formatDate(f.createdAt)}</span>
              </div>
              <p className="text-sm text-slate-700 mb-3">{f.flagReason}</p>
              {f.status === 'OPEN' && (
                <div className="flex gap-2">
                  <button onClick={() => doFlagReview(true)} className="btn-ghost text-xs">Dismiss</button>
                  <button onClick={() => setFlagReviewTarget(f)} className="btn-primary text-xs">Review &amp; Act</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Remove Modal */}
      <Modal open={!!removeTarget} onClose={() => { setRemoveTarget(null); setRemoveReason('') }}
        title="Remove Moment" description="Provide a reason for removing this content." size="sm">
        <div className="space-y-3">
          {removeTarget && (
            <div className="card bg-ink-600 p-3">
              <p className="text-xs text-slate-500">Content by {removeTarget.userName || `User #${removeTarget.userId}`}</p>
              <p className="text-sm text-slate-700 mt-1 line-clamp-2">{removeTarget.text || 'No text'}</p>
            </div>
          )}
          <div>
            <label className="block text-xs text-slate-500 mb-1">Reason for removal *</label>
            <textarea value={removeReason} onChange={(e) => setRemoveReason(e.target.value)} rows={3}
              className="input-dark" placeholder="Explain why this content is being removed…" />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={() => { setRemoveTarget(null); setRemoveReason('') }} className="btn-ghost">Cancel</button>
          <button onClick={doRemove} disabled={removing || !removeReason.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-red-600 disabled:opacity-50">
            {removing ? 'Removing…' : 'Remove Content'}
          </button>
        </div>
      </Modal>

      {/* Flag Review Modal */}
      <ConfirmModal open={!!flagReviewTarget} onClose={() => setFlagReviewTarget(null)}
        onConfirm={() => doFlagReview(false)} title="Review Content Flag"
        description="Mark this flag as reviewed. The content will remain visible."
        confirmLabel="Mark Reviewed" />
    </div>
  )
}
