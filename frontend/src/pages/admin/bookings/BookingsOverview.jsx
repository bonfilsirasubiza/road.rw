import { useEffect, useState, useCallback } from 'react'
import { CalendarCheck, RefreshCw, XCircle, AlertTriangle, Eye, Flag, ThumbsUp, ThumbsDown, UserRound } from 'lucide-react'
import { searchBookings, getBookingSummary, cancelBookingAction, flagNoshow, approveBooking, rejectBooking } from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import KpiCard from '../../../components/KpiCard'
import StatusBadge from '../../../components/StatusBadge'
import Avatar from '../../../components/Avatar'
import Skeleton from '../../../components/Skeleton'
import EmptyState from '../../../components/EmptyState'
import Drawer from '../../../components/Drawer'
import Pagination from '../../../components/Pagination'
import ConfirmModal from '../../../components/ConfirmModal'
import Modal from '../../../components/Modal'
import { formatDate, formatDateTime } from '../../../lib/format'

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'REQUESTED', label: 'Requested' },
  { key: 'PENDING_ADMIN_REVIEW', label: 'Pending Review' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'DECLINED', label: 'Declined' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'CANCELLED', label: 'Cancelled' }
]

const ACTIONABLE = ['REQUESTED', 'CONFIRMED', 'DECLINED']
const REVIEWABLE = ['PENDING_ADMIN_REVIEW']

