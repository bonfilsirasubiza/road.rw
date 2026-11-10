import { useEffect, useMemo, useState } from 'react'
import {
  Users,
  ShieldCheck,
  FileClock,
  Plus,
  Search,
  Pencil,
  Trash2,
  Download,
  Filter,
  UserPlus,
  KeyRound,
  CheckCircle2,
  XCircle
} from 'lucide-react'
import {
  listAdminUsers,
  createAdminUser,
  updateAdminUser,
  deleteAdminUser,
  listRoles,
  updateRole,
  getAuditLog
} from '../../api/admin'
import { useToast } from '../../context/ToastContext'
import Skeleton from '../../components/Skeleton'
import Modal from '../../components/Modal'
import ConfirmModal from '../../components/ConfirmModal'
import StatusBadge from '../../components/StatusBadge'
import EmptyState from '../../components/EmptyState'
import { titleCase, formatDateTime } from '../../lib/format'

const ROLE_OPTIONS = [
  'SUPER_ADMIN',
  'TRUST_SAFETY_MODERATOR',
  'CONTENT_MODERATOR',
  'FINANCE_ADMIN',
  'SUPPORT_AGENT',
  'ANALYST_READONLY'
]

const MODULES = ['users', 'analytics', 'system', 'finance', 'safety', 'content']
const CRUD = ['create', 'read', 'update', 'delete']

const TABS = [
  { key: 'accounts', label: 'Admin Accounts', icon: Users },
  { key: 'permissions', label: 'Permission Matrix', icon: ShieldCheck },
  { key: 'audit', label: 'Audit Log', icon: FileClock }
]

