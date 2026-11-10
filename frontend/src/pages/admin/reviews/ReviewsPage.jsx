import { useEffect, useState, useCallback, useMemo } from 'react'
import {
  Star,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Eye,
  RefreshCw,
  Search,
  Link,
  RotateCcw,
  ChevronRight,
  Flag,
  MessageSquare,
  Clock
} from 'lucide-react'
import {
  listReviews,
  approveReview,
  removeReview,
  getLinkedTransaction,
  recalculateRating
} from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import KpiCard from '../../../components/KpiCard'
import DataTable from '../../../components/DataTable'
import StatusBadge from '../../../components/StatusBadge'
import Avatar from '../../../components/Avatar'
import Drawer from '../../../components/Drawer'
import Modal from '../../../components/Modal'
import ConfirmModal from '../../../components/ConfirmModal'
import Skeleton from '../../../components/Skeleton'
import EmptyState from '../../../components/EmptyState'
import Pagination from '../../../components/Pagination'
import { formatDateTime, titleCase } from '../../../lib/format'

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'PUBLISHED', label: 'Published' },
  { key: 'REPORTED', label: 'Reported' }
]

const STAR_COLORS = ['#E84A3D', '#E84A3D', '#E84A3D', '#E84A3D', '#E84A3D']

export default function ReviewsPage() {
  const toast = useToast()
  const [tab, setTab] = useState('all')
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const size = 20

  const [selectedReview, setSelectedReview] = useState(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [linkedTxn, setLinkedTxn] = useState(null)
  const [loadingLinked, setLoadingLinked] = useState(false)

  const [removeModal, setRemoveModal] = useState(null)
  const [removeReason, setRemoveReason] = useState('')
  const [processingAction, setProcessingAction] = useState(false)

  const statusFilter = tab === 'all' ? '' : tab === 'REPORTED' ? '' : tab

  const loadReviews = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, size }
      if (statusFilter) params.status = statusFilter
      const r = await listReviews(params)
      let items = r.data.content || []
      if (tab === 'REPORTED') {
        items = items.filter((rev) => rev.reportCount > 0)
      }
      setReviews(items)
      setTotalElements(tab === 'REPORTED' ? items.length : (r.data.totalElements || 0))
    } catch {
      toast.error('Failed to load reviews')
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, tab, toast])

  useEffect(() => {
    loadReviews()
  }, [loadReviews])

  const openDetail = async (review) => {
    setSelectedReview(review)
    setDrawerOpen(true)
    setLinkedTxn(null)
    if (review.linkedBookingOrConnectionId) {
      setLoadingLinked(true)
      try {
        const r = await getLinkedTransaction(review.id)
        setLinkedTxn(r.data)
      } catch { /* ignore */ }
      finally { setLoadingLinked(false) }
    }
  }

  const handleApprove = async (review) => {
    setProcessingAction(true)
    try {
      await approveReview(review.id)
      toast.success('Review approved and published')
      setDrawerOpen(false)
      loadReviews()
    } catch {
      toast.error('Failed to approve review')
    } finally {
      setProcessingAction(false)
    }
  }

  const handleRemove = async () => {
    if (!removeReason.trim()) {
      toast.error('Please provide a reason for removing this review')
      return
    }
    setProcessingAction(true)
    try {
      const r = await removeReview(removeModal.id, { reason: removeReason })
      toast.success(`Review removed. New average rating: ${r.data.newAverageRating}`)
      setRemoveModal(null)
      setRemoveReason('')
      setDrawerOpen(false)
      loadReviews()
    } catch {
      toast.error('Failed to remove review')
    } finally {
      setProcessingAction(false)
    }
  }

  const renderStars = (rating) => (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={14}
          className={i < rating ? 'text-primary fill-primary' : 'text-slate-600'}
        />
      ))}
      <span className="ml-1.5 text-xs text-slate-600">{rating}/5</span>
    </div>
  )

  const columns = [
    {
      key: 'authorUserId',
      header: 'Reviewer',
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={`User ${r.authorUserId}`} size="sm" />
          <span className="text-slate-700">User #{r.authorUserId}</span>
        </div>
      )
    },
    {
      key: 'targetType',
      header: 'Target',
      render: (r) => (
        <div>
          <span className="text-xs text-slate-500">{titleCase(r.targetType)}</span>
          <span className="text-xs text-slate-600 ml-1">#{r.targetId}</span>
        </div>
      )
    },
    { key: 'rating', header: 'Rating', render: (r) => renderStars(r.rating) },
    {
      key: 'text',
      header: 'Review',
      render: (r) => <span className="text-slate-700 text-xs truncate max-w-xs block">{r.text}</span>
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status.toLowerCase()} dot /> },
    {
      key: 'reportCount',
      header: 'Reports',
      render: (r) => r.reportCount > 0 ? (
        <span className="inline-flex items-center gap-1 text-xs text-danger">
          <Flag size={12} /> {r.reportCount}
        </span>
      ) : <span className="text-xs text-slate-600">0</span>
    },
    {
      key: 'createdAt',
      header: 'Date',
      render: (r) => <span className="text-xs text-slate-600">{formatDateTime(r.createdAt)}</span>
    },
    {
      key: '_action',
      header: '',
      render: (r) => (
        <div className="flex items-center gap-1">
          {r.status === 'PENDING' && (
            <button
              onClick={(e) => { e.stopPropagation(); handleApprove(r) }}
              className="rounded-lg p-1.5 text-slate-500 hover:text-success hover:bg-success/10 transition"
              title="Approve"
            >
              <CheckCircle size={15} />
            </button>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); openDetail(r) }}
            className="text-primary hover:text-slate-900 transition p-1"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )
    }
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Reviews &amp; Feedback</h2>
          <p className="mt-0.5 text-sm text-slate-600">Moderate reviews, verify linked transactions, and manage ratings</p>
        </div>
        <button onClick={loadReviews} className="btn-ghost self-start sm:self-auto">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Total Reviews" value={totalElements} icon={MessageSquare} iconTone="primary" />
        <KpiCard label="Pending Review" value={reviews.filter((r) => r.status === 'PENDING').length} icon={Clock} iconTone="warning" />
        <KpiCard label="Published" value={reviews.filter((r) => r.status === 'PUBLISHED').length} icon={CheckCircle} iconTone="success" />
        <KpiCard label="Reported" value={reviews.filter((r) => r.reportCount > 0).length} icon={Flag} iconTone="danger" />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 flex-wrap">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => { setTab(t.key); setPage(0) }}
            className={`rounded-full border px-4 py-1.5 text-xs font-medium transition ${
              tab === t.key ? 'border-primary bg-primary/10 text-primary' : 'border-line text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <Skeleton rows={10} cols={7} />
      ) : reviews.length === 0 ? (
        <EmptyState title="No reviews found" description="No reviews match your current filters." icon={Star} />
      ) : (
        <>
          <DataTable columns={columns} data={reviews} onRowClick={openDetail} />
          <Pagination page={page} size={size} totalElements={totalElements} onPageChange={setPage} />
        </>
      )}

      {/* Review Detail Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => { setDrawerOpen(false); setSelectedReview(null); setLinkedTxn(null) }}
        title={`Review #${selectedReview?.id || ''}`}
        description={selectedReview ? `By User #${selectedReview.authorUserId}` : ''}
        width="lg"
        footer={selectedReview && (
          <div className="flex gap-2">
            {selectedReview.status !== 'PUBLISHED' && (
              <button
                onClick={() => handleApprove(selectedReview)}
                disabled={processingAction}
                className="btn-primary text-xs"
              >
                {processingAction ? 'Working...' : 'Approve'}
              </button>
            )}
            {selectedReview.status !== 'REMOVED' && (
              <button
                onClick={() => { setRemoveModal(selectedReview); setRemoveReason('') }}
                disabled={processingAction}
                className="btn-primary text-xs bg-danger hover:opacity-90"
              >
                Remove
              </button>
            )}
          </div>
        )}
      >
        {selectedReview && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2 items-center">
              <StatusBadge status={selectedReview.status.toLowerCase()} dot />
              {renderStars(selectedReview.rating)}
              {selectedReview.reportCount > 0 && (
                <span className="inline-flex items-center gap-1 text-xs text-danger">
                  <Flag size={12} /> {selectedReview.reportCount} report(s)
                </span>
              )}
            </div>

            <div className="rounded-xl border border-line bg-ink-DEFAULT/50 p-4">
              <p className="text-xs text-slate-500 mb-1">Review Text</p>
              <p className="text-sm text-slate-600 leading-relaxed">{selectedReview.text}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <InfoBlock label="Reviewer" value={`User #${selectedReview.authorUserId}`} />
              <InfoBlock label="Target" value={`${titleCase(selectedReview.targetType)} #${selectedReview.targetId}`} />
              <InfoBlock label="Created" value={formatDateTime(selectedReview.createdAt)} />
              <InfoBlock label="Review ID" value={`#${selectedReview.id}`} />
            </div>

            {/* Linked Transaction */}
            <div className="rounded-xl border border-line bg-ink-DEFAULT/50 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Link size={14} className="text-accent" />
                <p className="text-xs font-medium text-slate-600">Linked Transaction</p>
              </div>
              {loadingLinked ? (
                <div className="h-4 w-32 rounded bg-ink-600 animate-pulse" />
              ) : linkedTxn?.linked ? (
                <div>
                  <p className="text-sm text-slate-900">Booking/Connection #{linkedTxn.bookingOrConnectionId}</p>
                  <p className="text-xs text-slate-500 mt-1">This review is linked to a verified transaction.</p>
                </div>
              ) : (
                <p className="text-sm text-slate-500">No linked transaction found for this review.</p>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* Remove Review Modal */}
      <Modal
        open={!!removeModal}
        onClose={processingAction ? undefined : () => { setRemoveModal(null); setRemoveReason('') }}
        title={`Remove Review #${removeModal?.id || ''}`}
        description="This action will be audit-logged and will trigger a rating recalculation."
        size="md"
        footer={
          <>
            <button onClick={() => { setRemoveModal(null); setRemoveReason('') }} disabled={processingAction} className="btn-ghost">Cancel</button>
            <button
              onClick={handleRemove}
              disabled={processingAction || !removeReason.trim()}
              className="btn-primary bg-danger hover:opacity-90"
            >
              {processingAction ? 'Working…' : 'Remove Review'}
            </button>
          </>
        }
      >
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-600">Reason (required)</span>
          <textarea
            value={removeReason}
            onChange={(e) => setRemoveReason(e.target.value)}
            rows={4}
            placeholder="Provide a reason for removing this review..."
            className="input-dark resize-none"
          />
        </label>
      </Modal>
    </div>
  )
}

function InfoBlock({ label, value }) {
  return (
    <div className="rounded-lg border border-line bg-ink-DEFAULT/40 px-3.5 py-2.5">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-slate-900">{value}</p>
    </div>
  )
}