export default function BookingsOverview() {
  const toast = useToast()
  const [tab, setTab] = useState('all')
  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState({})
  const [items, setItems] = useState([])
  const [page, setPage] = useState(0)
  const [total, setTotal] = useState(0)
  const [selected, setSelected] = useState(null)
  const [confirmCancel, setConfirmCancel] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [confirmFlag, setConfirmFlag] = useState(null)
  const [flagReason, setFlagReason] = useState('')
  const [flagging, setFlagging] = useState(false)
  const [confirmApprove, setConfirmApprove] = useState(null)
  const [approving, setApproving] = useState(false)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const size = 15

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, size }
      if (tab !== 'all') params.status = tab
      const [bRes, sRes] = await Promise.all([searchBookings(params), getBookingSummary()])
      setItems(bRes.data?.content || [])
      setTotal(bRes.data?.totalElements || 0)
      setSummary(sRes.data || {})
    } catch { toast.error('Failed to load bookings') }
    finally { setLoading(false) }
  }, [page, tab])

  useEffect(() => { load() }, [load])

  const doCancel = async () => {
    if (!confirmCancel) return
    setCancelling(true)
    try {
      await cancelBookingAction(confirmCancel.id, { reason: cancelReason })
      toast.success('Booking cancelled')
      setConfirmCancel(null); setCancelReason(''); load()
    } catch { toast.error('Failed to cancel') }
    finally { setCancelling(false) }
  }

  const doFlagNoshow = async () => {
    if (!confirmFlag) return
    setFlagging(true)
    try {
      await flagNoshow(confirmFlag.id, { reason: flagReason })
      toast.success('No-show flagged')
      setConfirmFlag(null); setFlagReason(''); load()
    } catch { toast.error('Failed to flag') }
    finally { setFlagging(false) }
  }

  const doApprove = async () => {
    if (!confirmApprove) return
    setApproving(true)
    try {
      await approveBooking(confirmApprove.id)
      toast.success('Guest booking approved')
      setConfirmApprove(null); load()
    } catch { toast.error('Failed to approve booking') }
    finally { setApproving(false) }
  }

  const doReject = async () => {
    if (!rejectTarget) return
    setRejecting(true)
    try {
      await rejectBooking(rejectTarget.id, { reason: rejectReason })
      toast.success('Guest booking rejected')
      setRejectTarget(null); setRejectReason(''); load()
    } catch { toast.error('Failed to reject booking') }
    finally { setRejecting(false) }
  }

  const clientLabel = (b) => {
    if (b.isGuest) return b.guestName || 'Guest'
    return `User #${b.clientUserId}`
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Bookings Overview</h2>
          <p className="mt-0.5 text-sm text-slate-600">Manage and monitor all bookings across providers, including guest checkouts</p>
        </div>
        <button onClick={load} className="btn-ghost self-start"><RefreshCw size={15} /> Refresh</button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard label="Total Bookings" value={summary.total || 0} icon={CalendarCheck} iconTone="primary" footer={<p className="text-xs text-slate-500">All time</p>} />
        <KpiCard label="Pending Review" value={summary.PENDING_ADMIN_REVIEW || 0} icon={ThumbsUp} iconTone="warning" footer={<p className="text-xs text-slate-500">Guest checkouts</p>} />
        <KpiCard label="Requested" value={summary.REQUESTED || 0} icon={CalendarCheck} iconTone="info" footer={<p className="text-xs text-slate-500">Awaiting confirmation</p>} />
        <KpiCard label="Confirmed" value={summary.CONFIRMED || 0} icon={CalendarCheck} iconTone="success" footer={<p className="text-xs text-slate-500">Booked</p>} />
        <KpiCard label="Completed" value={summary.COMPLETED || 0} icon={CalendarCheck} iconTone="brand" footer={<p className="text-xs text-slate-500">Delivered</p>} />
        <KpiCard label="Cancelled" value={summary.CANCELLED || 0} icon={XCircle} iconTone="danger" footer={<p className="text-xs text-slate-500">By users or admins</p>} />
      </div>

      {/* Tabs */}
      <div className="card p-1.5 flex flex-wrap gap-1">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => { setTab(t.key); setPage(0) }}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${tab === t.key ? 'border-b-2 border-primary text-slate-600' : 'border-b-2 border-transparent text-slate-600 hover:text-slate-900 hover:bg-ink-600'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {loading ? <Skeleton rows={6} cols={6} /> : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-line">
                  <th className="px-4 py-3 font-medium">Reference</th>
                  <th className="px-4 py-3 font-medium">Client</th>
                  <th className="px-4 py-3 font-medium">Provider</th>
                  <th className="px-4 py-3 font-medium">Experience</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Guests</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((b) => (
                  <tr key={b.id} className="hover:bg-ink-600/50 transition cursor-pointer" onClick={() => setSelected(b)}>
                    <td className="px-4 py-3">
                      <span className="font-mono text-primary text-xs bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20">{b.reference}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {b.isGuest ? <UserRound size={16} className="text-amber-500 shrink-0" /> : <Avatar size="sm" />}
                        <span className="text-slate-700">{clientLabel(b)}</span>
                        {b.isGuest && <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200">guest</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar size="sm" />
                        <span className="text-slate-700">{b.providerName || `#${b.providerUserId}`}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{b.listingTitle || `#${b.listingId}`}</td>
                    <td className="px-4 py-3"><StatusBadge status={b.status?.toLowerCase()} /></td>
                    <td className="px-4 py-3 text-slate-600">{b.guests || 1}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => setSelected(b)} className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-ink-600 transition" title="View details">
                          <Eye size={15} />
                        </button>
                        {REVIEWABLE.includes(b.status) && (
                          <>
                            <button onClick={() => setConfirmApprove(b)} className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-500/10 transition" title="Approve">
                              <ThumbsUp size={15} />
                            </button>
                            <button onClick={() => { setRejectTarget(b); setRejectReason('') }} className="p-1.5 rounded-lg text-red-600 hover:bg-red-500/10 transition" title="Reject">
                              <ThumbsDown size={15} />
                            </button>
                          </>
                        )}
                        {ACTIONABLE.includes(b.status) && (
                          <>
                            <button onClick={() => setConfirmCancel(b)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-500/10 transition" title="Cancel">
                              <XCircle size={15} />
                            </button>
                            <button onClick={() => setConfirmFlag(b)} className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-500/10 transition" title="Flag No-show">
                              <Flag size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {items.length === 0 && <EmptyState title="No bookings found" description="Bookings will appear here once users start booking experiences." />}
          <div className="px-4 py-3 border-t border-line">
            <Pagination page={page} size={size} totalElements={total} onPageChange={setPage} />
          </div>
        </div>
      )}

      {/* Detail Drawer */}
      <Drawer open={!!selected} onClose={() => setSelected(null)} title={`Booking ${selected?.reference || ''}`} width="lg">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="card p-3 text-center"><p className="text-xs text-slate-500">Status</p><div className="mt-1"><StatusBadge status={selected.status?.toLowerCase()} /></div></div>
              <div className="card p-3 text-center"><p className="text-xs text-slate-500">Guests</p><p className="text-lg text-slate-900 font-bold mt-1">{selected.guests || 1}</p></div>
              <div className="card p-3 text-center"><p className="text-xs text-slate-500">Experience</p><p className="text-sm text-slate-900 mt-1">{selected.listingTitle || `#${selected.listingId}`}</p></div>
              <div className="card p-3 text-center"><p className="text-xs text-slate-500">Provider</p><p className="text-sm text-slate-900 mt-1">{selected.providerName || `User #${selected.providerUserId}`}</p></div>
              <div className="card p-3 text-center"><p className="text-xs text-slate-500">Slot</p><p className="text-sm text-slate-900 mt-1">{formatDateTime(selected.slotStart)} ({selected.slotId})</p></div>
              <div className="card p-3 text-center"><p className="text-xs text-slate-500">Created</p><p className="text-sm text-slate-900 mt-1">{formatDate(selected.createdAt)}</p></div>
            </div>

            {selected.isGuest ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-700">
                  <UserRound className="h-3.5 w-3.5" /> Guest booking (no account)
                </p>
                <div className="mt-2 grid grid-cols-2 gap-3 text-sm">
                  <div><p className="text-xs text-slate-500">Name</p><p className="font-semibold text-slate-900">{selected.guestName || '—'}</p></div>
                  <div><p className="text-xs text-slate-500">Phone</p><p className="font-semibold text-slate-900">{selected.guestPhone || '—'}</p></div>
                  <div className="col-span-2"><p className="text-xs text-slate-500">Email</p><p className="font-semibold text-slate-900 break-all">{selected.guestEmail || '—'}</p></div>
                </div>
              </div>
            ) : (
              <div className="card p-3"><p className="text-xs text-slate-500">Client</p><p className="text-sm text-slate-900 mt-1">User #{selected.clientUserId}</p></div>
            )}

            <div className="card p-3"><p className="text-xs text-slate-500">Note</p><p className="text-sm text-slate-900 mt-1">{selected.note || '—'}</p></div>

            {REVIEWABLE.includes(selected.status) && (
              <div className="flex gap-2.5 pt-1">
                <button onClick={() => { setConfirmApprove(selected) }}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-emerald-600">
                  <ThumbsUp size={15} /> Approve booking
                </button>
                <button onClick={() => { setRejectTarget(selected); setRejectReason('') }}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-red-600">
                  <ThumbsDown size={15} /> Reject booking
                </button>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Cancel Modal */}
      <Modal open={!!confirmCancel} onClose={() => { setConfirmCancel(null); setCancelReason('') }}
        title="Cancel Booking" size="sm">
        <div className="space-y-3">
          <p className="text-sm text-slate-600">Cancel booking <strong className="text-slate-900 font-mono">{confirmCancel?.reference}</strong>?</p>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Reason *</label>
            <textarea value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} rows={3}
              className="input-dark" placeholder="Reason for cancellation…" />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={() => { setConfirmCancel(null); setCancelReason('') }} className="btn-ghost">Back</button>
          <button onClick={doCancel} disabled={cancelling || !cancelReason.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-red-600 disabled:opacity-50">
            {cancelling ? 'Cancelling…' : 'Cancel Booking'}
          </button>
        </div>
      </Modal>

      {/* Flag No-show Modal */}
      <Modal open={!!confirmFlag} onClose={() => { setConfirmFlag(null); setFlagReason('') }}
        title="Flag No-show / Dispute" size="sm">
        <div className="space-y-3">
          <p className="text-sm text-slate-600">Flag booking <strong className="text-slate-900 font-mono">{confirmFlag?.reference}</strong> as no-show or dispute.</p>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Reason *</label>
            <textarea value={flagReason} onChange={(e) => setFlagReason(e.target.value)} rows={3}
              className="input-dark" placeholder="Describe the no-show or dispute…" />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={() => { setConfirmFlag(null); setFlagReason('') }} className="btn-ghost">Back</button>
          <button onClick={doFlagNoshow} disabled={flagging || !flagReason.trim()}
            className="btn-primary">{flagging ? 'Flagging…' : 'Flag'}</button>
        </div>
      </Modal>

      {/* Approve Modal */}
      <Modal open={!!confirmApprove} onClose={() => setConfirmApprove(null)}
        title="Approve Guest Booking" size="sm">
        <div className="space-y-3">
          <p className="text-sm text-slate-600">
            Approve guest booking <strong className="text-slate-900 font-mono">{confirmApprove?.reference}</strong>?
            The guest will be notified and the slot stays locked for this booking.
          </p>
        </div>
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={() => setConfirmApprove(null)} className="btn-ghost">Back</button>
          <button onClick={doApprove} disabled={approving}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-emerald-600 disabled:opacity-50">
            {approving ? 'Approving…' : 'Approve booking'}
          </button>
        </div>
      </Modal>

      {/* Reject Modal */}
      <Modal open={!!rejectTarget} onClose={() => { setRejectTarget(null); setRejectReason('') }}
        title="Reject Guest Booking" size="sm">
        <div className="space-y-3">
          <p className="text-sm text-slate-600">
            Reject guest booking <strong className="text-slate-900 font-mono">{rejectTarget?.reference}</strong>?
            The slot will be released and the guest will be emailed the reason.
          </p>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Reason *</label>
            <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={3}
              className="input-dark" placeholder="Why is this booking being rejected?" />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={() => { setRejectTarget(null); setRejectReason('') }} className="btn-ghost">Back</button>
          <button onClick={doReject} disabled={rejecting || !rejectReason.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-red-600 disabled:opacity-50">
            {rejecting ? 'Rejecting…' : 'Reject booking'}
          </button>
        </div>
      </Modal>
    </div>
  )
}