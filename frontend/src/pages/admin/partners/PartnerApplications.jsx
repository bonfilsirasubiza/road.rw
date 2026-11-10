import { useEffect, useState, useCallback } from 'react'
import { Handshake, RefreshCw, CheckCircle, XCircle, AlertCircle } from 'lucide-react'
import { listPartners, approvePartner, rejectPartner } from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import StatusBadge from '../../../components/StatusBadge'
import Avatar from '../../../components/Avatar'
import Skeleton from '../../../components/Skeleton'
import EmptyState from '../../../components/EmptyState'
import Modal from '../../../components/Modal'
import ConfirmModal from '../../../components/ConfirmModal'
import { formatDateTime } from '../../../lib/format'

const REASON_MAX = 1000

const KIND_OPTIONS = [
  { key: '', label: 'All Types' },
  { key: 'PROVIDER', label: 'Providers' },
  { key: 'ORGANISATION_AGENCY', label: 'Organisations' }
]

export default function PartnerApplications() {
  const toast = useToast()
  const [loading, setLoading] = useState(true)
  const [applications, setApplications] = useState([])
  const [kind, setKind] = useState('')
  const [pendingOnly, setPendingOnly] = useState(true)
  const [approveTarget, setApproveTarget] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [reason, setReason] = useState('')
  const [acting, setActing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = { kind, pendingOnly }
      const res = await listPartners(params)
      setApplications(res.data || [])
    } catch {
      toast.error('Failed to load partner applications')
    } finally {
      setLoading(false)
    }
  }, [kind, pendingOnly, toast])

  useEffect(() => { load() }, [load])

  const patchRow = (userId, changes) =>
    setApplications((prev) => prev.map((a) => (a.userId === userId ? { ...a, ...changes } : a)))

  const doApprove = async () => {
    if (!approveTarget) return
    setActing(true)
    try {
      await approvePartner(approveTarget.userId)
      toast.success(`${approveTarget.businessName} approved`)
      patchRow(approveTarget.userId, { status: 'ACTIVE', userStatus: 'ACTIVE', verified: true, rejectionReason: null })
    } catch (e) {
      toast.error(e?.response?.data?.message || `Could not approve ${approveTarget.businessName}`)
    } finally {
      setActing(false)
      setApproveTarget(null)
    }
  }

  const openReject = (a) => {
    setReason('')
    setRejectTarget(a)
  }

  const doReject = async () => {
    if (!rejectTarget) return
    const trimmed = reason.trim()
    if (!trimmed) {
      toast.error('A rejection reason is required')
      return
    }
    setActing(true)
    try {
      await rejectPartner(rejectTarget.userId, trimmed)
      toast.success(`${rejectTarget.businessName} rejected`)
      patchRow(rejectTarget.userId, { status: 'REJECTED', rejectionReason: trimmed })
    } catch (e) {
      toast.error(e?.response?.data?.message || `Could not reject ${rejectTarget.businessName}`)
    } finally {
      setActing(false)
      setRejectTarget(null)
      setReason('')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
            <Handshake className="h-5 w-5 text-primary" /> Partner Applications
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Approve or reject provider and organisation applications submitted from the public signup.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-primary focus:outline-none dark:bg-white/5 dark:text-slate-200"
          >
            {KIND_OPTIONS.map((o) => (
              <option key={o.key} value={o.key}>{o.label}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 dark:bg-white/5 dark:text-slate-200">
            <input
              type="checkbox"
              checked={pendingOnly}
              onChange={(e) => setPendingOnly(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            Pending only
          </label>
          <button
            onClick={load}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
        </div>
      ) : applications.length === 0 ? (
        <EmptyState
          icon={<Handshake className="h-10 w-10 text-primary" />}
          title="No applications here"
          description="New provider and organisation applications will appear here for review."
        />
      ) : (
        <div className="space-y-3">
          {applications.map((a) => (
            <div
              key={a.userId}
              className={`rounded-xl border p-4 shadow-sm ${
                a.status === 'REJECTED'
                  ? 'border-red-100 bg-red-50/50'
                  : a.status === 'ACTIVE'
                    ? 'border-green-100 bg-green-50/50'
                    : 'border-slate-200 bg-white dark:border-white/10 dark:bg-white/5'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar name={a.businessName} size="md" />
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{a.businessName}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {a.businessName === a.username ? a.username : `${a.username} · ${a.email}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={a.status} />
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">
                    {a.type === 'ORGANISATION_AGENCY' ? 'Organisation' : 'Provider'}
                  </span>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Applied {formatDateTime(a.createdAt)}
                  {a.country ? ` · ${a.country}` : ''}
                  {a.city ? `, ${a.city}` : ''}
                </p>
                <div className="flex items-center gap-2">
                  {a.status === 'PENDING_ADMIN_REVIEW' && (
                    <>
                      <button
                        onClick={() => setApproveTarget(a)}
                        className="flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700"
                      >
                        <CheckCircle className="h-4 w-4" /> Approve
                      </button>
                      <button
                        onClick={() => openReject(a)}
                        className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 dark:bg-transparent"
                      >
                        <XCircle className="h-4 w-4" /> Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
              {a.status === 'REJECTED' && a.rejectionReason && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span><span className="font-semibold">Reason: </span>{a.rejectionReason}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={!!approveTarget}
        title="Approve application?"
        description={`Are you sure you want to approve ${approveTarget?.businessName}? The account holder will be notified and can start using their account.`}
        confirmLabel="Approve"
        loading={acting}
        onConfirm={doApprove}
        onClose={() => setApproveTarget(null)}
      />

      <Modal
        open={!!rejectTarget}
        onClose={() => (acting ? null : setRejectTarget(null))}
        title="Reject application"
        description={`Tell ${rejectTarget?.businessName} why their application was not approved. They will see this reason and can re-apply.`}
        footer={
          <>
            <button
              onClick={() => setRejectTarget(null)}
              disabled={acting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              onClick={doReject}
              disabled={acting || !reason.trim()}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {acting ? 'Rejecting…' : 'Reject application'}
            </button>
          </>
        }
      >
        <label htmlFor="reject-reason" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
          Reason for rejection
        </label>
        <textarea
          id="reject-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value.slice(0, REASON_MAX))}
          rows={4}
          autoFocus
          placeholder="e.g. The business registration document could not be verified."
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary dark:border-white/10 dark:bg-white/5 dark:text-slate-100"
        />
        <p className="mt-1 text-right text-xs text-slate-400">{reason.length}/{REASON_MAX}</p>
      </Modal>
    </div>
  )
}