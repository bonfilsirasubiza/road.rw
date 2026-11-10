import { useEffect, useState, useCallback } from 'react'
import { CreditCard, Users, RefreshCw, Zap, Crown, Star } from 'lucide-react'
import KpiCard from '../../../components/KpiCard'
import DataTable from '../../../components/DataTable'
import StatusBadge from '../../../components/StatusBadge'
import Modal from '../../../components/Modal'
import Skeleton from '../../../components/Skeleton'
import EmptyState from '../../../components/EmptyState'
import { useToast } from '../../../context/ToastContext'
import { formatDateTime, titleCase } from '../../../lib/format'
import api from '../../../api/client'

const PLAN_ICONS = { FREE: Star, PLUS: Zap, PREMIUM: Crown }
const PLAN_COLORS = { FREE: 'text-slate-600', PLUS: 'text-accent', PREMIUM: 'text-amber-600' }
const PLAN_BG = { FREE: 'bg-slate-500/10', PLUS: 'bg-accent/10', PREMIUM: 'bg-amber-500/10' }

export default function SubscriptionsPage() {
  const toast = useToast()
  const [plans, setPlans] = useState([])
  const [analytics, setAnalytics] = useState({})
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingAnalytics, setLoadingAnalytics] = useState(true)
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [editingPlan, setEditingPlan] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [acting, setActing] = useState(false)
  const [overrideModal, setOverrideModal] = useState(null)
  const [overrideForm, setOverrideForm] = useState({ planId: '', reason: '' })

  const fetchPlans = useCallback(async () => {
    setLoading(true)
    try {
      const r = await api.get('/admin/subscriptions/plans')
      setPlans(r.data || [])
    } catch {
      toast.error('Failed to load plans')
    } finally {
      setLoading(false)
    }
  }, [toast])

  const fetchAnalytics = useCallback(async () => {
    setLoadingAnalytics(true)
    try {
      const r = await api.get('/admin/subscriptions/analytics')
      setAnalytics(r.data || {})
    } catch {
      toast.error('Failed to load analytics')
    } finally {
      setLoadingAnalytics(false)
    }
  }, [toast])

  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true)
    try {
      const r = await api.get('/admin/subscriptions/users', { params: { size: 50 } })
      setUsers(r.data?.items || [])
    } catch {
      toast.error('Failed to load subscribers')
    } finally {
      setLoadingUsers(false)
    }
  }, [toast])

  useEffect(() => {
    fetchPlans()
    fetchAnalytics()
    fetchUsers()
  }, [fetchPlans, fetchAnalytics, fetchUsers])

  const savePlan = async () => {
    setActing(true)
    try {
      await api.put(`/admin/subscriptions/plans/${editingPlan.id}`, editForm)
      toast.success('Plan updated')
      setEditingPlan(null)
      fetchPlans()
    } catch {
      toast.error('Failed to update plan')
    } finally {
      setActing(false)
    }
  }

  const handleOverride = async () => {
    if (!overrideForm.planId || !overrideForm.reason.trim()) {
      toast.error('Plan and reason are required')
      return
    }
    setActing(true)
    try {
      await api.post(`/admin/subscriptions/users/${overrideModal.userId}/override`, {
        planId: Number(overrideForm.planId),
        reason: overrideForm.reason
      })
      toast.success('Subscription overridden')
      setOverrideModal(null)
      setOverrideForm({ planId: '', reason: '' })
      fetchUsers()
    } catch {
      toast.error('Failed to override subscription')
    } finally {
      setActing(false)
    }
  }

  const parseFeatures = (json) => {
    if (!json) return {}
    try { return typeof json === 'string' ? JSON.parse(json) : json } catch { return {} }
  }

  const activeByTier = analytics.activeByTier || {}

  const userColumns = [
    { key: 'userId', header: 'User', render: (r) => <span className="text-slate-700">User #{r.userId}</span> },
    { key: 'planId', header: 'Plan', render: (r) => {
      const plan = plans.find((p) => p.id === r.planId)
      const tier = plan?.tier || 'UNKNOWN'
      return <StatusBadge status={tier === 'FREE' ? 'neutral' : tier === 'PLUS' ? 'info' : 'warning'} dot>{tier}</StatusBadge>
    }},
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status.toLowerCase()} dot /> },
    { key: 'source', header: 'Source', render: (r) => <span className="text-xs text-slate-600">{r.source}</span> },
    { key: 'startedAt', header: 'Started', render: (r) => <span className="text-xs text-slate-600">{formatDateTime(r.startedAt)}</span> },
    { key: 'renewsAt', header: 'Renews', render: (r) => <span className="text-xs text-slate-600">{r.renewsAt ? formatDateTime(r.renewsAt) : '—'}</span> },
    { key: '_actions', header: '', render: (r) => (
      <button onClick={(e) => { e.stopPropagation(); setOverrideModal(r) }} className="btn-ghost py-1 px-2 text-xs">
        Override
      </button>
    )}
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Subscriptions</h2>
          <p className="mt-0.5 text-sm text-slate-600">Plan management, subscribers, and analytics</p>
        </div>
        <button onClick={() => { fetchPlans(); fetchAnalytics(); fetchUsers(); }} className="btn-ghost self-start sm:self-auto">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Total Subscriptions" value={analytics.totalSubscriptions || 0} icon={Users} iconTone="brand" />
        <KpiCard label="Active" value={analytics.activeSubscriptions || 0} icon={CreditCard} iconTone="success" />
        <KpiCard label="Plus Active" value={activeByTier.PLUS || 0} icon={Zap} iconTone="info" />
        <KpiCard label="Premium Active" value={activeByTier.PREMIUM || 0} icon={Crown} iconTone="warning" />
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {loading ? (
          [1, 2, 3].map((i) => <div key={i} className="card p-6 h-48 animate-pulse bg-ink-600" />)
        ) : plans.map((plan) => {
          const Icon = PLAN_ICONS[plan.tier] || Star
          const features = parseFeatures(plan.featureFlags)
          const tierUsers = activeByTier[plan.tier] || 0
          return (
            <div key={plan.id} className="card p-6 flex flex-col">
              <div className="flex items-center justify-between">
                <div className={`h-11 w-11 rounded-xl flex items-center justify-center ${PLAN_BG[plan.tier]}`}>
                  <Icon size={20} className={PLAN_COLORS[plan.tier]} />
                </div>
                <button onClick={() => { setEditingPlan(plan); setEditForm({ name: plan.name, featureFlags: plan.featureFlags, price: plan.price, active: plan.active }) }} className="btn-ghost py-1 px-2 text-xs">
                  Edit
                </button>
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">{plan.name}</h3>
              <p className="text-2xl font-bold text-primary mt-1">${plan.price}<span className="text-xs text-slate-500 font-normal">/mo</span></p>
              <div className="mt-4 flex-1">
                <p className="text-xs text-slate-500 mb-2">Features</p>
                {Object.entries(features).map(([k, v]) => (
                  <div key={k} className="flex items-center gap-2 text-xs mb-1">
                    <span className={`h-1.5 w-1.5 rounded-full ${v ? 'bg-green-400' : 'bg-slate-600'}`} />
                    <span className={v ? 'text-slate-700' : 'text-slate-600'}>{titleCase(k)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-3 border-t border-line flex items-center justify-between text-xs">
                <span className="text-slate-500">{tierUsers} subscribers</span>
                <StatusBadge status={plan.active ? 'active' : 'inactive'} dot />
              </div>
            </div>
          )
        })}
      </div>

      {/* Subscriber Table */}
      <div>
        <h3 className="text-sm font-semibold text-slate-900 mb-3">Subscribers</h3>
        {loadingUsers ? (
          <Skeleton rows={6} cols={5} />
        ) : users.length === 0 ? (
          <EmptyState title="No subscribers" description="No user subscriptions found." />
        ) : (
          <DataTable columns={userColumns} data={users} />
        )}
      </div>

      {/* Edit Plan Modal */}
      <Modal
        open={!!editingPlan}
        onClose={() => setEditingPlan(null)}
        title={`Edit ${editingPlan?.name || ''} Plan`}
        footer={
          <>
            <button onClick={() => setEditingPlan(null)} className="btn-ghost" disabled={acting}>Cancel</button>
            <button onClick={savePlan} disabled={acting} className="btn-primary">{acting ? 'Saving...' : 'Save'}</button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Name</span>
            <input value={editForm.name || ''} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} className="input-dark" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Price ($/mo)</span>
            <input type="number" step="0.01" value={editForm.price || 0} onChange={(e) => setEditForm((f) => ({ ...f, price: parseFloat(e.target.value) || 0 }))} className="input-dark" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Feature Flags (JSON)</span>
            <textarea value={editForm.featureFlags || ''} onChange={(e) => setEditForm((f) => ({ ...f, featureFlags: e.target.value }))} rows={6} className="input-dark resize-none font-mono text-xs" />
          </label>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={editForm.active ?? true} onChange={(e) => setEditForm((f) => ({ ...f, active: e.target.checked }))} className="rounded border-line" />
              Active
            </label>
          </div>
        </div>
      </Modal>

      {/* Override Modal */}
      <Modal
        open={!!overrideModal}
        onClose={() => { setOverrideModal(null); setOverrideForm({ planId: '', reason: '' }) }}
        title={`Override Subscription · User #${overrideModal?.userId || ''}`}
        description="Manually assign a subscription plan to this user."
        size="md"
        footer={
          <>
            <button onClick={() => { setOverrideModal(null); setOverrideForm({ planId: '', reason: '' }) }} className="btn-ghost" disabled={acting}>Cancel</button>
            <button onClick={handleOverride} disabled={acting} className="btn-primary">{acting ? 'Working...' : 'Grant'}</button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Plan</span>
            <select value={overrideForm.planId} onChange={(e) => setOverrideForm((f) => ({ ...f, planId: e.target.value }))} className="input-dark">
              <option value="">Select a plan</option>
              {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Reason (required)</span>
            <textarea value={overrideForm.reason} onChange={(e) => setOverrideForm((f) => ({ ...f, reason: e.target.value }))} rows={3} placeholder="Why are you overriding this subscription?" className="input-dark resize-none" />
          </label>
        </div>
      </Modal>
    </div>
  )
}