export default function AdminUsers() {
  const toast = useToast()

  const [tab, setTab] = useState('accounts')
  const [loading, setLoading] = useState(true)

  // Admin accounts
  const [accounts, setAccounts] = useState({ items: [], total: 0 })
  const [roleFilter, setRoleFilter] = useState('')
  const [search, setSearch] = useState('')
  const [accountModal, setAccountModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [accountForm, setAccountForm] = useState({ email: '', displayName: '', role: 'SUPPORT_AGENT', password: '' })
  const [accountSaving, setAccountSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Roles / permission matrix
  const [roles, setRoles] = useState([])
  const [permissionsByRole, setPermissionsByRole] = useState({})
  const [permSaving, setPermSaving] = useState(false)

  // Audit log
  const [audit, setAudit] = useState({ content: [], totalElements: 0, totalPages: 0 })
  const [auditPage, setAuditPage] = useState(0)
  const [auditFilters, setAuditFilters] = useState({ adminUserId: '', action: '', entityType: '', dateFrom: '', dateTo: '' })
  const [auditLoading, setAuditLoading] = useState(false)

  const loadAccounts = async () => {
    const r = await listAdminUsers({ role: roleFilter || undefined, search: search || undefined, page: 0, size: 50 })
    setAccounts(r.data)
  }

  const loadRoles = async () => {
    const r = await listRoles()
    setRoles(r.data)
    const byRole = {}
    r.data.forEach((role) => {
      try {
        byRole[role.name] = typeof role.permissions === 'string' ? JSON.parse(role.permissions || '{}') : (role.permissions || {})
      } catch {
        byRole[role.name] = {}
      }
    })
    setPermissionsByRole(byRole)
  }

  const loadAudit = async () => {
    setAuditLoading(true)
    try {
      const r = await getAuditLog({
        ...auditFilters,
        page: auditPage,
        size: 20
      })
      setAudit(r.data)
    } catch {
      toast.error('Failed to load audit log')
    } finally {
      setAuditLoading(false)
    }
  }

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        await Promise.all([loadAccounts(), loadRoles()])
      } catch {
        toast.error('Failed to load admin data')
      } finally {
        setLoading(false)
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleFilter, search])

  useEffect(() => {
    if (tab === 'audit') loadAudit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, auditPage, JSON.stringify(auditFilters)])

  const openAdd = () => {
    setEditing(null)
    setAccountForm({ email: '', displayName: '', role: 'SUPPORT_AGENT', password: '' })
    setAccountModal(true)
  }

  const openEdit = (acct) => {
    setEditing(acct)
    setAccountForm({ email: acct.email, displayName: acct.displayName, role: acct.role, password: '' })
    setAccountModal(true)
  }

  const submitAccount = async () => {
    if (!accountForm.email.trim() || !accountForm.displayName.trim()) {
      toast.error('Email and display name are required')
      return
    }
    if (!editing && !accountForm.password.trim()) {
      toast.error('A password is required for new accounts')
      return
    }
    setAccountSaving(true)
    try {
      if (editing) {
        await updateAdminUser(editing.id, accountForm)
        toast.success('Admin account updated')
      } else {
        await createAdminUser(accountForm)
        toast.success('Admin account created')
      }
      setAccountModal(false)
      loadAccounts()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Failed to save admin account')
    } finally {
      setAccountSaving(false)
    }
  }

  const submitDelete = async () => {
    setDeleting(true)
    try {
      await deleteAdminUser(deleteTarget.id)
      toast.success('Admin account removed')
      setDeleteTarget(null)
      loadAccounts()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Failed to remove admin account')
    } finally {
      setDeleting(false)
    }
  }

  const togglePermission = (roleName, module, action) => {
    setPermissionsByRole((prev) => {
      const next = { ...prev }
      const rolePerms = { ...(next[roleName] || {}) }
      const current = rolePerms[module] || 'none'
      const actions = current === 'crud' ? ['create', 'read', 'update', 'delete'] : current === 'read' ? ['read'] : []
      if (actions.includes(action)) {
        const newActions = actions.filter((a) => a !== action)
        rolePerms[module] = newActions.length === 0 ? 'none' : newActions.length === 4 ? 'crud' : newActions.join(',')
      } else {
        const newActions = [...actions, action]
        rolePerms[module] = newActions.length === 4 ? 'crud' : newActions.join(',')
      }
      next[roleName] = rolePerms
      return next
    })
  }

  const permLabel = (value) => {
    if (!value || value === 'none') return '—'
    if (value === 'crud') return 'Full'
    return titleCase(value)
  }

  const savePermissions = async () => {
    setPermSaving(true)
    try {
      for (const role of roles) {
        await updateRole(role.id, {
          name: role.name,
          permissions: JSON.stringify(permissionsByRole[role.name] || {}),
          description: role.description
        })
      }
      toast.success('Permission matrix saved')
    } catch {
      toast.error('Failed to save permissions')
    } finally {
      setPermSaving(false)
    }
  }

  const exportAudit = async () => {
    try {
      const token = localStorage.getItem('roadnet_token')
      const params = new URLSearchParams(
        Object.fromEntries(Object.entries(auditFilters).filter(([, v]) => v !== '' && v != null))
      )
      const res = await fetch(`/api/admin/audit-log/export?${params.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
      if (!res.ok) throw new Error('Export failed')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Audit log exported')
    } catch {
      toast.error('Export failed')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Admin Users</h2>
          <p className="mt-0.5 text-sm text-slate-600">Roles, permissions, and administrative activity</p>
        </div>
        {tab === 'accounts' && (
          <button onClick={openAdd} className="btn-primary">
            <UserPlus size={15} /> Add Admin
          </button>
        )}
        {tab === 'audit' && (
          <button onClick={exportAudit} className="btn-ghost">
            <Download size={15} /> Export
          </button>
        )}
        {tab === 'permissions' && (
          <button onClick={savePermissions} disabled={permSaving} className="btn-primary">
            {permSaving ? 'Saving…' : 'Save Permissions'}
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="card p-1.5 flex flex-wrap gap-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === t.key ? 'border-b-2 border-primary text-slate-600' : 'border-b-2 border-transparent text-slate-600 hover:text-slate-900 hover:bg-ink-600'
            }`}
          >
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>

      {loading && tab === 'accounts' ? (
        <Skeleton rows={6} cols={6} />
      ) : tab === 'accounts' ? (
        <AdminAccountsTab
          accounts={accounts}
          roleFilter={roleFilter}
          setRoleFilter={setRoleFilter}
          search={search}
          setSearch={setSearch}
          onEdit={openEdit}
          onDelete={setDeleteTarget}
          onAdd={openAdd}
        />
      ) : tab === 'permissions' ? (
        <PermissionMatrix roles={roles} permissionsByRole={permissionsByRole} onToggle={togglePermission} labels={{ CRUD, MODULES }} />
      ) : (
        <AuditLogTab audit={audit} loading={auditLoading} filters={auditFilters} setFilters={setAuditFilters} page={auditPage} setPage={setAuditPage} onExport={exportAudit} />
      )}

      {/* Add/Edit admin modal */}
      <Modal
        open={accountModal}
        onClose={accountSaving ? undefined : () => setAccountModal(false)}
        title={editing ? 'Edit Admin Account' : 'Add Admin Account'}
        description={editing ? `Update ${editing.email}` : 'Create a new administrative account'}
        size="md"
        footer={
          <>
            <button onClick={() => setAccountModal(false)} disabled={accountSaving} className="btn-ghost">Cancel</button>
            <button onClick={submitAccount} disabled={accountSaving} className="btn-primary">
              {accountSaving ? 'Working…' : editing ? 'Save changes' : 'Create account'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Email</span>
            <input
              type="email"
              value={accountForm.email}
              onChange={(e) => setAccountForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="admin@road.rw"
              className="input-dark"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Display name</span>
            <input
              value={accountForm.displayName}
              onChange={(e) => setAccountForm((f) => ({ ...f, displayName: e.target.value }))}
              placeholder="Jane Doe"
              className="input-dark"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Role</span>
            <select
              value={accountForm.role}
              onChange={(e) => setAccountForm((f) => ({ ...f, role: e.target.value }))}
              className="input-dark"
            >
              {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{titleCase(r)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">
              {editing ? 'New password (leave blank to keep)' : 'Password'}
            </span>
            <input
              type="password"
              value={accountForm.password}
              onChange={(e) => setAccountForm((f) => ({ ...f, password: e.target.value }))}
              placeholder={editing ? '••••••••' : 'Min 8 characters'}
              className="input-dark"
            />
          </label>
        </div>
      </Modal>

      {/* Delete confirm */}
      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={submitDelete}
        loading={deleting}
        danger
        title="Remove admin account"
        description={`Remove ${deleteTarget?.displayName || ''} (${deleteTarget?.email || ''})? They will lose access immediately.`}
        confirmLabel="Remove"
      />
    </div>
  )
}

// ---------------------------------------------------------------------
// Admin Accounts tab
// ---------------------------------------------------------------------
function AdminAccountsTab({ accounts, roleFilter, setRoleFilter, search, setSearch, onEdit, onDelete, onAdd }) {
  return (
    <div className="card">
      <div className="card-header flex-col sm:flex-row items-start sm:items-center gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Admin Accounts</h3>
          <p className="text-xs text-slate-500">{accounts.total} administrators</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name / email"
              className="input-dark pl-9"
            />
          </div>
          <div className="relative">
            <Filter size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="input-dark pl-9 w-full sm:w-44"
            >
              <option value="">All roles</option>
              {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{titleCase(r)}</option>)}
            </select>
          </div>
        </div>
      </div>

      {accounts.items.length === 0 ? (
        <div className="p-12 text-center">
          <p className="text-base text-slate-900">No admin accounts found</p>
          <p className="mt-1 text-sm text-slate-600">Adjust your filters or add a new administrator.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-ink-DEFAULT/40 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Last Login</th>
                <th className="px-4 py-3 font-medium">2FA</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {accounts.items.map((a) => (
                <tr key={a.id} className="hover:bg-ink-800/40 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-brand-gradient-soft border border-line flex items-center justify-center text-accent text-xs font-bold">
                        {a.displayName?.slice(0, 2)?.toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">{a.displayName}</p>
                        <p className="text-xs text-slate-500">ID #{a.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{a.email}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={roleBadge(a.role)} label={titleCase(a.role)} soft />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={a.status === 'ACTIVE' ? 'success' : a.status === 'SUSPENDED' ? 'warning' : 'danger'} label={titleCase(a.status)} dot />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{a.lastActiveAt ? formatDateTime(a.lastActiveAt) : 'Never'}</td>
                  <td className="px-4 py-3">
                    {a.twoFactorEnabled ? (
                      <span className="inline-flex items-center gap-1 text-xs text-success"><CheckCircle2 size={14} /> On</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500"><XCircle size={14} /> Off</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button onClick={() => onEdit(a)} className="rounded-lg p-1.5 text-slate-500 hover:text-accent hover:bg-accent/10 transition" aria-label="Edit">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => onDelete(a)} className="rounded-lg p-1.5 text-slate-500 hover:text-danger hover:bg-danger/10 transition" aria-label="Delete">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------
// Permission Matrix tab
// ---------------------------------------------------------------------
function PermissionMatrix({ roles, permissionsByRole, onToggle, labels }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Permission Matrix</h3>
          <p className="text-xs text-slate-500">Roles × module CRUD permissions</p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <KeyRound size={14} className="text-accent" /> Changes apply to all admins under each role
        </span>
      </div>
      <div className="overflow-x-auto p-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line">
              <th className="px-3 py-3 text-left text-xs uppercase tracking-wide text-slate-500 font-medium">Role</th>
              {labels.MODULES.map((m) => (
                <th key={m} className="px-3 py-3 text-center text-xs uppercase tracking-wide text-slate-500 font-medium">
                  {titleCase(m)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {roles.map((role) => {
              const perms = permissionsByRole[role.name] || {}
              return (
                <tr key={role.id} className="hover:bg-ink-800/40 transition-colors">
                  <td className="px-3 py-4">
                    <div>
                      <p className="font-medium text-slate-900 text-xs">{titleCase(role.name)}</p>
                      {role.description && <p className="text-xs text-slate-500 mt-0.5">{role.description}</p>}
                    </div>
                  </td>
                  {labels.MODULES.map((m) => {
                    const value = perms[m] || 'none'
                    const actions = value === 'crud' ? labels.CRUD : value === 'read' ? ['read'] : value.split(',')
                    return (
                      <td key={m} className="px-3 py-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {labels.CRUD.map((a) => {
                            const checked = (actions || []).includes(a)
                            return (
                              <button
                                key={a}
                                onClick={() => onToggle(role.name, m, a)}
                                title={`${a} ${m}`}
                                className={`h-5 w-5 rounded flex items-center justify-center text-[10px] font-bold uppercase transition ${
                                  checked
                                    ? a === 'delete' ? 'bg-danger/20 text-danger border border-danger/30'
                                      : 'bg-accent/20 text-accent border border-accent/40'
                                    : 'bg-transparent border border-line text-slate-600 hover:border-accent/40 hover:text-slate-600'
                                }`}
                              >
                                {a.slice(0, 1)}
                              </button>
                            )
                          })}
                        </div>
                        <p className="mt-1 text-[10px] text-slate-500">{permLabel(value)}</p>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------
// Audit Log tab
// ---------------------------------------------------------------------
function AuditLogTab({ audit, loading, filters, setFilters, page, setPage, onExport }) {
  const pages = audit.totalPages || 0
  return (
    <div className="card">
      <div className="card-header flex-col sm:flex-row items-start sm:items-center gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Audit Log</h3>
          <p className="text-xs text-slate-500">{audit.totalElements} recorded actions</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={filters.adminUserId}
            onChange={(e) => { setFilters((f) => ({ ...f, adminUserId: e.target.value })); setPage(0) }}
            placeholder="Admin ID"
            className="input-dark w-full sm:w-24"
          />
          <input
            value={filters.action}
            onChange={(e) => { setFilters((f) => ({ ...f, action: e.target.value })); setPage(0) }}
            placeholder="Action"
            className="input-dark w-full sm:w-32"
          />
          <input
            value={filters.entityType}
            onChange={(e) => { setFilters((f) => ({ ...f, entityType: e.target.value })); setPage(0) }}
            placeholder="Entity"
            className="input-dark w-full sm:w-32"
          />
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => { setFilters((f) => ({ ...f, dateFrom: e.target.value })); setPage(0) }}
            className="input-dark w-full sm:w-40"
            aria-label="From date"
          />
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => { setFilters((f) => ({ ...f, dateTo: e.target.value })); setPage(0) }}
            className="input-dark w-full sm:w-40"
            aria-label="To date"
          />
          <button onClick={onExport} className="btn-ghost text-sm px-3 py-2">
            <Download size={14} /> CSV
          </button>
        </div>
      </div>

      {loading ? (
        <Skeleton rows={5} cols={6} />
      ) : audit.content?.length === 0 ? (
        <EmptyState title="No audit entries" description="Adjust your filters to see more results." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-ink-DEFAULT/40 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Admin</th>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Entity</th>
                <th className="px-4 py-3 font-medium">Entity ID</th>
                <th className="px-4 py-3 font-medium">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {(audit.content || []).map((a) => (
                <tr key={a.id} className="hover:bg-ink-800/40 transition-colors">
                  <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">{formatDateTime(a.createdAt)}</td>
                  <td className="px-4 py-3 text-slate-700">#{a.adminUserId}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-xs text-accent">
                      {a.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{titleCase(a.entityType)}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{a.entityId || '—'}</td>
                  <td className="px-4 py-3 text-xs text-slate-500 font-mono">{a.ipAddress || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-between px-5 py-3 border-t border-line">
          <span className="text-xs text-slate-500">Page {page + 1} of {pages}</span>
          <div className="flex gap-2">
            <button disabled={page === 0} onClick={() => setPage(page - 1)} className="btn-ghost text-xs px-3 py-1.5">Prev</button>
            <button disabled={page >= pages - 1} onClick={() => setPage(page + 1)} className="btn-ghost text-xs px-3 py-1.5">Next</button>
          </div>
        </div>
      )}
    </div>
  )
}

function roleBadge(role) {
  switch (role) {
    case 'SUPER_ADMIN': return 'danger'
    case 'TRUST_SAFETY_MODERATOR': return 'warning'
    case 'FINANCE_ADMIN': return 'success'
    default: return 'info'
  }
}

function permLabel(value) {
  if (!value || value === 'none') return '—'
  if (value === 'crud') return 'Full'
  if (value === 'create,read,update,delete') return 'Full'
  return titleCase(value)
}
