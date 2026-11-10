import { useEffect, useMemo, useState } from 'react'
import { Building2, Check, X, Ban, Users as UsersIcon, RefreshCw, UserPlus } from 'lucide-react'
import {
  listOrganizations, approveOrganization, rejectOrganization, suspendOrganization,
  getOrganizationMembers, suspendOrganizationMember, createAdminAccount
} from '../../api/admin'
import { useToast } from '../../context/ToastContext'
import StatusBadge from '../../components/StatusBadge'
import Avatar from '../../components/Avatar'
import ConfirmModal from '../../components/ConfirmModal'
import Drawer from '../../components/Drawer'
import CreateAccountModal from '../../components/CreateAccountModal'
import { formatDate, titleCase } from '../../lib/format'

const STATUS_OPTIONS = ['PENDING_ADMIN_REVIEW', 'ACTIVE', 'SUSPENDED', 'REJECTED']

export default function Organizations() {
  const toast = useToast()
  const [orgs, setOrgs] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')

  const [selected, setSelected] = useState(null)
  const [members, setMembers] = useState([])
  const [membersLoading, setMembersLoading] = useState(false)

  const [confirm, setConfirm] = useState(null)
  const [acting, setActing] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)

  const fetchOrgs = async (nextStatus = status) => {
    setLoading(true)
    try {
      const r = await listOrganizations(nextStatus ? { status: nextStatus } : {})
      setOrgs(r.data)
    } catch {
      toast.error('Failed to load organizations')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrgs()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  const statusCount = useMemo(() => {
    return orgs.filter((o) => !status || o.status === status).length
  }, [orgs, status])

  const openMembers = async (org) => {
    setSelected(org)
    setMembersLoading(true)
    try {
      const r = await getOrganizationMembers(org.id)
      setMembers(r.data)
    } catch {
      setMembers([])
      toast.error('Could not load members')
    } finally {
      setMembersLoading(false)
    }
  }

  const runConfirm = async () => {
    setActing(true)
    try {
      if (confirm.action === 'approve') await approveOrganization(confirm.id)
      else if (confirm.action === 'reject') await rejectOrganization(confirm.id)
      else if (confirm.action === 'suspend') await suspendOrganization(confirm.id)
      toast.success(`${titleCase(confirm.action)}d organization`)
      setConfirm(null)
      fetchOrgs()
      loadSelected()
    } catch {
      toast.error('Action failed')
    } finally {
      setActing(false)
    }
  }

  const loadSelected = async () => {
    if (selected) {
      const r = await listOrganizations({})
      const updated = r.data.find((o) => o.id === selected.id)
      if (updated) setSelected(updated)
    }
  }

  const suspendMember = async (memberId) => {
    try {
      await suspendOrganizationMember(memberId)
      toast.success('Member suspended')
      openMembers(selected)
    } catch {
      toast.error('Could not suspend member')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Organizations</h2>
          <p className="mt-0.5 text-sm text-slate-600">Business and community accounts</p>
        </div>
        <button onClick={() => fetchOrgs()} className="btn-ghost self-start sm:self-auto">
          <RefreshCw size={15} /> Refresh
        </button>
        <button onClick={() => setCreateOpen(true)} className="btn-primary flex items-center gap-2">
          <UserPlus size={15} /> Add organization
        </button>
      </div>

      {/* Status filter */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setStatus('')}
          className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${!status ? 'border-primary bg-primary/10 text-primary' : 'border-line text-slate-600 hover:text-slate-900'}`}
        >
          All
        </button>
        {STATUS_OPTIONS.map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${status === s ? 'border-primary bg-primary/10 text-primary' : 'border-line text-slate-600 hover:text-slate-900'}`}
          >
            {titleCase(s)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card p-12 text-center text-sm text-slate-500">Loading organizations…</div>
      ) : orgs.length === 0 ? (
        <div className="card p-12 text-center text-sm text-slate-500">No organizations found.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {orgs.map((org) => (
            <div key={org.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-xl border border-line bg-ink-600 flex items-center justify-center text-accent">
                    <Building2 size={20} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 truncate">{org.orgName}</h3>
                    <p className="text-xs text-slate-500">{org.ownerName} · {org.ownerEmail}</p>
                  </div>
                </div>
                <StatusBadge status={org.status} dot />
              </div>

              <div className="mt-4 flex items-center gap-4 text-sm text-slate-600">
                <span className="flex items-center gap-1.5"><UsersIcon size={14} /> {org.members} members</span>
                <span>Joined {formatDate(org.createdAt)}</span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={() => openMembers(org)} className="btn-ghost py-2 px-3 text-xs">
                  <UsersIcon size={14} /> Members
                </button>
                {org.status === 'PENDING_ADMIN_REVIEW' && (
                  <>
                    <button onClick={() => setConfirm({ id: org.id, action: 'approve' })} className="inline-flex items-center gap-1.5 rounded-xl bg-green-500/10 border border-green-500/30 text-green-700 text-xs font-semibold px-3 py-2 hover:opacity-90 transition">
                      <Check size={14} /> Approve
                    </button>
                    <button onClick={() => setConfirm({ id: org.id, action: 'reject' })} className="inline-flex items-center gap-1.5 rounded-xl bg-danger/10 border border-danger/30 text-red-600 text-xs font-semibold px-3 py-2 hover:opacity-90 transition">
                      <X size={14} /> Reject
                    </button>
                  </>
                )}
                {org.status === 'ACTIVE' && (
                  <button onClick={() => setConfirm({ id: org.id, action: 'suspend' })} className="inline-flex items-center gap-1.5 rounded-xl bg-danger/10 border border-danger/30 text-red-600 text-xs font-semibold px-3 py-2 hover:opacity-90 transition">
                    <Ban size={14} /> Suspend
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Members drawer */}
      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.orgName}
        description={`${members.length} members`}
        width="lg"
      >
        {membersLoading ? (
          <p className="py-10 text-center text-sm text-slate-500">Loading members…</p>
        ) : members.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">No members.</p>
        ) : (
          <div className="divide-y divide-line">
            {members.map((m) => (
              <div key={m.id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <Avatar name={m.displayName || m.name || m.email || ''} size="sm" />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{m.displayName || m.name || 'Member'}</p>
                    <p className="text-xs text-slate-500">{m.email || ''}</p>
                    <p className="text-xs text-slate-500">{titleCase(m.accountType)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={m.status} dot />
                  <button onClick={() => suspendMember(m.id)} className="text-xs text-danger hover:underline" title="Suspend member">
                    Suspend
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Drawer>

      <ConfirmModal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={runConfirm}
        loading={acting}
        danger={confirm?.action === 'reject' || confirm?.action === 'suspend'}
        title={`${titleCase(confirm?.action || '')} organization`}
        description={`You are about to ${confirm?.action} this organization. This action is recorded in the audit log.`}
        confirmLabel={confirm?.action}
      />

      <CreateAccountModal open={createOpen} onClose={() => setCreateOpen(false)}
        accountType="ORGANISATION_AGENCY" creating={creating}
        onCreate={async (payload) => {
          setCreating(true)
          try {
            const res = await createAdminAccount(payload)
            toast.success(`Organization created (${res.data.username})`)
            setCreateOpen(false)
            fetchOrgs()
          } catch {
            toast.error('Failed to create organization account')
          } finally { setCreating(false) }
        }} />
    </div>
  )
}
