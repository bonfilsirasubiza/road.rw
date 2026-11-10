import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, Mail, Phone, MapPin, Calendar, ShieldCheck, UserCheck,
  MessageSquare, History, CreditCard, Users as UsersIcon, FileWarning
} from 'lucide-react'
import {
  getUserDetail, getUserActivityLog, getUserNotes, getUserAuditTrail,
  getUserConnections, getUserSubscriptionHistory,
  moderateUser, verifyUser, addUserNote
} from '../../api/admin'
import { useToast } from '../../context/ToastContext'
import Avatar from '../../components/Avatar'
import StatusBadge from '../../components/StatusBadge'
import Modal from '../../components/Modal'
import ConfirmModal from '../../components/ConfirmModal'
import { formatDate, formatDateTime, titleCase, timeAgo } from '../../lib/format'

const TABS = [
  { key: 'profile', label: 'Profile', icon: UsersIcon },
  { key: 'activity', label: 'Activity Log', icon: History },
  { key: 'notes', label: 'Admin Notes', icon: MessageSquare },
  { key: 'audit', label: 'Audit Trail', icon: FileWarning },
  { key: 'connections', label: 'Connections', icon: UsersIcon },
  { key: 'subscriptions', label: 'Subscriptions', icon: CreditCard }
]

export default function UserDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()

  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('profile')

  const [activity, setActivity] = useState([])
  const [notes, setNotes] = useState([])
  const [audit, setAudit] = useState([])
  const [connections, setConnections] = useState([])
  const [subscriptions, setSubscriptions] = useState([])

  const [moderate, setModerate] = useState(false)
  const [verify, setVerify] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [acting, setActing] = useState(false)
  const [modForm, setModForm] = useState({ actionType: 'WARN', reason: '', durationDays: '' })
  const [noteText, setNoteText] = useState('')

  const loadDetail = useCallback(async () => {
    setLoading(true)
    try {
      const r = await getUserDetail(id)
      setUser(r.data)
    } catch {
      toast.error('Could not load user')
    } finally {
      setLoading(false)
    }
  }, [id, toast])

  const loadTabData = useCallback(async () => {
    try {
      const [a, n, au, c, s] = await Promise.all([
        getUserActivityLog(id),
        getUserNotes(id),
        getUserAuditTrail(id),
        getUserConnections(id),
        getUserSubscriptionHistory(id)
      ])
      setActivity(a.data)
      setNotes(n.data)
      setAudit(au.data)
      setConnections(c.data)
      setSubscriptions(s.data)
    } catch {
      // tab data is best-effort
    }
  }, [id])

  useEffect(() => {
    loadDetail()
    loadTabData()
  }, [loadDetail, loadTabData])

  const submitModerate = async () => {
    if (!modForm.reason.trim()) {
      toast.error('A reason is required')
      return
    }
    setActing(true)
    try {
      await moderateUser(id, {
        actionType: modForm.actionType,
        reason: modForm.reason,
        ...(modForm.durationDays ? { durationDays: Number(modForm.durationDays) } : {})
      })
      toast.success(`${titleCase(modForm.actionType)} applied`)
      setModerate(false)
      setModForm({ actionType: 'WARN', reason: '', durationDays: '' })
      loadDetail()
      loadTabData()
    } catch {
      toast.error('Moderation action failed')
    } finally {
      setActing(false)
    }
  }

  const submitVerify = async (approve) => {
    setActing(true)
    try {
      await verifyUser(id, { channel: 'ID', approve })
      toast.success(approve ? 'User marked verified' : 'Verification rejected')
      setVerify(false)
      loadDetail()
      loadTabData()
    } catch {
      toast.error('Verify action failed')
    } finally {
      setActing(false)
    }
  }

  const submitNote = async () => {
    if (!noteText.trim()) return
    setActing(true)
    try {
      await addUserNote(id, { note: noteText.trim() })
      toast.success('Note added')
      setNoteOpen(false)
      setNoteText('')
      loadTabData()
    } catch {
      toast.error('Could not add note')
    } finally {
      setActing(false)
    }
  }

  if (loading && !user) {
    return <div className="card p-12 text-center text-sm text-slate-500">Loading user…</div>
  }

  if (!user) {
    return (
      <div className="card p-12 text-center space-y-3">
        <p className="text-sm text-slate-600">User not found or could not be loaded.</p>
        <button onClick={() => navigate('/admin/users')} className="btn-ghost">Back to users</button>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Top bar */}
      <button onClick={() => navigate('/admin/users')} className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 transition">
        <ArrowLeft size={15} /> Back to users
      </button>

      {/* Header card */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar name={user.displayName} size="xl" />
            <div>
              <h2 className="text-xl font-bold text-slate-900">{user.displayName}</h2>
              <p className="text-sm text-slate-600">{user.email}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <StatusBadge status={user.status} dot />
                {user.verified ? <StatusBadge status="verified" dot /> : <StatusBadge status="unverified" dot />}
                <span className="text-xs text-slate-500">ID #{user.id}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setVerify(true)} className="btn-ghost">
              <ShieldCheck size={15} /> Verify
            </button>
            <button onClick={() => setModerate(true)} className="btn-ghost text-danger border-danger/30">
              <FileWarning size={15} /> Moderate
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Info label="Account type" value={titleCase(user.accountType)} />
          <Info label="Verification" value={titleCase(user.verificationLevel)} />
          <Info label="Subscription" value={titleCase(user.subscriptionTier)} />
          <Info label="Role" value={titleCase(user.role)} />
        </div>
      </div>

      {/* Tabs */}
      <div className="card p-1.5 flex gap-1 overflow-x-auto admin-scroll">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium whitespace-nowrap transition ${
              tab === t.key ? 'bg-ink-600 text-slate-900' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {tab === 'profile' && <ProfileTab user={user} />}
        {tab === 'activity' && <ActivityTab items={activity} />}
        {tab === 'notes' && (
          <NotesTab
            notes={notes}
            onAdd={() => setNoteOpen(true)}
          />
        )}
        {tab === 'audit' && <AuditTab items={audit} />}
        {tab === 'connections' && <ConnectionsTab items={connections} />}
        {tab === 'subscriptions' && <SubscriptionsTab items={subscriptions} />}
      </div>

      {/* Moderate modal */}
      <Modal
        open={moderate}
        onClose={acting ? undefined : () => setModerate(false)}
        title={`Moderate ${user.displayName}`}
        description="Apply a moderation action to this account"
        size="md"
        footer={
          <>
            <button onClick={() => setModerate(false)} disabled={acting} className="btn-ghost">Cancel</button>
            <button onClick={submitModerate} disabled={acting} className="btn-primary">{acting ? 'Working…' : 'Apply action'}</button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Action</span>
            <select value={modForm.actionType} onChange={(e) => setModForm((f) => ({ ...f, actionType: e.target.value }))} className="input-dark">
              {['WARN', 'SUSPEND', 'BAN', 'REINSTATE', 'DELETE'].map((a) => <option key={a} value={a}>{titleCase(a)}</option>)}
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
          {modForm.actionType === 'SUSPEND' && (
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Duration (days, optional)</span>
              <input
                type="number" min="1" value={modForm.durationDays}
                onChange={(e) => setModForm((f) => ({ ...f, durationDays: e.target.value }))}
                placeholder="e.g. 7" className="input-dark"
              />
            </label>
          )}
        </div>
      </Modal>

      {/* Verify modal */}
      <Modal
        open={verify}
        onClose={() => setVerify(false)}
        title={`Verify ${user.displayName}`}
        description="Approve or reject identity verification"
        size="sm"
        footer={
          <>
            <button onClick={() => setVerify(false)} className="btn-ghost">Cancel</button>
            <button onClick={() => submitVerify(false)} className="btn-ghost text-danger">Reject</button>
            <button onClick={() => submitVerify(true)} className="btn-primary">Approve</button>
          </>
        }
      >
        <p className="text-sm text-slate-600">Review the user's documents before approving their verification level (ID channel).</p>
      </Modal>

      {/* Add note modal */}
      <Modal
        open={noteOpen}
        onClose={() => setNoteOpen(false)}
        title="Add note"
        description="Private internal note (not visible to the user)"
        size="md"
        footer={
          <>
            <button onClick={() => setNoteOpen(false)} className="btn-ghost">Cancel</button>
            <button onClick={submitNote} disabled={acting || !noteText.trim()} className="btn-primary">{acting ? 'Saving…' : 'Save note'}</button>
          </>
        }
      >
        <textarea
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          rows={4}
          placeholder="Write a note about this account…"
          className="input-dark resize-none"
        />
      </Modal>
    </div>
  )
}

function Info({ label, value }) {
  return (
    <div className="rounded-xl border border-line bg-ink-DEFAULT/40 px-4 py-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-slate-900">{value || '—'}</p>
    </div>
  )
}

function Row({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <div className="mt-0.5 h-8 w-8 shrink-0 rounded-lg border border-line bg-ink-600 flex items-center justify-center text-slate-600">
        <Icon size={15} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="text-sm text-slate-600">{value || '—'}</p>
      </div>
    </div>
  )
}

function ProfileTab({ user }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="card p-5 lg:col-span-2">
        <h3 className="text-sm font-semibold text-slate-900">About</h3>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">{user.bio || 'No bio provided.'}</p>
        <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-6">
          <Row icon={Mail} label="Email" value={user.email} />
          <Row icon={Phone} label="Phone" value={user.phoneMasked ? `${user.phone} (masked)` : user.phone} />
          <Row icon={MapPin} label="Location" value={[user.city, user.country].filter(Boolean).join(', ')} />
          <Row icon={Calendar} label="Date of birth" value={formatDate(user.dob)} />
        </div>
      </div>
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-slate-900">Details</h3>
        <div className="mt-1">
          <Row icon={UserCheck} label="Gender" value={titleCase(user.gender)} />
          <Row icon={UsersIcon} label="Marital status" value={titleCase(user.maritalStatus)} />
          <Row icon={UsersIcon} label="Profession" value={titleCase(user.profession)} />
          <Row icon={Calendar} label="Joined" value={formatDateTime(user.createdAt)} />
          <Row icon={Calendar} label="Last active" value={timeAgo(user.lastActiveAt)} />
        </div>
        <div className="mt-3">
          <p className="mb-1.5 text-xs text-slate-500">Languages</p>
          <div className="flex flex-wrap gap-1.5">
            {user.languages && user.languages.length > 0 ? (
              user.languages.map((l, i) => (
                <span key={i} className="rounded-full border border-line bg-ink-600 px-2.5 py-0.5 text-xs text-slate-700">{l}</span>
              ))
            ) : (
              <span className="text-sm text-slate-500">—</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function ActivityTab({ items }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Activity log</h3>
          <p className="text-xs text-slate-500">Recent actions on this account</p>
        </div>
      </div>
      {items.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-slate-500">No activity recorded.</p>
      ) : (
        <div className="divide-y divide-line">
          {items.map((it, i) => (
            <div key={i} className="flex items-start justify-between gap-4 px-5 py-3.5">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900">{titleCase(it.action)}</p>
                <p className="mt-0.5 text-xs text-slate-500">{it.module} · {it.description}</p>
              </div>
              <div className="shrink-0 text-right">
                <StatusBadge status={it.status} dot />
                <p className="mt-1 text-xs text-slate-500">{formatDateTime(it.createdAt)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function NotesTab({ notes, onAdd }) {
  return (
    <div className="space-y-4">
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Admin notes</h3>
            <p className="text-xs text-slate-500">Private notes from the moderation team</p>
          </div>
          <button onClick={onAdd} className="btn-primary py-2 px-3 text-xs">+ Add note</button>
        </div>
        {notes.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">No notes yet.</p>
        ) : (
          <div className="divide-y divide-line">
            {notes.map((n) => (
              <div key={n.id} className="px-5 py-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">By admin #{n.adminUserId}</span>
                  <span className="text-xs text-slate-500">{formatDateTime(n.createdAt)}</span>
                </div>
                <p className="mt-1.5 text-sm text-slate-600">{n.note}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function AuditTab({ items }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Audit trail</h3>
          <p className="text-xs text-slate-500">Immutable record of admin actions</p>
        </div>
      </div>
      {items.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-slate-500">No audit records.</p>
      ) : (
        <div className="divide-y divide-line">
          {items.map((it) => (
            <div key={it.id} className="px-5 py-3.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-900">{titleCase(it.action)}</span>
                <span className="text-xs text-slate-500">{formatDateTime(it.createdAt)}</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">{it.entityType} #{it.entityId}</p>
              {it.beforeState && (
                <pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-ink-DEFAULT/50 p-2.5 text-xs text-slate-600 admin-scroll">{it.beforeState}</pre>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ConnectionsTab({ items }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Connections</h3>
          <p className="text-xs text-slate-500">{items.length} connections</p>
        </div>
      </div>
      {items.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-slate-500">No connections recorded.</p>
      ) : (
        <div className="divide-y divide-line">
          {items.map((c, i) => (
            <div key={i} className="flex items-center justify-between px-5 py-3.5">
              <div className="flex items-center gap-3">
                <Avatar name={c.displayName || c.name} size="sm" />
                <div>
                  <p className="text-sm font-medium text-slate-900">{c.displayName || c.name}</p>
                  <p className="text-xs text-slate-500">{c.email || c.status || ''}</p>
                </div>
              </div>
              {c.status && <StatusBadge status={c.status} dot />}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function SubscriptionsTab({ items }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Subscription history</h3>
          <p className="text-xs text-slate-500">{items.length} entries</p>
        </div>
      </div>
      {items.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-slate-500">No subscription history.</p>
      ) : (
        <div className="divide-y divide-line">
          {items.map((s, i) => (
            <div key={i} className="flex items-center justify-between px-5 py-3.5">
              <div>
                <p className="text-sm font-medium text-slate-900">{titleCase(s.tier || s.plan || '')}</p>
                <p className="text-xs text-slate-500">{formatDate(s.startedAt || s.startDate)} – {formatDate(s.endedAt || s.endDate)}</p>
              </div>
              {s.status && <StatusBadge status={s.status} dot />}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
