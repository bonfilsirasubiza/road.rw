import { useEffect, useState, useCallback } from 'react'
import { Users, RefreshCw, CheckCircle, XCircle, ShieldCheck, ShieldOff, Star, TrendingUp, UserPlus } from 'lucide-react'
import { listProviders, verifyProvider, rejectProvider, suspendProviderAction, reinstateProviderAction, getProviderPerformance, createAdminAccount } from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import KpiCard from '../../../components/KpiCard'
import StatusBadge from '../../../components/StatusBadge'
import Avatar from '../../../components/Avatar'
import Skeleton from '../../../components/Skeleton'
import EmptyState from '../../../components/EmptyState'
import Drawer from '../../../components/Drawer'
import ConfirmModal from '../../../components/ConfirmModal'
import CreateAccountModal from '../../../components/CreateAccountModal'
import { formatDate } from '../../../lib/format'

const STATUS_OPTIONS = [
  { key: '', label: 'All Statuses' },
  { key: 'PENDING_ADMIN_REVIEW', label: 'Pending Admin Review' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'SUSPENDED', label: 'Suspended' },
  { key: 'REJECTED', label: 'Rejected' }
]

export default function ProvidersPage() {
  const toast = useToast()
  const [loading, setLoading] = useState(true)
  const [providers, setProviders] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [selected, setSelected] = useState(null)
  const [performance, setPerformance] = useState(null)
  const [confirmAction, setConfirmAction] = useState(null)
  const [acting, setActing] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = statusFilter ? { status: statusFilter } : {}
      const res = await listProviders(params)
      setProviders(res.data || [])
    } catch { toast.error('Failed to load providers') }
    finally { setLoading(false) }
  }, [statusFilter])

  useEffect(() => { load() }, [load])

  const openDetail = async (p) => {
    setSelected(p)
    try {
      const res = await getProviderPerformance(p.id)
      setPerformance(res.data)
    } catch { setPerformance(null) }
  }

  const doAction = async () => {
    if (!confirmAction) return
    setActing(true)
    try {
      await confirmAction.fn(confirmAction.provider.id)
      toast.success(confirmAction.message)
      setConfirmAction(null); load()
    } catch { toast.error('Action failed') }
    finally { setActing(false) }
  }

  const handleCreate = async (payload) => {
    setCreating(true)
    try {
      const res = await createAdminAccount(payload)
      toast.success(`Provider account created (${res.data.username})`)
      setCreateOpen(false)
      load()
    } catch {
      toast.error('Failed to create provider account')
    } finally { setCreating(false) }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Providers</h2>
          <p className="mt-0.5 text-sm text-slate-600">Manage provider accounts — verification, ratings, suspension</p>
        </div>
        <button onClick={load} className="btn-ghost self-start"><RefreshCw size={15} /> Refresh</button>
      </div>

      <div className="flex items-center gap-3">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            className="input-dark w-auto min-w-[180px]">
            {STATUS_OPTIONS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
          <button onClick={() => setCreateOpen(true)} className="btn-primary flex items-center gap-2">
            <UserPlus size={15} /> Add provider
          </button>
        </div>

      {loading ? <Skeleton rows={5} cols={5} /> : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-line">
                  <th className="px-4 py-3 font-medium">Provider</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Country</th>
                  <th className="px-4 py-3 font-medium">Verification tier</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {providers.map((p) => (
                  <tr key={p.id} className="hover:bg-ink-600/50 transition cursor-pointer" onClick={() => openDetail(p)}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar name={p.businessName || `Provider ${p.userId}`} size="sm" />
                        <div className="min-w-0">
                          <p className="text-slate-700 truncate">{p.businessName || `Provider #${p.userId}`}</p>
                          <p className="text-xs text-slate-500">User #{p.userId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={p.providerType?.toLowerCase()} /></td>
                    <td className="px-4 py-3 text-slate-600">{p.city || p.country || '—'}{p.country && p.city ? `, ${p.country}` : ''}</td>
                    <td className="px-4 py-3">{p.verificationLevel ? <StatusBadge status={p.verificationLevel?.toLowerCase()} /> : <span className="text-slate-400">—</span>}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.status?.toLowerCase()} /></td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(p.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                        {p.status === 'PENDING_ADMIN_REVIEW' && (
                          <>
                            <button onClick={() => setConfirmAction({ provider: p, fn: verifyProvider, message: 'Provider verified' })}
                              className="p-1.5 rounded-lg text-green-600 hover:bg-green-500/10 transition" title="Verify">
                              <ShieldCheck size={15} />
                            </button>
                            <button onClick={() => setConfirmAction({ provider: p, fn: rejectProvider, message: 'Provider rejected' })}
                              className="p-1.5 rounded-lg text-red-600 hover:bg-red-500/10 transition" title="Reject">
                              <ShieldOff size={15} />
                            </button>
                          </>
                        )}
                        {p.status === 'ACTIVE' && (
                          <button onClick={() => setConfirmAction({ provider: p, fn: suspendProviderAction, message: 'Provider suspended' })}
                            className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-500/10 transition" title="Suspend">
                            <XCircle size={15} />
                          </button>
                        )}
                        {p.status === 'SUSPENDED' && (
                          <button onClick={() => setConfirmAction({ provider: p, fn: reinstateProviderAction, message: 'Provider reinstated' })}
                            className="p-1.5 rounded-lg text-green-600 hover:bg-green-500/10 transition" title="Reinstate">
                            <CheckCircle size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {providers.length === 0 && <EmptyState title="No providers found" description="Provider accounts will appear here." />}
        </div>
      )}

      <Drawer open={!!selected} onClose={() => { setSelected(null); setPerformance(null) }}
        title={selected?.businessName || `Provider #${selected?.userId || ''}`} width="lg">
        {selected && performance && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <KpiCard label="Rating" value={`${Number(performance.rating).toFixed(1)} ★`} icon={Star} iconTone="brand" />
              <KpiCard label="Completed Bookings" value={performance.completedBookings} icon={TrendingUp} iconTone="success" />
              <KpiCard label="Cancellation Rate" value={`${(Number(performance.cancellationRate) * 100).toFixed(1)}%`} icon={XCircle} iconTone="danger" />
              <KpiCard label="Total Listings" value={performance.totalListings} icon={Users} iconTone="primary" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="card p-3"><p className="text-xs text-slate-500">Verification</p><div className="mt-1"><StatusBadge status={performance.verificationStatus?.toLowerCase()} /></div></div>
              <div className="card p-3"><p className="text-xs text-slate-500">Account Status</p><div className="mt-1"><StatusBadge status={selected.status?.toLowerCase()} /></div></div>
              <div className="card p-3"><p className="text-xs text-slate-500">Verification Tier</p><div className="mt-1"><StatusBadge status={selected.verificationLevel?.toLowerCase()} /></div></div>
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmModal open={!!confirmAction} onClose={() => setConfirmAction(null)}
        onConfirm={doAction} title={confirmAction?.message || 'Confirm Action'}
        description={`Are you sure you want to ${confirmAction?.message?.toLowerCase()}?`}
        confirmLabel={acting ? 'Working…' : 'Confirm'} danger loading={acting} />

      <CreateAccountModal open={createOpen} onClose={() => setCreateOpen(false)}
        accountType="PROVIDER" onCreate={handleCreate} creating={creating} />
    </div>
  )
}
