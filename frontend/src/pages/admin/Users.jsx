import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, SlidersHorizontal, X, Ban, UserCheck, RefreshCw } from 'lucide-react'
import { listUsers, moderateUser, bulkUserAction } from '../../api/admin'
import api from '../../api/client'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import StatusBadge from '../../components/StatusBadge'
import Avatar from '../../components/Avatar'
import Pagination from '../../components/Pagination'
import ConfirmModal from '../../components/ConfirmModal'
import Modal from '../../components/Modal'
import { formatDate, timeAgo, titleCase } from '../../lib/format'

const TYPE_OPTIONS = ['INDIVIDUAL', 'PROVIDER', 'ORGANIZATION']
const STATUS_OPTIONS = ['ACTIVE', 'PENDING', 'SUSPENDED', 'BANNED']
const TIER_OPTIONS = ['FREE', 'PLUS', 'PREMIUM']

const PAGE_SIZE = 20

export default function Users() {
  const navigate = useNavigate()
  const toast = useToast()

  const [data, setData] = useState([])
  const [countries, setCountries] = useState([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)

  const [filters, setFilters] = useState({ type: '', status: '', country: '', tier: '', search: '' })
  const [showFilters, setShowFilters] = useState(false)
  const [selected, setSelected] = useState([])

  const [moderate, setModerate] = useState(null)
  const [bulk, setBulk] = useState(null)
  const [acting, setActing] = useState(false)
  const [modForm, setModForm] = useState({ actionType: 'WARN', reason: '', durationDays: '' })

  useEffect(() => {
    api.get('/countries').then((r) => setCountries(r.data)).catch(() => {})
  }, [])

  const fetchUsers = async (nextPage = page) => {
    setLoading(true)
    try {
      const params = { page: nextPage, size: PAGE_SIZE }
      if (filters.type) params.type = filters.type
      if (filters.status) params.status = filters.status
      if (filters.country) params.country = filters.country
      if (filters.tier) params.tier = filters.tier
      if (filters.search) params.search = filters.search
      const r = await listUsers(params)
      setData(r.data.content)
      setTotal(r.data.totalElements)
    } catch (e) {
      toast.error('Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters])

  const setFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }))
    setSelected([])
  }

  const clearFilters = () => {
    setFilters({ type: '', status: '', country: '', tier: '', search: '' })
    setSelected([])
  }

  const activeFilterCount = Object.values(filters).filter(Boolean).length

  const selectedIds = useMemo(() => selected.map((r) => r.id), [selected])

  const toggleRow = (row) => {
    setSelected((prev) =>
      prev.some((r) => r.id === row.id) ? prev.filter((r) => r.id !== row.id) : [...prev, row]
    )
  }

  const toggleAll = () => {
    if (selected.length === data.length) setSelected([])
    else setSelected([...data])
  }

  const submitModerate = async () => {
    if (!modForm.reason.trim()) {
      toast.error('A reason is required')
      return
    }
    setActing(true)
    try {
      await moderateUser(moderate.id, {
        actionType: modForm.actionType,
        reason: modForm.reason,
        ...(modForm.durationDays ? { durationDays: Number(modForm.durationDays) } : {})
      })
      toast.success(`${titleCase(modForm.actionType)} applied to ${moderate.displayName}`)
      setModerate(null)
      setModForm({ actionType: 'WARN', reason: '', durationDays: '' })
      fetchUsers(page)
    } catch (e) {
      toast.error('Moderation action failed')
    } finally {
      setActing(false)
    }
  }

  const submitBulk = async () => {
    setActing(true)
    try {
      await bulkUserAction({ userIds: selectedIds, action: bulk.action })
      toast.success(`Bulk ${bulk.action} applied to ${selectedIds.length} users`)
      setBulk(null)
      setSelected([])
      fetchUsers(page)
    } catch (e) {
      toast.error('Bulk action failed')
    } finally {
      setActing(false)
    }
  }

  const columns = [
    {
      key: '__sel',
      header: (
        <input
          type="checkbox"
          checked={data.length > 0 && selected.length === data.length}
          onChange={toggleAll}
          className="accent-primary h-4 w-4 cursor-pointer"
        />
      ),
      render: (row) => (
        <input
          type="checkbox"
          checked={selected.some((r) => r.id === row.id)}
          onChange={() => toggleRow(row)}
          className="accent-primary h-4 w-4 cursor-pointer"
        />
      )
    },
    {
      key: 'displayName',
      header: 'User',
      render: (row) => (
        <div className="flex items-center gap-3">
          <Avatar name={row.displayName} size="sm" />
          <div className="min-w-0">
            <p className="font-medium text-slate-900 truncate">{row.displayName}</p>
            <p className="text-xs text-slate-500 truncate">{row.email}</p>
          </div>
        </div>
      )
    },
    { key: 'country', header: 'Country', render: (r) => r.country || '—' },
    {
      key: 'accountType',
      header: 'Type',
      render: (r) => <span className="text-xs font-medium text-slate-600">{titleCase(r.accountType)}</span>
    },
    {
      key: 'subscriptionTier',
      header: 'Tier',
      render: (r) => (
        <span className="text-xs font-medium text-accent">{titleCase(r.subscriptionTier)}</span>
      )
    },
    {
      key: 'verified',
      header: 'Verified',
      render: (r) => (r.verified ? <StatusBadge status="verified" dot /> : <StatusBadge status="unverified" dot />)
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status} dot />
    },
    { key: 'createdAt', header: 'Joined', render: (r) => formatDate(r.createdAt) },
    { key: 'lastActiveAt', header: 'Active', render: (r) => timeAgo(r.lastActiveAt) }
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Users</h2>
          <p className="mt-0.5 text-sm text-slate-600">
            {total.toLocaleString()} accounts on the platform
          </p>
        </div>
        <button onClick={() => fetchUsers(page)} className="btn-ghost self-start sm:self-auto">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* Toolbar */}
      <div className="card p-3 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
            placeholder="Search by name, email…"
            className="input-dark pl-10"
          />
          {filters.search && (
            <button onClick={() => setFilter('search', '')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900">
              <X size={15} />
            </button>
          )}
        </div>
        <button onClick={() => setShowFilters((s) => !s)} className="btn-ghost">
          <SlidersHorizontal size={15} />
          Filters {activeFilterCount > 0 && <span className="rounded-full bg-primary px-1.5 text-xs text-white">{activeFilterCount}</span>}
        </button>
        {selected.length > 0 && (
          <div className="flex items-center gap-2">
            <button onClick={() => setBulk({ action: 'SUSPEND' })} className="btn-ghost text-danger border-danger/30">
              <Ban size={15} /> Suspend ({selected.length})
            </button>
            <button onClick={() => setBulk({ action: 'VERIFY' })} className="btn-ghost">
              <UserCheck size={15} /> Verify ({selected.length})
            </button>
          </div>
        )}
      </div>

      {/* Filter panel */}
      {showFilters && (
        <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 animate-[slideIn_0.2s_ease]">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Account type</span>
            <select value={filters.type} onChange={(e) => setFilter('type', e.target.value)} className="input-dark">
              <option value="">All types</option>
              {TYPE_OPTIONS.map((t) => <option key={t} value={t}>{titleCase(t)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Status</span>
            <select value={filters.status} onChange={(e) => setFilter('status', e.target.value)} className="input-dark">
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((t) => <option key={t} value={t}>{titleCase(t)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Country</span>
            <select value={filters.country} onChange={(e) => setFilter('country', e.target.value)} className="input-dark">
              <option value="">All countries</option>
              {countries.map((c) => <option key={c.id} value={c.name}>{c.flag ? `${c.flag}  ` : ''}{c.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Subscription</span>
            <select value={filters.tier} onChange={(e) => setFilter('tier', e.target.value)} className="input-dark">
              <option value="">All tiers</option>
              {TIER_OPTIONS.map((t) => <option key={t} value={t}>{titleCase(t)}</option>)}
            </select>
          </label>
          <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
            <button onClick={clearFilters} className="text-xs text-slate-600 hover:text-slate-900 underline">
              Clear all filters
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading users…</div>
      ) : (
        <DataTable
          columns={columns}
          data={data}
          onRowClick={(row) => navigate(`/admin/users/${row.id}`)}
        />
      )}

      <Pagination page={page} size={PAGE_SIZE} totalElements={total} onPageChange={(p) => { setPage(p); fetchUsers(p) }} />

      {/* Moderate modal */}
      <Modal
        open={!!moderate}
        onClose={acting ? undefined : () => setModerate(null)}
        title={`Moderate ${moderate?.displayName || ''}`}
        description="Apply a moderation action to this account"
        size="md"
        footer={
          <>
            <button onClick={() => setModerate(null)} disabled={acting} className="btn-ghost">Cancel</button>
            <button onClick={submitModerate} disabled={acting} className="btn-primary">{acting ? 'Working…' : 'Apply action'}</button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Action</span>
            <select value={modForm.actionType} onChange={(e) => setModForm((f) => ({ ...f, actionType: e.target.value }))} className="input-dark">
              {['WARN', 'SUSPEND', 'BAN', 'REINSTATE'].map((a) => <option key={a} value={a}>{titleCase(a)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Reason</span>
            <textarea
              value={modForm.reason}
              onChange={(e) => setModForm((f) => ({ ...f, reason: e.target.value }))}
              rows={3}
              placeholder="Reason for this action (visible in audit trail)"
              className="input-dark resize-none"
            />
          </label>
          {(modForm.actionType === 'SUSPEND') && (
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Duration (days, optional)</span>
              <input
                type="number"
                min="1"
                value={modForm.durationDays}
                onChange={(e) => setModForm((f) => ({ ...f, durationDays: e.target.value }))}
                placeholder="e.g. 7"
                className="input-dark"
              />
            </label>
          )}
        </div>
      </Modal>

      {/* Bulk confirm */}
      <ConfirmModal
        open={!!bulk}
        onClose={() => setBulk(null)}
        onConfirm={submitBulk}
        loading={acting}
        danger={bulk?.action !== 'VERIFY'}
        title={`Bulk ${bulk?.action || ''}`}
        description={`You are about to apply "${bulk?.action}" to ${selectedIds.length} selected user(s). This action is recorded in the audit log.`}
        confirmLabel={bulk?.action}
      />
    </div>
  )
}
