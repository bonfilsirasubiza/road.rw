const STYLES = {
  PENDING_ADMIN_REVIEW: { badge: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500', label: 'Pending Admin Review' },
  PENDING_VERIFICATION: { badge: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500', label: 'Pending Verification' },
  PENDING_APPROVAL: { badge: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500', label: 'Pending Approval' },
  DRAFT: { badge: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', label: 'Draft' },
  ACTIVE: { badge: 'bg-green-100 text-green-800', dot: 'bg-green-500', label: 'Active' },
  APPROVED: { badge: 'bg-green-100 text-green-800', dot: 'bg-green-500', label: 'Approved' },
  LIVE: { badge: 'bg-green-100 text-green-800', dot: 'bg-green-500', label: 'Live' },
  SUSPENDED: { badge: 'bg-red-100 text-red-800', dot: 'bg-red-500', label: 'Suspended' },
  REJECTED: { badge: 'bg-red-100 text-red-800', dot: 'bg-red-500', label: 'Rejected' },
  CONFIRMED: { badge: 'bg-green-100 text-green-800', dot: 'bg-green-500', label: 'Confirmed' },
  PENDING: { badge: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500', label: 'Pending' },
  COMPLETED: { badge: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', label: 'Completed' },
  CANCELLED: { badge: 'bg-red-100 text-red-800', dot: 'bg-red-500', label: 'Cancelled' }
}

export default function StatusBanner({ status }) {
  const s = STYLES[status] || { badge: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', label: status }
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.badge}`}>
      <span className={`h-2 w-2 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  )
}