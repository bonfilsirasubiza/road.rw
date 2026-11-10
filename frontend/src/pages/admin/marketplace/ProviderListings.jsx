import { useEffect, useState, useCallback } from 'react'
import { Briefcase, RefreshCw, CheckCircle, XCircle, Pause, AlertTriangle, Eye, Search } from 'lucide-react'
import { searchListings, approveListing, rejectListing, suspendListing } from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import StatusBadge from '../../../components/StatusBadge'
import Skeleton from '../../../components/Skeleton'
import EmptyState from '../../../components/EmptyState'
import Drawer from '../../../components/Drawer'
import ConfirmModal from '../../../components/ConfirmModal'
import Modal from '../../../components/Modal'
import { formatDate } from '../../../lib/format'

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'PENDING_APPROVAL', label: 'Pending' },
  { key: 'LIVE', label: 'Live' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'ARCHIVED', label: 'Archived' }
]

export default function ProviderListings() {
  const toast = useToast()
  const [tab, setTab] = useState('all')
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [categoryFilter, setCategoryFilter] = useState('')
  const [selected, setSelected] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [confirmAction, setConfirmAction] = useState(null)
  const [acting, setActing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (tab !== 'all') params.status = tab
      if (categoryFilter) params.category = categoryFilter
      const res = await searchListings(params)
      const data = res.data || []
      setItems(data)
    } catch { toast.error('Failed to load listings') }
    finally { setLoading(false) }
  }, [tab, categoryFilter])

  useEffect(() => { load() }, [load])

  const doApprove = async (id) => {
    try { await approveListing(id); toast.success('Listing approved'); load() }
    catch { toast.error('Failed to approve') }
  }

  const doReject = async () => {
    if (!rejectTarget) return
    setRejecting(true)
    try {
      await rejectListing(rejectTarget.id, { reason: rejectReason })
      toast.success('Listing rejected')
      setRejectTarget(null); setRejectReason(''); load()
    } catch { toast.error('Failed to reject') }
    finally { setRejecting(false) }
  }

  const doSuspend = async () => {
    if (!confirmAction) return
    setActing(true)
    try {
      await suspendListing(confirmAction.id)
      toast.success('Listing suspended')
      setConfirmAction(null); load()
    } catch { toast.error('Failed to suspend') }
    finally { setActing(false) }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Service Listings</h2>
          <p className="mt-0.5 text-sm text-slate-600">Review, approve, and manage provider service listings</p>
        </div>
        <button onClick={load} className="btn-ghost self-start"><RefreshCw size={15} /> Refresh</button>
      </div>

      {/* Tabs */}
      <div className="card p-1.5 flex flex-wrap gap-1">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${tab === t.key ? 'border-b-2 border-primary text-slate-600' : 'border-b-2 border-transparent text-slate-600 hover:text-slate-900 hover:bg-ink-600'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}
            placeholder="Filter by category (e.g. WELLNESS)…" className="input-dark pl-9" />
        </div>
      </div>

      {loading ? <Skeleton rows={6} cols={5} /> : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-line">
                  <th className="px-4 py-3 font-medium">Listing</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Duration</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((l) => (
                  <tr key={l.id} className="hover:bg-ink-600/50 transition">
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-sm text-slate-900 font-medium">{l.title}</p>
                        <p className="text-xs text-slate-500">{l.locationName || '—'}{l.paused ? ' · Paused' : ''}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={l.category?.toLowerCase()} /></td>
                    <td className="px-4 py-3 text-slate-900">{l.currency} ${l.price}</td>
                    <td className="px-4 py-3 text-slate-600">{l.durationMinutes} min</td>
                    <td className="px-4 py-3"><StatusBadge status={l.status?.toLowerCase()} /></td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => setSelected(l)} className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-ink-600 transition" title="View details">
                          <Eye size={15} />
                        </button>
                        {l.status === 'PENDING_APPROVAL' && (
                          <>
                            <button onClick={() => doApprove(l.id)} className="p-1.5 rounded-lg text-green-600 hover:bg-green-500/10 transition" title="Approve">
                              <CheckCircle size={15} />
                            </button>
                            <button onClick={() => setRejectTarget(l)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-500/10 transition" title="Reject">
                              <XCircle size={15} />
                            </button>
                          </>
                        )}
                        {l.status === 'LIVE' && !l.paused && (
                          <button onClick={() => setConfirmAction(l)} className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-500/10 transition" title="Suspend">
                            <Pause size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {items.length === 0 && <EmptyState title="No listings found" description="Service listings will appear here." />}
        </div>
      )}

      {/* Detail Drawer */}
      <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected?.title || 'Listing Details'} width="lg">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="card p-3 text-center"><p className="text-xs text-slate-500">Category</p><StatusBadge status={selected.category?.toLowerCase()} className="mt-1" /></div>
              <div className="card p-3 text-center"><p className="text-xs text-slate-500">Status</p><StatusBadge status={selected.status?.toLowerCase()} className="mt-1" /></div>
              <div className="card p-3 text-center"><p className="text-xs text-slate-500">Price</p><p className="text-sm text-slate-900 font-medium mt-1">{selected.currency} ${selected.price}</p></div>
              <div className="card p-3 text-center"><p className="text-xs text-slate-500">Duration</p><p className="text-sm text-slate-900 font-medium mt-1">{selected.durationMinutes} min</p></div>
            </div>
            {selected.paused && (
              <div className="card border border-amber-500/30 bg-amber-500/5 p-4">
                <div className="flex items-center gap-2 mb-1">
                  <AlertTriangle size={14} className="text-amber-600" />
                  <p className="text-sm font-medium text-amber-600">Listing Paused</p>
                </div>
                <p className="text-xs text-slate-600">This listing is paused and hidden from new bookings.</p>
              </div>
            )}
            <div className="card p-3"><p className="text-xs text-slate-500">Location</p><p className="text-sm text-slate-900 mt-1">{selected.locationName || '—'}</p></div>
            <div className="card p-3"><p className="text-xs text-slate-500">Provider User ID</p><p className="text-sm text-slate-900 mt-1">#{selected.providerUserId}</p></div>
            <div className="card p-3"><p className="text-xs text-slate-500">Created</p><p className="text-sm text-slate-900 mt-1">{formatDate(selected.createdAt)}</p></div>
          </div>
        )}
      </Drawer>

      {/* Reject Modal */}
      <Modal open={!!rejectTarget} onClose={() => { setRejectTarget(null); setRejectReason('') }}
        title="Reject Listing" size="sm">
        <div className="space-y-3">
          <p className="text-sm text-slate-600">Provide a reason for rejecting <strong className="text-slate-900">{rejectTarget?.title}</strong>.</p>
          <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={3}
            className="input-dark" placeholder="Reason for rejection…" />
        </div>
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={() => { setRejectTarget(null); setRejectReason('') }} className="btn-ghost">Cancel</button>
          <button onClick={doReject} disabled={rejecting || !rejectReason.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-red-600 disabled:opacity-50">
            {rejecting ? 'Rejecting…' : 'Reject Listing'}
          </button>
        </div>
      </Modal>

      {/* Suspend Confirm */}
      <ConfirmModal open={!!confirmAction} onClose={() => setConfirmAction(null)}
        onConfirm={doSuspend} title="Suspend Listing"
        description={`Are you sure you want to suspend "${confirmAction?.title}"? This listing will be hidden from users.`}
        confirmLabel={acting ? 'Suspending…' : 'Suspend'} danger loading={acting} />
    </div>
  )
}
