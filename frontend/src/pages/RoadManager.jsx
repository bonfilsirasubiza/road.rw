import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useDark } from '../components/landing/SectionShell'
import roadManagerApi, {
  OPERATIONAL_STATUS_OPTIONS,
  PERMISSION_OPTIONS,
  STATUS_FILTERS,
} from '../api/roadManager'
import { useToast } from '../context/ToastContext'
import Avatar from '../components/Avatar'
import Modal from '../components/Modal'
import ConfirmModal from '../components/ConfirmModal'
import ChatSuggestionsPanel from '../components/chat/ChatSuggestionsPanel'
import PaywallModal from '../components/PaywallModal'
import { getMyEvents, checkInEvent } from '../api/rewards'
import { earningsApi } from '../api/earnings'
import {
  UserRoundCog,
  Plus,
  Search,
  Check,
  X,
  ShieldAlert,
  History,
  Eye,
  Crown,
  Clock3,
  UserCheck,
  RotateCcw,
  Activity,
  Send,
  CalendarClock,
  CalendarPlus,
  CalendarDays,
  MessageSquare,
  Wallet,
  ClipboardCheck,
  CheckCircle2,
  Flag,
  Loader2,
  AlertTriangle,
  BellRing,
  KeyRound,
  Timer,
  ArrowUpDown,
  UserPlus,
} from 'lucide-react'

const STATUS_TONE = {
  ACTIVE: 'green',
  PENDING: 'amber',
  DECLINED: 'red',
  REVOKED: 'red',
  CANCELLED: 'muted',
  EXPIRED: 'muted',
}

const fmt = (iso) =>
  iso
    ? new Date(iso).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'

const fmtDay = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '—'

// Convert an ISO timestamp to the value a <input type="datetime-local"> needs,
// in the viewer's local time. Naive `slice(0, 16)` keeps the UTC digits and
// shows the wrong wall-clock time for anyone not on UTC.
const toLocalInput = (iso) => {
  if (!iso) return ''
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`
}

// A datetime-local string is local wall-clock with no zone; send an absolute
// ISO instant so the server does not have to guess the timezone.
const toIsoInstant = (local) => {
  if (!local) return null
  const dt = new Date(local)
  return Number.isNaN(dt.getTime()) ? null : dt.toISOString()
}

const permLabel = (value) =>
  PERMISSION_OPTIONS.find((p) => p.value === value)?.label || value.replaceAll('_', ' ')

function cls(d, light, dark) {
  return d ? dark : light
}

export default function RoadManager() {
  const d = useDark()
  const toast = useToast()
  const [searchParams] = useSearchParams()
  const ROAD_MANAGER_TABS = [
    'overview', 'managed', 'requests', 'activity',
    'events', 'create', 'attendees', 'suggestions', 'earnings',
  ]
  const tabParam = searchParams.get('tab')
  const [tab, setTab] = useState(ROAD_MANAGER_TABS.includes(tabParam) ? tabParam : 'overview')
  const [managed, setManaged] = useState([])
  const [requests, setRequests] = useState([])
  const [activity, setActivity] = useState([])
  const [overview, setOverview] = useState(null)
  const [myEvents, setMyEvents] = useState(null)
  const [suggestions, setSuggestions] = useState(null)
  const [earnings, setEarnings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [manage, setManage] = useState(null)
  const [requestModal, setRequestModal] = useState(false)
  const [accessLink, setAccessLink] = useState(null)
  const [bulkStatusOpen, setBulkStatusOpen] = useState(false)
  const [bulkStatusIds, setBulkStatusIds] = useState(() => new Set())
  const [confirm, setConfirm] = useState(null)
  const [revokeTarget, setRevokeTarget] = useState(null)
  const [addPersonOpen, setAddPersonOpen] = useState(false)
  const [eligible, setEligible] = useState(null)

  // Keep the open tab in step with the sidebar deep-link (`?tab=`).
  useEffect(() => {
    if (tabParam && ROAD_MANAGER_TABS.includes(tabParam) && tabParam !== tab) {
      setTab(tabParam)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabParam])

  const load = async (silent = false) => {
    if (!silent) setLoading(true)
    setError(null)
    try {
      const [o, m, r, a] = await Promise.all([
        roadManagerApi.overview(),
        roadManagerApi.managed(),
        roadManagerApi.requestsReceived(),
        roadManagerApi.activity(),
      ])
      setOverview(o.data || null)
      setManaged(m.data || [])
      setRequests(r.data || [])
      setActivity(a.data || [])
    } catch (err) {
      setError(err.message || 'Failed to load Road Manager data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  // Road Manager requires an active in-person Platinum subscription. Ineligible
  // members are blocked here as well as in the sidebar, so a bookmarked URL
  // cannot be used to bypass the gate.
  useEffect(() => {
    let cancelled = false
    roadManagerApi
      .checkEligibility()
      .then((res) => {
        if (!cancelled) setEligible(!!(res.data && res.data.eligible))
      })
      .catch(() => {
        if (!cancelled) setEligible(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const onEvent = () => load(true)
    window.addEventListener('roadnet:road-manager', onEvent)
    return () => window.removeEventListener('roadnet:road-manager', onEvent)
  }, [])

  const [paywallOpen, setPaywallOpen] = useState(false)

  useEffect(() => {
    if (eligible === false) setPaywallOpen(true)
  }, [eligible])

  // The Event Manager tabs fetch lazily: a member who never opens them makes no
  // extra calls, and each tab keeps an honest empty state when the API is empty.
  useEffect(() => {
    let cancelled = false
    if ((tab === 'events' || tab === 'attendees') && myEvents === null) {
      getMyEvents()
        .then((r) => { if (!cancelled) setMyEvents(Array.isArray(r.data) ? r.data : (r.data?.events || [])) })
        .catch(() => { if (!cancelled) setMyEvents([]) })
    } else if (tab === 'suggestions' && suggestions === null) {
      roadManagerApi.chatSuggestions()
        .then((r) => { if (!cancelled) setSuggestions(Array.isArray(r.data) ? r.data : []) })
        .catch(() => { if (!cancelled) setSuggestions([]) })
    } else if (tab === 'earnings' && earnings === null) {
      earningsApi.summary()
        .then((r) => { if (!cancelled) setEarnings(r.data || {}) })
        .catch(() => { if (!cancelled) setEarnings({}) })
    }
    return () => { cancelled = true }
  }, [tab, myEvents, suggestions, earnings])

  const refresh = async (msg) => {
    await load(true)
    if (msg) toast.success(msg)
  }

  const pendingCount = useMemo(
    () => (requests || []).filter((r) => r.status === 'PENDING').length,
    [requests]
  )

  const askConfirm = (conf) => {
    setConfirm(conf)
    setBulkStatusOpen(false)
  }

  const runConfirm = async () => {
    if (!confirm) return
    setConfirm({ ...confirm, busy: true })
    const { ok, msg } = await confirm.run()
    if (!ok) {
      toast.error(confirm.errorMsg || 'Something went wrong.')
    } else {
      await refresh(msg)
    }
    setConfirm(null)
  }

  const requestManage = async (ownerId, permissions) => {
    try {
      await roadManagerApi.requestPermission(ownerId, permissions.length ? permissions : ['VIEW'])
      await refresh(`Request sent — ${permissions.length} permission(s) requested.`)
      setRequestModal(false)
      return true
    } catch (err) {
      toast.error(err.message || 'Could not send the request.')
      return false
    }
  }

  const respond = async (id, allow) => {
    try {
      await roadManagerApi.respond(id, allow)
      await refresh(allow ? 'Request approved.' : 'Request declined.')
    } catch (err) {
      toast.error(err.message || 'Could not respond to the request.')
    }
  }

  const bulkRespond = async (ids, allow) => {
    try {
      const res = await roadManagerApi.bulkRespond(ids, allow)
      const ok = (res.data || []).filter((r) => r.ok).length
      toast.success(`${ok}/${ids.length} request(s) ${allow ? 'approved' : 'declined'}.`)
      await load(true)
    } catch (err) {
      toast.error(err.message || 'Bulk action failed.')
    }
  }

  const revoke = (id, name) => {
    // A reason is collected up front so the manager gets an explanation in
    // their chat suggestions rather than a silent disconnect.
    setRevokeTarget({ id, name, reason: '' })
  }

  const confirmRevoke = (composedReason) => {
    const { id, name } = revokeTarget
    const reason = (composedReason || '').trim()
    setRevokeTarget(null)
    askConfirm({
      kind: 'revoke',
      title: 'Revoke access',
      description: `Revoke ${name}'s Road Manager access?${
        reason ? ` Reason: ${reason}` : ' No reason given.'
      } This is immediate, irreversible and logged.`,
      label: 'Revoke access',
      danger: true,
      run: () => roadManagerApi.revokeWithReason(id, reason).then(() => ({ ok: true })),
    })
  }

  const bulkRevoke = async (ids) => {
    askConfirm({
      kind: 'bulkRevoke',
      title: `Revoke access for ${ids.length} profile(s)?`,
      description:
        'The selected managers lose access immediately. Each profile is revoked individually; permissions are checked per profile.',
      label: `Revoke ${ids.length}`,
      danger: true,
      run: async () => {
        const res = await roadManagerApi.bulkRevoke(ids)
        const ok = (res.data || []).filter((r) => r.ok).length
        const skipped = (res.data || []).filter((r) => !r.ok)
        if (skipped.length) {
          return { ok: true, msg: `${ok} revoked, ${skipped.length} skipped.` }
        }
        return { ok: true, msg: `${ok} authorization(s) revoked.` }
      },
    })
  }

  const withdraw = async (id) => {
    try {
      await roadManagerApi.withdraw(id)
      await refresh('Request withdrawn.')
    } catch (err) {
      toast.error(err.message || 'Could not withdraw the request.')
    }
  }

  const bulkStatus = async (status) => {
    const ids = Array.from(bulkStatusIds)
    setBulkStatusOpen(false)
    try {
      const res = await roadManagerApi.bulkStatus(ids, status)
      const ok = (res.data || []).filter((r) => r.ok).length
      toast.success(`${ok}/${ids.length} profile(s) set to ${status.replaceAll('_', ' ').toLowerCase()}.`)
      await load(true)
    } catch (err) {
      toast.error(err.message || 'Bulk status update failed.')
    }
  }

  const updatePermissions = async (id, permissions) => {
    try {
      await roadManagerApi.updatePermissions(id, permissions)
      await refresh('Permissions updated and logged.')
      setAccessLink(null)
    } catch (err) {
      toast.error(err.message || 'Could not update permissions.')
    }
  }

  const addPerson = async (payload) => {
    try {
      const res = await roadManagerApi.addPerson(payload)
      const created = res.data && !res.data.existingAccount
      await load(true)
      toast.success(
        created
          ? 'Account created. Login details were emailed to them; they can change the password after signing in.'
          : 'Existing account linked. They have been notified and can revoke access at any time.'
      )
      setAddPersonOpen(false)
      return true
    } catch (err) {
      toast.error(err.message || 'Could not add this person.')
      return false
    }
  }

  const sendAnnouncement = async (link, message) => {
    try {
      await roadManagerApi.announce(link.ownerId, message)
      await refresh('Announcement sent.')
      setManage(null)
    } catch (err) {
      toast.error(err.message || 'Could not post the announcement.')
    }
  }

  const doCheckIn = async (eventId, qr) => {
    try {
      await checkInEvent(eventId, qr)
      toast.success('Checked in.')
      return true
    } catch (err) {
      toast.error(err.message || 'Could not check in.')
      return false
    }
  }

  const requestPayout = async () => {
    try {
      await earningsApi.requestPayout()
      toast.success('Payout requested.')
      const r = await earningsApi.summary().catch(() => null)
      if (r) setEarnings(r.data || {})
      return true
    } catch (err) {
      toast.error(err.message || 'Could not request a payout.')
      return false
    }
  }

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'managed', label: 'Managed profiles', count: managed.length },
    { key: 'requests', label: 'Requests', count: pendingCount },
    { key: 'activity', label: 'Activity log', count: activity.length },
    { key: 'events', label: 'My events', count: myEvents?.length || 0 },
    { key: 'create', label: 'Create event' },
    { key: 'attendees', label: 'Attendees and check-in' },
    { key: 'suggestions', label: 'Chat suggestions', count: suggestions?.filter((s) => !s.read).length || 0 },
    { key: 'earnings', label: 'Earnings' },
  ]

  return (
    <div className={`portal-page-bg min-h-full ${cls(d, 'text-slate-800', 'text-slate-100')}`}>
      {/* Header */}
      <div className="px-4 pb-2 pt-6 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold ring-1 ${cls(d, 'bg-primary/10 text-primary ring-primary/20', 'bg-primary/25 text-white ring-primary/40')}`}>
              <UserRoundCog className="h-3.5 w-3.5" /> Road Manager
            </span>
            <h1 className={`mt-2 text-2xl font-bold tracking-tight sm:text-3xl ${cls(d, 'text-slate-900', 'text-white')}`}>
              Road Manager
            </h1>
            <p className={`mt-1 max-w-2xl text-sm ${cls(d, 'text-slate-600', 'text-slate-400')}`}>
              Manage Road profiles on behalf of their owners — consent-first, permission-based, fully audited.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {eligible && (
              <button
                type="button"
                onClick={() => setAddPersonOpen(true)}
                className="btn-portal-primary"
              >
                <UserPlus className="h-4 w-4" /> Add new person
              </button>
            )}
            <button
              type="button"
              onClick={() => setRequestModal(true)}
              className="btn-portal-primary"
            >
              <Plus className="h-4 w-4" /> Request to manage
            </button>
          </div>
        </div>
      </div>

      {eligible === false && (
        <div role="status" className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-500/10 px-4 py-3 text-sm text-amber-700 ring-1 ring-amber-500/20 sm:mx-6 dark:text-amber-300">
          <span>
            Road Manager requires an active Platinum subscription purchased in person.
          </span>
          <button
            type="button"
            onClick={() => setPaywallOpen(true)}
            className="rounded-full bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700"
          >
            Get Platinum
          </button>
        </div>
      )}

      <PaywallModal
        open={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        feature="road_manager"
        includePlatinum
        defaultChoice="platinum"
        onSuccess={() => {
          setPaywallOpen(false)
          roadManagerApi.checkEligibility()
            .then((res) => setEligible(!!(res.data && res.data.eligible)))
            .catch(() => setEligible(false))
        }}
      />

      {error && (
        <div role="alert" className="mx-4 mt-4 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-600 ring-1 ring-red-500/20 sm:mx-6 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div role="tablist" aria-label="Road Manager sections" className="flex flex-wrap gap-2 px-4 pt-6 sm:px-6">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === t.key
                ? 'bg-primary text-white shadow-sm'
                : cls(d, 'text-slate-600 hover:bg-primary/10 hover:text-primary', 'text-slate-300 hover:bg-white/10 hover:text-white')
            }`}
          >
            {t.label}
            {t.count > 0 && (
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${tab === t.key ? 'bg-white/20 text-white' : 'bg-primary/10 text-primary'}`}>
                {t.key === 'requests' && (
                  <span className="portal-alert-dot animate-pulse">
                    <span className="sr-only">needs attention</span>
                  </span>
                )}
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="px-4 pb-8 pt-4 sm:px-6">
        {loading && !overview ? (
          <div className="flex min-h-[40vh] items-center justify-center">
            <span className="h-9 w-9 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
          </div>
        ) : tab === 'overview' ? (
          <OverviewTab d={d} overview={overview} onRequest={() => setRequestModal(true)} onOpen={setTab} />
        ) : tab === 'managed' ? (
          <ManagedTab
            d={d}
            managed={managed}
            onView={setManage}
            onRevoke={revoke}
            onBulkRevoke={bulkRevoke}
            onBulkStatus={(ids) => {
              setBulkStatusIds(new Set(ids))
              setBulkStatusOpen(true)
            }}
            onEditAccess={setAccessLink}
            onNewRequest={() => setRequestModal(true)}
          />
        ) : tab === 'requests' ? (
          <RequestsTab
            d={d}
            requests={requests}
            managed={managed}
            onRespond={respond}
            onBulkRespond={bulkRespond}
            onWithdraw={withdraw}
          />
        ) : tab === 'events' ? (
          <EventsTab d={d} events={myEvents} />
        ) : tab === 'create' ? (
          <CreateEventTab d={d} toast={toast} />
        ) : tab === 'attendees' ? (
          <AttendeesTab d={d} events={myEvents} onCheckIn={doCheckIn} />
        ) : tab === 'suggestions' ? (
          <SuggestionsTab d={d} suggestions={suggestions} />
        ) : tab === 'earnings' ? (
          <EarningsTab d={d} earnings={earnings} onPayout={requestPayout} />
        ) : (
          <ActivityTab d={d} managed={managed} activity={activity} />
        )}
      </div>

      {/* Request modal with permission preview */}
      <RequestModal
        d={d}
        open={requestModal}
        onClose={() => setRequestModal(false)}
        onSend={requestManage}
      />

      {/* Revoke with a reason, so the manager is told why */}
      <RevokeReasonModal
        d={d}
        target={revokeTarget}
        onClose={() => setRevokeTarget(null)}
        onConfirm={confirmRevoke}
      />

      {/* Add New Person: creates the account if needed, links an existing one */}
      <AddPersonModal
        d={d}
        open={addPersonOpen}
        onClose={() => setAddPersonOpen(false)}
        onSubmit={addPerson}
      />

      {/* Manage console */}
      <Modal open={!!manage} onClose={() => setManage(null)} title="Manage this profile" size="xl" hideClose={!manage}>
        {manage && (
          <ManageConsole d={d} link={manage} onRefresh={() => load(true)} onAnnounce={sendAnnouncement} />
        )}
      </Modal>

      {/* Owner permission editor with preview */}
      <AccessModal
        d={d}
        link={accessLink}
        onClose={() => setAccessLink(null)}
        onSave={updatePermissions}
      />

      {/* Manager bulk status picker */}
      <BulkStatusModal
        d={d}
        open={bulkStatusOpen}
        count={bulkStatusIds?.size || 0}
        onClose={() => setBulkStatusOpen(false)}
        onApply={bulkStatus}
      />

      {/* Destructive-action confirmation */}
      <ConfirmModal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={runConfirm}
        title={confirm?.title}
        description={confirm?.description}
        confirmLabel={confirm?.label}
        danger={confirm?.danger}
        loading={confirm?.busy}
      />
    </div>
  )
}

/* =====================================================================
 * Overview tab
 * =================================================================== */

function OverviewTab({ d, overview, onRequest, onOpen }) {
  const kpi = overview?.kpi || {}
  const attention = overview?.attention || []
  const quickActions = overview?.quickActions || []
  const upcoming = overview?.upcomingAppointments || []
  const recent = overview?.recentActivity || []

  const openFromAction = (action) => {
    if (action === 'request') {
      return onRequest()
    }
    if (action === 'respond' || action === 'requests') return onOpen('requests')
    if (action === 'managed' || action === 'appointments') return onOpen('managed')
  }

  return (
    <div className="space-y-5">
      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi d={d} icon={UserCheck} label="Active managed" value={kpi.managedActive || 0} tone="primary" />
        <Kpi d={d} icon={Clock3} label="Outgoing pending" value={kpi.pendingOutgoing || 0} tone="amber" />
        <Kpi d={d} icon={ShieldAlert} label="Need your decision" value={kpi.awaitingDecision || 0} tone="sky" />
        <Kpi d={d} icon={CalendarClock} label="Upcoming (7d)" value={kpi.upcomingAppointments || 0} tone="green" />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Attention center + quick actions */}
        <div className="space-y-5 lg:col-span-2">
          <section aria-label="Attention center" className={`rounded-2xl border p-4 shadow-sm ${cls(d, 'border-slate-200 bg-white', 'border-white/10 bg-night-800')}`}>
            <h2 className={`flex items-center gap-2 text-sm font-bold ${cls(d, 'text-slate-800', 'text-slate-200')}`}>
              <BellRing className="h-4 w-4 text-primary" aria-hidden="true" />
              Attention center
            </h2>
            {attention.length === 0 ? (
              <p className={`mt-3 text-sm ${cls(d, 'text-slate-500', 'text-slate-400')}`}>
                All caught up — nothing needs your attention.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {attention.map((a) => (
                  <li key={a.key} className={`flex items-start justify-between gap-3 rounded-xl border px-3.5 py-3 ${cls(d, 'border-amber-200 bg-amber-50/60', 'border-amber-400/20 bg-amber-500/10')}`}>
                    <div className="flex items-start gap-3">
                      <AlertTriangle className={`mt-0.5 h-4 w-4 shrink-0 ${cls(d, 'text-amber-600', 'text-amber-400')}`} aria-hidden="true" />
                      <p className={`text-sm ${cls(d, 'text-slate-700', 'text-slate-300')}`}>{a.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openFromAction(a.action)}
                      className={`shrink-0 rounded-lg px-3 py-1 text-xs font-semibold ring-1 transition ${cls(d, 'bg-primary/10 text-primary ring-primary/20 hover:bg-primary/20', 'bg-primary/25 text-white ring-primary/40 hover:bg-primary/35')}`}
                    >
                      View
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-label="Quick actions" className={`rounded-2xl border p-4 shadow-sm ${cls(d, 'border-slate-200 bg-white', 'border-white/10 bg-night-800')}`}>
            <h2 className={`flex items-center gap-2 text-sm font-bold ${cls(d, 'text-slate-800', 'text-slate-200')}`}>
              <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
              Quick actions
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {quickActions.map((q) => (
                <button
                  key={q.action}
                  type="button"
                  disabled={!q.enabled}
                  onClick={() => openFromAction(q.action)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold ring-1 transition disabled:cursor-not-allowed disabled:opacity-40 ${cls(
                    d,
                    'bg-primary/10 text-primary ring-primary/20 hover:bg-primary/20',
                    'bg-primary/25 text-white ring-primary/40 hover:bg-primary/35'
                  )}`}
                >
                  {q.action === 'request' && <Plus className="h-4 w-4" aria-hidden="true" />}
                  {q.action === 'respond' && <Check className="h-4 w-4" aria-hidden="true" />}
                  {q.action === 'revoke' && <ShieldAlert className="h-4 w-4" aria-hidden="true" />}
                  {q.action === 'status' && <Flag className="h-4 w-4" aria-hidden="true" />}
                  {q.label}
                </button>
              ))}
            </div>
          </section>

          <section aria-label="Upcoming appointments" className={`rounded-2xl border p-4 shadow-sm ${cls(d, 'border-slate-200 bg-white', 'border-white/10 bg-night-800')}`}>
            <h2 className={`flex items-center gap-2 text-sm font-bold ${cls(d, 'text-slate-800', 'text-slate-200')}`}>
              <CalendarClock className="h-4 w-4 text-primary" aria-hidden="true" />
              Upcoming appointments
            </h2>
            {upcoming.length === 0 ? (
              <p className={`mt-3 text-sm ${cls(d, 'text-slate-500', 'text-slate-400')}`}>
                No appointments in the next 7 days.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {upcoming.map((a) => (
                  <li key={a.id} className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${cls(d, 'border-slate-200', 'border-white/10')}`}>
                    <div className="min-w-0">
                      <p className={`flex items-center gap-2 truncate text-sm font-semibold ${cls(d, 'text-slate-800', 'text-slate-200')}`}>
                        {a.title}
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide ${cls(d, 'bg-primary/10 text-primary', 'bg-primary/25 text-white')}`}>
                          {a.status}
                        </span>
                      </p>
                      <p className={`mt-0.5 text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>
                        {fmt(a.scheduledAt)}
                        {a.durationMinutes ? ` · ${a.durationMinutes} min` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpen('managed')}
                      className={`shrink-0 rounded-lg px-3 py-1 text-xs font-semibold ring-1 transition ${cls(d, 'bg-slate-100 text-slate-700 ring-slate-200 hover:bg-slate-200', 'bg-white/5 text-slate-300 ring-white/15 hover:bg-white/10')}`}
                    >
                      Manage
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Recent activity */}
        <section aria-label="Recent changes" className={`h-fit rounded-2xl border p-4 shadow-sm ${cls(d, 'border-slate-200 bg-white', 'border-white/10 bg-night-800')}`}>
          <h2 className={`flex items-center gap-2 text-sm font-bold ${cls(d, 'text-slate-800', 'text-slate-200')}`}>
            <History className="h-4 w-4 text-primary" aria-hidden="true" />
            Recent changes
          </h2>
          {recent.length === 0 ? (
            <p className={`mt-3 text-sm ${cls(d, 'text-slate-500', 'text-slate-400')}`}>
              No management activity yet.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {recent.map((a) => (
                <li key={a.id} className="flex items-start gap-3">
                  <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ring-1 ${cls(d, 'bg-primary/10 text-primary ring-primary/20', 'bg-primary/25 text-white ring-primary/40')}`}>
                    <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className={`truncate text-xs font-medium ${cls(d, 'text-slate-800', 'text-slate-200')}`}>
                      {a.action?.replaceAll('_', ' ')}
                    </p>
                    <p className={`truncate text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>
                      by {a.actorName || `user #${a.actorId}`} · {fmt(a.timestamp)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

/* =====================================================================
 * Managed profiles workspace
 * =================================================================== */

function ManagedTab({ d, managed, onView, onRevoke, onBulkRevoke, onBulkStatus, onEditAccess, onNewRequest }) {
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [permFilter, setPermFilter] = useState('')
  const [sort, setSort] = useState('request')
  const [selected, setSelected] = useState(() => new Set())

  const toggle = (id) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAll = (ids) => {
    setSelected((prev) => {
      const next = new Set(prev)
      const allSelected = ids.every((id) => next.has(id))
      ids.forEach((id) => (allSelected ? next.delete(id) : next.add(id)))
      return next
    })
  }

  const filtered = useMemo(() => {
    let list = managed
    if (statusFilter !== 'ALL') list = list.filter((m) => m.status === statusFilter)
    if (permFilter) list = list.filter((m) => (m.permissions || []).includes(permFilter))
    if (q.trim()) {
      const needle = q.trim().toLowerCase()
      list = list.filter(
        (m) =>
          (m.ownerName || '').toLowerCase().includes(needle) ||
          (m.ownerUsername || '').toLowerCase().includes(needle)
      )
    }
    const cmp = {
      request: (a, b) => new Date(b.requestedAt) - new Date(a.requestedAt),
      name: (a, b) => (a.ownerName || '').localeCompare(b.ownerName || ''),
      active: (a, b) => new Date(b.lastManagedActionAt || b.authorizedAt || b.requestedAt) - new Date(a.lastManagedActionAt || a.authorizedAt || a.requestedAt),
    }[sort]
    return [...list].sort(cmp)
  }, [managed, q, statusFilter, permFilter, sort])

  const selectable = filtered.map((m) => m.id)
  const allSelected = selectable.length > 0 && selectable.every((id) => selected.has(id))
  const canRevokeSelected = selectable.some((id) => {
    const m = managed.find((x) => x.id === id)
    return m?.myRole === 'owner' && selected.has(id)
  })
  const canStatusSelected = selectable.some((id) => {
    const m = managed.find((x) => x.id === id)
    return m?.myRole === 'manager' && m?.status === 'ACTIVE' && selected.has(id)
  })

  const selectedIds = () => selectable.filter((id) => selected.has(id))

  const selectCls = d
    ? 'border-white/10 bg-night-800 text-white focus:border-primary/50'
    : 'border-slate-300 bg-white text-slate-800 focus:border-primary/50'

  if (!managed.length) {
    return (
      <div className={`flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed py-16 text-center ${cls(d, 'border-slate-300', 'border-white/15')}`}>
        <UserRoundCog className={`h-10 w-10 ${cls(d, 'text-slate-300', 'text-slate-600')}`} />
        <div>
          <p className={`text-base font-semibold ${cls(d, 'text-slate-700', 'text-slate-300')}`}>You are not managing any profiles</p>
          <p className={`mt-1 text-sm ${cls(d, 'text-slate-500', 'text-slate-400')}`}>Request permission to manage someone's Road profile.</p>
        </div>
        <button type="button" onClick={onNewRequest} className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white">
          <Plus className="h-4 w-4" /> Request to manage
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className={`rounded-2xl border p-3 shadow-sm ${cls(d, 'border-slate-200 bg-white', 'border-white/10 bg-night-800')}`}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${cls(d, 'text-slate-400', 'text-slate-500')}`} aria-hidden="true" />
            <label className="sr-only" htmlFor="rm-search">Search managed profiles</label>
            <input
              id="rm-search"
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name or username…"
              className={`w-full rounded-xl border py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 ${selectCls}`}
            />
          </div>
          <label className="sr-only" htmlFor="rm-status">Filter by status</label>
          <select
            id="rm-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={`rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 ${selectCls}`}
          >
            <option value="ALL">All statuses</option>
            {STATUS_FILTERS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          <label className="sr-only" htmlFor="rm-perm">Filter by permission</label>
          <select
            id="rm-perm"
            value={permFilter}
            onChange={(e) => setPermFilter(e.target.value)}
            className={`rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 ${selectCls}`}
          >
            <option value="">All permissions</option>
            {PERMISSION_OPTIONS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
          <label className="sr-only" htmlFor="rm-sort">Sort by</label>
          <select
            id="rm-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 ${selectCls}`}
          >
            <option value="request">Newest request</option>
            <option value="name">Name A–Z</option>
            <option value="active">Recently active</option>
          </select>
        </div>

        {/* Bulk bar */}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleAll(selectable)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ring-1 transition ${cls(d, 'bg-slate-100 text-slate-700 ring-slate-200 hover:bg-slate-200', 'bg-white/5 text-slate-300 ring-white/15 hover:bg-white/10')}`}
          >
            <span aria-hidden="true">{allSelected ? '☑' : '□'}</span> Select all ({selectable.length})
          </button>
          {selectedIds().length > 0 && (
            <>
              <span className={`text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`} aria-live="polite">
                {selectedIds().length} selected
              </span>
              {canRevokeSelected && (
                <button
                  type="button"
                  onClick={() => onBulkRevoke(selectedIds())}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-500/10 px-2.5 py-1.5 text-xs font-semibold text-red-600 ring-1 ring-red-200 transition hover:bg-red-500/20 dark:text-red-400 dark:ring-red-400/30"
                >
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> Revoke
                </button>
              )}
              {canStatusSelected && (
                <button
                  type="button"
                  onClick={() => onBulkStatus(selectedIds())}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ring-1 transition ${cls(d, 'bg-primary/10 text-primary ring-primary/20 hover:bg-primary/20', 'bg-primary/25 text-white ring-primary/40 hover:bg-primary/35')}`}
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" /> Set status
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelected(new Set())}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ring-1 transition ${cls(d, 'bg-slate-100 text-slate-700 ring-slate-200 hover:bg-slate-200', 'bg-white/5 text-slate-300 ring-white/15 hover:bg-white/10')}`}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" /> Clear
              </button>
            </>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className={`flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed py-14 text-center ${cls(d, 'border-slate-300', 'border-white/15')}`}>
          <Search className={`h-8 w-8 ${cls(d, 'text-slate-300', 'text-slate-600')}`} aria-hidden="true" />
          <p className={`text-sm ${cls(d, 'text-slate-500', 'text-slate-400')}`}>No profiles match these filters.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl border p-4 shadow-sm transition ${cls(d, 'border-slate-200 bg-white', 'border-white/10 bg-night-800')} ${
                selected.has(m.id) ? 'ring-2 ring-primary/50' : ''
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => toggle(m.id)}
                    aria-pressed={selected.has(m.id)}
                    className={`mt-1 hidden h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] font-bold sm:flex ${selected.has(m.id) ? 'border-primary bg-primary text-white' : cls(d, 'border-slate-300', 'border-white/20')}`}
                    aria-label={selected.has(m.id) ? 'Deselect from bulk actions' : 'Select for bulk actions'}
                  >
                    {selected.has(m.id) ? '✓' : ''}
                  </button>
                  <Avatar name={m.ownerName} src={m.ownerImage} size="lg" className="ring-2 ring-primary/20" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`font-semibold ${cls(d, 'text-slate-900', 'text-white')}`}>{m.ownerName}</span>
                      <StatusBadge d={d} status={m.status} />
                      {m.myRole === 'owner' && (
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide ${cls(d, 'bg-rose-50 text-rose-700 ring-1 ring-rose-200', 'bg-rose-500/15 text-rose-400 ring-1 ring-rose-400/30')}`}>
                          I own
                        </span>
                      )}
                    </div>
                    <div className={`mt-0.5 truncate text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>
                      @{m.ownerUsername} · requested {fmt(m.requestedAt)}
                      {m.authorizedAt ? ` · approved ${fmt(m.authorizedAt)}` : ''}
                    </div>
                    <div className="mt-2">
                      <PermBadges d={d} permissions={m.permissions || []} />
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {m.myRole === 'owner' && m.status === 'ACTIVE' && (
                    <button
                      type="button"
                      onClick={() => onEditAccess(m)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ring-1 ${cls(d, 'bg-rose-50 text-rose-700 ring-rose-200 hover:bg-rose-100', 'bg-rose-500/15 text-rose-400 ring-rose-400/30 hover:bg-rose-500/25')}`}
                    >
                      <KeyRound className="h-3.5 w-3.5" aria-hidden="true" /> Permissions
                    </button>
                  )}
                  {m.status === 'ACTIVE' && (
                    <button
                      type="button"
                      onClick={() => onView(m)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ring-1 ${cls(d, 'bg-primary/10 text-primary ring-primary/20 hover:bg-primary/20', 'bg-primary/25 text-white ring-primary/40 hover:bg-primary/35')}`}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" /> {m.myRole === 'owner' ? 'View' : 'View & act'}
                    </button>
                  )}
                  {m.myRole === 'owner' && ['ACTIVE', 'PENDING', 'EXPIRED'].includes(m.status) && (
                    <button
                      type="button"
                      onClick={() => onRevoke(m.id, m.managerName)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ring-1 ${cls(d, 'bg-red-500/10 text-red-700 ring-red-200 hover:bg-red-500/20', 'bg-red-500/15 text-red-400 ring-red-400/30 hover:bg-red-500/25')}`}
                    >
                      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> Revoke
                    </button>
                  )}
                </div>
              </div>
              {(m.nextAppointment || m.lastManagedActionAt) && (
                <div className={`mt-3 flex flex-wrap gap-x-6 gap-y-1 border-t pt-3 text-xs ${cls(d, 'border-slate-100 text-slate-500', 'border-white/5 text-slate-400')}`}>
                  {m.nextAppointment && (
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      Next: {m.nextAppointment.title} · {fmt(m.nextAppointment.scheduledAt)}
                    </span>
                  )}
                  {m.lastManagedActionAt && (
                    <span className="inline-flex items-center gap-1.5">
                      <Activity className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      Last action {fmt(m.lastManagedActionAt)}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* =====================================================================
 * Requests tab
 * =================================================================== */

function RequestsTab({ d, requests, managed, onRespond, onBulkRespond, onWithdraw }) {
  const pending = (requests || []).filter((r) => r.status === 'PENDING')
  const sentByMe = (managed || []).filter((m) => m.myRole === 'manager' && m.status === 'PENDING')
  const history = (managed || [])
    .filter((m) => ['CANCELLED', 'EXPIRED', 'DECLINED', 'REVOKED'].includes(m.status))
    .slice(0, 8)

  const [selected, setSelected] = useState(() => new Set())
  const toggle = (id) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  const selectedIds = () => pending.map((r) => r.id).filter((id) => selected.has(id))

  const BulkBar = ({ count, allow }) =>
    count > 0 && (
      <div className="flex flex-wrap items-center gap-2">
        <span aria-live="polite" className={`text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>
          {count} selected
        </span>
        <button
          type="button"
          onClick={() => onBulkRespond(selectedIds(), allow)}
          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
            allow
              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
              : cls(d, 'bg-red-500/10 text-red-600 ring-1 ring-red-200 hover:bg-red-500/20', 'bg-red-500/15 text-red-400 ring-1 ring-red-400/30 hover:bg-red-500/25')
          }`}
        >
          {allow ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <X className="h-3.5 w-3.5" aria-hidden="true" />}
          {allow ? 'Allow all' : 'Decline all'}
        </button>
      </div>
    )

  return (
    <div className="space-y-6">
      {/* Owner decisions */}
      <section aria-label="Requests needing your decision">
        <h2 className={`mb-3 flex items-center gap-2 text-sm font-bold ${cls(d, 'text-slate-800', 'text-slate-200')}`}>
          <ShieldAlert className="h-4 w-4 text-primary" aria-hidden="true" />
          Need your decision
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${cls(d, 'bg-primary/10 text-primary', 'bg-primary/25 text-white')}`}>{pending.length}</span>
        </h2>
        {pending.length === 0 ? (
          <div className={`flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed py-12 text-center ${cls(d, 'border-slate-300', 'border-white/15')}`}>
            <Check className={`h-9 w-9 ${cls(d, 'text-slate-300', 'text-slate-600')}`} aria-hidden="true" />
            <p className={`text-sm ${cls(d, 'text-slate-500', 'text-slate-400')}`}>When someone asks to manage your profile, you decide here.</p>
          </div>
        ) : (
          <>
            <div className="mb-3">
              <BulkBar count={selectedIds().length} allow />
            </div>
            <div className="space-y-3">
              {pending.map((r) => (
                <div key={r.id} className={`rounded-2xl border p-4 shadow-sm ${cls(d, 'border-slate-200 bg-white', 'border-white/10 bg-night-800')}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <button
                        type="button"
                        onClick={() => toggle(r.id)}
                        aria-pressed={selected.has(r.id)}
                        className={`mt-1 hidden h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] font-bold sm:flex ${selected.has(r.id) ? 'border-primary bg-primary text-white' : cls(d, 'border-slate-300', 'border-white/20')}`}
                        aria-label={selected.has(r.id) ? 'Deselect from bulk actions' : 'Select for bulk actions'}
                      >
                        {selected.has(r.id) ? '✓' : ''}
                      </button>
                      <Avatar name={r.managerName} src={r.managerImage} size="lg" className="ring-2 ring-primary/20" />
                      <div className="min-w-0">
                        <p className={`font-semibold ${cls(d, 'text-slate-900', 'text-white')}`}>
                          {r.managerName} wants to manage your profile
                        </p>
                        <p className={`mt-0.5 text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>@{r.managerUsername} · {fmt(r.requestedAt)}</p>
                        <div className="mt-2">
                          <PermBadges d={d} permissions={r.permissions || []} />
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onRespond(r.id, true)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" /> Allow
                      </button>
                      <button
                        type="button"
                        onClick={() => onRespond(r.id, false)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ring-1 ${cls(d, 'bg-slate-100 text-slate-700 ring-slate-200 hover:bg-slate-200', 'bg-white/5 text-slate-300 ring-white/15 hover:bg-white/10')}`}
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" /> Decline
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Manager sent */}
      <section aria-label="Requests you sent">
        <h2 className={`mb-3 flex items-center gap-2 text-sm font-bold ${cls(d, 'text-slate-800', 'text-slate-200')}`}>
          <Send className="h-4 w-4 text-primary" aria-hidden="true" />
          Sent by you
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${cls(d, 'bg-primary/10 text-primary', 'bg-primary/25 text-white')}`}>{sentByMe.length}</span>
        </h2>
        {sentByMe.length === 0 ? (
          <p className={`text-sm ${cls(d, 'text-slate-500', 'text-slate-400')}`}>No outgoing requests awaiting a response.</p>
        ) : (
          <div className="space-y-3">
            {sentByMe.map((m) => (
              <div key={m.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${cls(d, 'border-slate-200 bg-white', 'border-white/10 bg-night-800')}`}>
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={m.ownerName} src={m.ownerImage} size="md" />
                  <div className="min-w-0">
                    <p className={`font-semibold ${cls(d, 'text-slate-900', 'text-white')}`}>{m.ownerName}</p>
                    <p className={`mt-0.5 text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>@{m.ownerUsername} · sent {fmt(m.requestedAt)}</p>
                    <div className="mt-2">
                      <PermBadges d={d} permissions={m.permissions || []} />
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onWithdraw(m.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ring-1 ${cls(d, 'bg-slate-100 text-slate-700 ring-slate-200 hover:bg-slate-200', 'bg-white/5 text-slate-300 ring-white/15 hover:bg-white/10')}`}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Withdraw
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* History */}
      {history.length > 0 && (
        <section aria-label="Request history">
          <h2 className={`mb-3 flex items-center gap-2 text-sm font-bold ${cls(d, 'text-slate-800', 'text-slate-200')}`}>
            <History className="h-4 w-4 text-primary" aria-hidden="true" />
            History
          </h2>
          <div className="space-y-2">
            {history.map((m) => (
              <div key={m.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 ${cls(d, 'border-slate-200 bg-white', 'border-white/10 bg-night-800')}`}>
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={m.ownerName} src={m.ownerImage} size="sm" />
                  <span className={`truncate text-sm ${cls(d, 'text-slate-700', 'text-slate-300')}`}>{m.ownerName}</span>
                  <StatusBadge d={d} status={m.status} />
                </div>
                <span className={`text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>
                  {m.revokedAt ? fmt(m.revokedAt) : fmt(m.requestedAt)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

/* =====================================================================
 * Activity tab
 * =================================================================== */

function ActivityTab({ d, managed, activity }) {
  const [linkId, setLinkId] = useState('ALL')
  const [action, setAction] = useState('ALL')
  const [viewing, setViewing] = useState([])
  const [viewingLoading, setViewingLoading] = useState(false)
  const [viewError, setViewError] = useState(null)

  const linkOptions = useMemo(() => {
    const seen = new Map()
    managed.forEach((m) => {
      if (!seen.has(m.ownerId)) {
        seen.set(m.ownerId, { id: m.ownerId, name: `${m.ownerName} (@${m.ownerUsername})` })
      }
    })
    return Array.from(seen.values())
  }, [managed])

  const actionOptions = useMemo(() => {
    const set = new Set((activity || []).map((a) => a.action))
    return Array.from(set).sort()
  }, [activity])

  const filtered = useMemo(() => {
    let list = activity || []
    if (linkId !== 'ALL') list = list.filter((a) => a.targetProfileId === Number(linkId))
    if (action !== 'ALL') list = list.filter((a) => a.action === action)
    return list
  }, [activity, linkId, action])

  const loadLink = async () => {
    if (!linkId || linkId === 'ALL') {
      setViewing([])
      return
    }
    setViewingLoading(true)
    setViewError(null)
    try {
      const link = managed.find((m) => m.ownerId === Number(linkId))
      if (!link) {
        setViewing([])
        return
      }
      const res = await roadManagerApi.linkActivity(link.id)
      setViewing(res.data || [])
    } catch (err) {
      setViewError(err.message || 'Could not load activity for this profile.')
      setViewing([])
    } finally {
      setViewingLoading(false)
    }
  }

  const selectCls = d
    ? 'border-white/10 bg-night-800 text-white'
    : 'border-slate-300 bg-white text-slate-800'

  return (
    <div className="space-y-3">
      <div className={`rounded-2xl border p-3 shadow-sm ${cls(d, 'border-slate-200 bg-white', 'border-white/10 bg-night-800')}`}>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="rm-link-filter">Filter by profile</label>
          <select id="rm-link-filter" value={linkId} onChange={(e) => setLinkId(e.target.value)} className={`rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 ${selectCls}`}>
            <option value="ALL">All profiles</option>
            {linkOptions.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
          <label className="sr-only" htmlFor="rm-action-filter">Filter by action</label>
          <select id="rm-action-filter" value={action} onChange={(e) => setAction(e.target.value)} className={`rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 ${selectCls}`}>
            <option value="ALL">All actions</option>
            {actionOptions.map((a) => (
              <option key={a} value={a}>{a.replaceAll('_', ' ')}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={loadLink}
            disabled={viewingLoading}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold ring-1 transition disabled:opacity-50 ${cls(d, 'bg-primary/10 text-primary ring-primary/20 hover:bg-primary/20', 'bg-primary/25 text-white ring-primary/40 hover:bg-primary/35')}`}
          >
            <History className="h-4 w-4" aria-hidden="true" /> {viewingLoading ? 'Loading…' : 'Per-profile trail'}
          </button>
        </div>
        {viewError && (
          <p role="alert" className={`mt-2 text-xs ${cls(d, 'text-red-600', 'text-red-400')}`}>{viewError}</p>
        )}
      </div>

      {viewing.length > 0 && <ActivityList d={d} activity={viewing} />}

      {filtered.length === 0 && viewing.length === 0 ? (
        <div className={`flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed py-14 text-center ${cls(d, 'border-slate-300', 'border-white/15')}`}>
          <History className={`h-9 w-9 ${cls(d, 'text-slate-300', 'text-slate-600')}`} aria-hidden="true" />
          <p className={`text-sm ${cls(d, 'text-slate-500', 'text-slate-400')}`}>No activity for these filters.</p>
        </div>
      ) : (
        viewing.length === 0 && <ActivityList d={d} activity={filtered} />
      )}
    </div>
  )
}

function ActivityList({ d, activity }) {
  if (!activity.length) return null
  return (
    <div className="space-y-2.5">
      {activity.map((a) => (
        <div key={a.id} className={`flex items-start gap-3 rounded-2xl border px-4 py-3 ${cls(d, 'border-slate-200 bg-white', 'border-white/10 bg-night-800')}`}>
          <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-1 ${cls(d, 'bg-primary/10 text-primary ring-primary/20', 'bg-primary/25 text-white ring-primary/40')}`}>
            <Activity className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className={`flex flex-wrap items-center gap-2 text-sm font-medium ${cls(d, 'text-slate-800', 'text-slate-200')}`}>
              <span>{a.action?.replaceAll('_', ' ')}</span>
              {a.permissionUsed && (
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide ${cls(d, 'bg-primary/10 text-primary', 'bg-primary/25 text-white')}`}>
                  {permLabel(a.permissionUsed)}
                </span>
              )}
            </p>
            <p className={`mt-0.5 truncate text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>
              by {a.actorName || `user #${a.actorId}`}
              {a.previousValue && a.previousValue !== 'none' && a.previousValue !== 'previous'
                ? ` · ${a.previousValue} → ${a.newValue}`
                : ''}
              {' · '}
              {fmt(a.timestamp)}
            </p>
          </div>
        </div>
      ))}
    </div>
  )
}

/* =====================================================================
 * Add New Person — creates the account if needed, or links an existing one
 * =================================================================== */

const GENDERS = ['MALE', 'FEMALE', 'OTHER']
const MARITAL_STATUSES = ['SINGLE', 'MARRIED', 'DIVORCED', 'WIDOWED']

const EMPTY_PERSON = {
  email: '',
  displayName: '',
  username: '',
  dob: '',
  gender: '',
  maritalStatus: '',
  city: '',
  phoneNumber: '',
  profession: '',
  nationality: '',
  bio: '',
}

function AddPersonModal({ d, open, onClose, onSubmit }) {
  const [form, setForm] = useState(EMPTY_PERSON)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)

  useEffect(() => {
    if (open) {
      setForm({ ...EMPTY_PERSON })
      setErr(null)
    }
  }, [open])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  // An 18th birthday relative to today, so a future or under-age date fails.
  const latestAdultDob = () => {
    const d = new Date()
    d.setFullYear(d.getFullYear() - 18)
    return d
  }

  const submit = async (e) => {
    e.preventDefault()
    setErr(null)
    if (!form.email.trim()) {
      setErr('Email is required.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setErr('Enter a valid email address.')
      return
    }
    if (!form.displayName.trim()) {
      setErr('Full name is required.')
      return
    }
    if (!form.dob) {
      setErr('Date of birth is required — the person must be 18 or older.')
      return
    }
    const dob = new Date(form.dob)
    if (Number.isNaN(dob.getTime()) || dob > latestAdultDob()) {
      setErr('The person must be at least 18 years old.')
      return
    }
    // Strip empty strings so the backend treats them as "not provided".
    const payload = Object.fromEntries(
      Object.entries(form).filter(([, v]) => v !== '' && v != null)
    )
    setBusy(true)
    const ok = await onSubmit(payload)
    setBusy(false)
    if (!ok) setErr('Could not add this person. Check the details and try again.')
  }

  const inputCls = d
    ? 'border-white/10 bg-night-800 text-white'
    : 'border-slate-300 bg-white text-slate-800'
  const labelCls = `mb-1 block text-sm font-medium ${cls(d, 'text-slate-700', 'text-slate-300')}`
  const field = 'w-full min-h-12 rounded-xl border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 ' + inputCls

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add a new person"
      description="If they already have a ROAD.rw account it is linked to your management. Otherwise an account is created and login details are emailed to them."
      size="lg"
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls} htmlFor="ap-email">Email *</label>
            <input id="ap-email" type="email" required value={form.email} onChange={set('email')} className={field} />
          </div>
          <div>
            <label className={labelCls} htmlFor="ap-name">Full name *</label>
            <input id="ap-name" type="text" value={form.displayName} onChange={set('displayName')} className={field} />
          </div>
          <div>
            <label className={labelCls} htmlFor="ap-dob">Date of birth *</label>
            <input id="ap-dob" type="date" required value={form.dob} onChange={set('dob')} className={field} />
          </div>
          <div>
            <label className={labelCls} htmlFor="ap-username">Username</label>
            <input id="ap-username" type="text" value={form.username} onChange={set('username')}
              placeholder="Leave blank to generate" className={field} />
          </div>
          <div>
            <label className={labelCls} htmlFor="ap-gender">Gender</label>
            <select id="ap-gender" value={form.gender} onChange={set('gender')} className={field}>
              <option value="">Not specified</option>
              {GENDERS.map((g) => <option key={g} value={g}>{g.charAt(0) + g.slice(1).toLowerCase()}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="ap-marital">Marital status</label>
            <select id="ap-marital" value={form.maritalStatus} onChange={set('maritalStatus')} className={field}>
              <option value="">Not specified</option>
              {MARITAL_STATUSES.map((m) => <option key={m} value={m}>{m.charAt(0) + m.slice(1).toLowerCase()}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="ap-city">City</label>
            <input id="ap-city" type="text" value={form.city} onChange={set('city')} className={field} />
          </div>
          <div>
            <label className={labelCls} htmlFor="ap-phone">Phone</label>
            <input id="ap-phone" type="tel" value={form.phoneNumber} onChange={set('phoneNumber')} className={field} />
          </div>
          <div>
            <label className={labelCls} htmlFor="ap-profession">Profession</label>
            <input id="ap-profession" type="text" value={form.profession} onChange={set('profession')} className={field} />
          </div>
          <div>
            <label className={labelCls} htmlFor="ap-nationality">Nationality</label>
            <input id="ap-nationality" type="text" value={form.nationality} onChange={set('nationality')} className={field} />
          </div>
        </div>

        <div>
          <label className={labelCls} htmlFor="ap-bio">About them</label>
          <textarea id="ap-bio" rows={3} maxLength={500} value={form.bio} onChange={set('bio')} className={field} />
        </div>

        <div className={`rounded-xl border p-3 text-xs ${cls(
          d,
          'border-amber-300/60 bg-amber-50 text-amber-800',
          'border-amber-400/30 bg-amber-500/10 text-amber-200'
        )}`}>
          <p className="flex items-center gap-1.5 font-semibold">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> They stay in control
          </p>
          <p className="mt-1">
            They are notified, can revoke this access at any time, and manage their own password.
            New accounts start unverified and follow the normal email verification.
          </p>
        </div>

        {err && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{err}</p>}

        <div className="flex gap-2">
          <button type="button" onClick={onClose}
            className={`flex-1 rounded-xl border px-4 py-2.5 text-sm font-semibold ${cls(
              d, 'border-slate-300 text-slate-700 hover:bg-slate-50', 'border-white/10 text-slate-200 hover:bg-white/5')}`}>
            Cancel
          </button>
          <button type="submit" disabled={busy}
            className="flex-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
            {busy ? 'Adding…' : 'Add person'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

/* =====================================================================
 * Revoke with a reason
 * =================================================================== */

const REVOKE_REASONS = [
  'No longer needed',
  'Privacy concerns',
  'Too many permissions',
  'Service ended',
  'Other',
]

function RevokeReasonModal({ d, target, onClose, onConfirm }) {
  const [reason, setReason] = useState('')
  const [detail, setDetail] = useState('')

  useEffect(() => {
    if (target) {
      setReason('')
      setDetail('')
    }
  }, [target])

  const inputCls = d
    ? 'border-white/10 bg-night-800 text-white'
    : 'border-slate-300 bg-white text-slate-800'

  return (
    <Modal
      open={!!target}
      onClose={onClose}
      title="Revoke Road Manager access"
      description="The manager is notified with your reason and can chat back if needed."
      size="sm"
    >
      <div className="space-y-4">
        <div>
          <label className={`mb-1 block text-sm font-medium ${cls(d, 'text-slate-700', 'text-slate-300')}`}>
            Reason
          </label>
          <div className="grid gap-2 sm:grid-cols-2">
            {REVOKE_REASONS.map((r) => (
              <label
                key={r}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                  reason === r
                    ? 'border-red-500/60 bg-red-500/10'
                    : cls(d, 'border-slate-200', 'border-white/10')
                }`}
              >
                <input
                  type="radio"
                  name="revoke-reason"
                  value={r}
                  checked={reason === r}
                  onChange={() => setReason(r)}
                  className="h-4 w-4 text-red-600"
                />
                <span className={cls(d, 'text-slate-700', 'text-slate-300')}>{r}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className={`mb-1 block text-sm font-medium ${cls(d, 'text-slate-700', 'text-slate-300')}`}
            htmlFor="rm-revoke-detail">
            Add detail (optional)
          </label>
          <textarea
            id="rm-revoke-detail"
            rows={3}
            maxLength={200}
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            placeholder="Explain what changed so the manager understands…"
            className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 ${inputCls}`}
          />
        </div>

        <p className={`text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>
          This cannot be undone. All existing permissions are removed immediately and the
          action is written to the activity log.
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className={`flex-1 rounded-xl border px-4 py-2.5 text-sm font-semibold ${cls(
              d,
              'border-slate-300 text-slate-700 hover:bg-slate-50',
              'border-white/10 text-slate-200 hover:bg-white/5'
            )}`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(reason === 'Other' ? detail || reason : `${reason}${detail ? ` — ${detail}` : ''}`)}
            className="flex-1 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            Revoke access
          </button>
        </div>
      </div>
    </Modal>
  )
}

/* =====================================================================
 * Request modal (search owners + permission preview)
 * =================================================================== */

function RequestModal({ d, open, onClose, onSend }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [owner, setOwner] = useState(null)
  const [permissions, setPermissions] = useState(['VIEW'])
  const [sending, setSending] = useState(false)
  const [searchError, setSearchError] = useState(null)

  useEffect(() => {
    if (open) return
    setQuery('')
    setResults([])
    setOwner(null)
    setPermissions(['VIEW'])
    setSearchError(null)
    setSending(false)
  }, [open])

  const search = async () => {
    if (!query.trim() || searching) return
    setSearching(true)
    setSearchError(null)
    try {
      const res = await roadManagerApi.searchOwners(query.trim())
      setResults(res.data || [])
    } catch (err) {
      setSearchError(err.message || 'Search failed.')
    } finally {
      setSearching(false)
    }
  }

  const togglePermission = (value) => {
    if (value === 'FULL_MANAGEMENT') {
      setPermissions(['FULL_MANAGEMENT'])
      return
    }
    setPermissions((prev) => {
      const next = prev.filter((p) => p !== 'FULL_MANAGEMENT')
      return next.includes(value) ? next.filter((p) => p !== value) : [...next, value]
    })
  }

  const send = async () => {
    setSending(true)
    const ok = await onSend(owner.id, permissions.length ? permissions : ['VIEW'])
    setSending(false)
    if (ok) onClose()
  }

  const inputCls = d
    ? 'border-white/10 bg-night-800 text-white'
    : 'border-slate-300 bg-white text-slate-800'

  return (
    <Modal open={open} onClose={onClose} title="Request to manage a profile" description="You choose which capabilities to ask for. The owner must approve before you can act." size="lg">
      <div className="space-y-4">
        <div>
          <label className={`mb-1 block text-sm font-medium ${cls(d, 'text-slate-700', 'text-slate-300')}`} htmlFor="rm-find-owner">
            Find the profile owner
          </label>
          <div className="flex gap-2">
            <input
              id="rm-find-owner"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && search()}
              placeholder="Email, username or display name…"
              className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 ${inputCls}`}
            />
            <button
              type="button"
              onClick={search}
              disabled={searching}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              <Search className="h-4 w-4" aria-hidden="true" /> {searching ? '…' : 'Search'}
            </button>
          </div>
          {searchError && (
            <p role="alert" className={`mt-2 text-xs ${cls(d, 'text-red-600', 'text-red-400')}`}>{searchError}</p>
          )}
          {results.length > 0 && (
            <ul className="mt-2 space-y-1.5">
              {results.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setOwner(u)
                      setResults([])
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${cls(d, 'border-slate-200 hover:border-primary/50 hover:bg-primary/5', 'border-white/10 hover:border-primary/50 hover:bg-white/5')}`}
                  >
                    <Avatar name={u.displayName} src={u.profileImage} size="md" />
                    <span className="min-w-0">
                      <span className={`block truncate text-sm font-semibold ${cls(d, 'text-slate-800', 'text-white')}`}>{u.displayName}</span>
                      <span className={`block truncate text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>
                        @{u.username}
                        {u.city || u.country ? ` · ${[u.city, u.country].filter(Boolean).join(', ')}` : ''}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {results.length === 0 && query && !searching && (
            <p className={`mt-2 text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>
              No adult users found. Only 18+ profiles can be managed.
            </p>
          )}
        </div>

        {owner && (
          <>
            <div className={`flex items-center gap-3 rounded-xl border p-3 ${cls(d, 'border-primary/30 bg-primary/5', 'border-primary/40 bg-primary/15')}`}>
              <Avatar name={owner.displayName} src={owner.profileImage} size="lg" />
              <div>
                <p className={`text-sm font-semibold ${cls(d, 'text-slate-800', 'text-white')}`}>{owner.displayName}</p>
                <p className={`text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>@{owner.username}</p>
              </div>
            </div>

            <div>
              <label className={`mb-1 block text-sm font-medium ${cls(d, 'text-slate-700', 'text-slate-300')}`}>
                Permissions to request
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                {PERMISSION_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 transition ${
                      permissions.includes(opt.value)
                        ? 'border-primary/60 bg-primary/10'
                        : cls(d, 'border-slate-200', 'border-white/10')
                    }`}
                  >
                    <span className={`text-sm ${cls(d, 'text-slate-700', 'text-slate-300')}`}>{opt.label}</span>
                    <input
                      type="checkbox"
                      checked={permissions.includes(opt.value)}
                      onChange={() => togglePermission(opt.value)}
                      className="h-4 w-4 rounded text-primary"
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Permission preview */}
            <PermissionPreview d={d} permissions={permissions} />

            <button
              type="button"
              onClick={send}
              disabled={sending}
              className="w-full rounded-xl bg-accent-gradient px-4 py-2.5 text-sm font-semibold text-white shadow-md disabled:opacity-60"
            >
              {sending ? 'Sending…' : `Send request to ${owner.displayName}`}
            </button>
          </>
        )}
      </div>
    </Modal>
  )
}

/* =====================================================================
 * Owner permission editor with preview
 * =================================================================== */

function AccessModal({ d, link, onClose, onSave }) {
  const [chosen, setChosen] = useState(link ? [...(link.permissions || [])] : [])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (link) setChosen([...(link.permissions || [])])
  }, [link])

  if (!link) return null

  const toggle = (value) => {
    if (value === 'FULL_MANAGEMENT') {
      setChosen(['FULL_MANAGEMENT'])
      return
    }
    setChosen((prev) => {
      const next = prev.filter((p) => p !== 'FULL_MANAGEMENT')
      return next.includes(value) ? next.filter((p) => p !== value) : [...next, value]
    })
  }

  const save = async () => {
    setSaving(true)
    await onSave(link.id, chosen.length ? chosen : ['VIEW'])
    setSaving(false)
  }

  const panel = d
    ? 'border-slate-200 bg-slate-50'
    : 'border-white/10 bg-white/5'

  return (
    <Modal open title={`Access for ${link.managerName}`} description="You hold the keys — change exactly what this manager may do. Every change is logged and the manager is notified." size="lg" onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Avatar name={link.managerName} src={link.managerImage} size="lg" />
          <div>
            <p className={`text-sm font-semibold ${cls(d, 'text-slate-900', 'text-white')}`}>{link.managerName}</p>
            <p className={`text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>@{link.managerUsername}</p>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {PERMISSION_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 transition ${
                chosen.includes(opt.value)
                  ? 'border-primary/60 bg-primary/10'
                  : cls(d, 'border-slate-200', 'border-white/10')
              }`}
            >
              <span className={`text-sm ${cls(d, 'text-slate-700', 'text-slate-300')}`}>{opt.label}</span>
              <input
                type="checkbox"
                checked={chosen.includes(opt.value)}
                onChange={() => toggle(opt.value)}
                className="h-4 w-4 rounded text-primary"
              />
            </label>
          ))}
        </div>

        <PermissionPreview d={d} permissions={chosen} note="After saving, any capability you remove is revoked immediately." />

        <div className={`rounded-xl border p-3 text-xs ${panel} ${cls(d, 'text-slate-600', 'text-slate-400')}`}>
          <p className="flex items-center gap-1.5 font-semibold">
            <ArrowUpDown className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> What changes
          </p>
          <ul className="mt-1.5 list-inside list-disc space-y-1">
            {chosen.length === 0 && <li>Only profile viewing (VIEW) will remain available.</li>}
            {chosen.includes('FULL_MANAGEMENT') && <li>Full management grants every capability below automatically.</li>}
            {!chosen.includes('FULL_MANAGEMENT') && (
              <>
                <li>{chosen.includes('VIEW') ? 'Can view the profile.' : 'Viewing (VIEW) will be removed too.'}</li>
                <li>{chosen.includes('MANAGE_PROFILE') ? 'Can edit profile fields.' : 'Cannot edit profile fields.'}</li>
                <li>{chosen.includes('STATUS') ? 'Can update operational status.' : 'Cannot update status.'}</li>
                <li>{chosen.includes('SCHEDULE_APPOINTMENTS') ? 'Can schedule, reschedule and cancel appointments.' : 'Cannot manage appointments.'}</li>
                <li>{chosen.includes('COMMUNICATE') ? 'Can send announcements to you.' : 'Cannot communicate on your behalf.'}</li>
                <li>{chosen.includes('VIEW_ACTIVITY') ? 'Can see the audit trail for this profile.' : 'Cannot see the audit trail.'}</li>
              </>
            )}
          </ul>
        </div>

        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="w-full rounded-xl bg-accent-gradient px-4 py-2.5 text-sm font-semibold text-white shadow-md disabled:opacity-60"
        >
          {saving ? <Loader2 className="mr-1 inline h-4 w-4 rd-spin" /> : <KeyRound className="mr-1 inline h-4 w-4" />} Save permissions
        </button>
      </div>
    </Modal>
  )
}

/* =====================================================================
 * Shared preview + bulk status modal
 * =================================================================== */

function PermissionPreview({ d, permissions, note }) {
  const order = ['VIEW', 'MANAGE_PROFILE', 'STATUS', 'SCHEDULE_APPOINTMENTS', 'COMMUNICATE', 'VIEW_ACTIVITY', 'FULL_MANAGEMENT']
  const shown = order.filter((p) => permissions.includes(p))
  return (
    <div className={`rounded-xl border p-3 ${cls(d, 'border-primary/20 bg-primary/5', 'border-primary/40 bg-primary/15')}`}>
      <p className={`flex items-center gap-1.5 text-xs font-semibold ${cls(d, 'text-primary', 'text-primary-light')}`}>
        <Crown className="h-3.5 w-3.5" aria-hidden="true" /> Permission preview
      </p>
      {shown.length === 0 ? (
        <p className={`mt-1 text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>Only profile viewing (VIEW) will apply.</p>
      ) : (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {shown.map((p) => (
            <span
              key={p}
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${p === 'FULL_MANAGEMENT' ? cls(d, 'bg-amber-500/15 text-amber-600 ring-amber-300', 'bg-amber-500/20 text-amber-300 ring-amber-400/40') : cls(d, 'bg-primary/10 text-primary ring-primary/20', 'bg-primary/25 text-white ring-primary/40')}`}
            >
              {permLabel(p)}
            </span>
          ))}
        </div>
      )}
      {note && <p className={`mt-1.5 text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>{note}</p>}
    </div>
  )
}

function BulkStatusModal({ d, open, count, onClose, onApply }) {
  const [status, setStatus] = useState('AVAILABLE')
  useEffect(() => {
    if (open) setStatus('AVAILABLE')
  }, [open])

  const panel = d ? 'border-slate-200 bg-slate-50' : 'border-white/10 bg-white/5'

  return (
    <Modal open={open} onClose={onClose} title={`Set status for ${count} profile(s)`} description="Status updates are applied per profile: any profile you lack STATUS permission for is skipped and reported." size="sm">
      <div className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-1">
          {OPERATIONAL_STATUS_OPTIONS.map((opt) => (
            <label
              key={opt}
              className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 transition ${status === opt ? 'border-primary/60 bg-primary/10' : cls(d, 'border-slate-200', 'border-white/10')}`}
            >
              <span className={`text-sm ${cls(d, 'text-slate-700', 'text-slate-300')}`}>{opt.replaceAll('_', ' ').toLowerCase()}</span>
              <input
                type="radio"
                name="bulk-opstatus"
                checked={status === opt}
                onChange={() => setStatus(opt)}
                className="h-4 w-4 accent-primary"
              />
            </label>
          ))}
        </div>
        <div className={`rounded-xl border p-3 text-xs ${panel} ${cls(d, 'text-slate-600', 'text-slate-400')}`}>
          <p className="flex items-center gap-1.5 font-semibold">
            <Timer className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> Recently: 0
          </p>
          <p className="mt-1">Profiles without STATUS clearance are skipped with an explanatory result — the rest are updated.</p>
        </div>
        <button
          type="button"
          onClick={() => onApply(status)}
          disabled={!status}
          className="w-full rounded-xl bg-accent-gradient px-4 py-2.5 text-sm font-semibold text-white shadow-md disabled:opacity-60"
        >
          Apply to {count} profile(s)
        </button>
      </div>
    </Modal>
  )
}

/* =====================================================================
 * Manage console (existing per-profile actions)
 * =================================================================== */

function ManageConsole({ d, link, onRefresh, onAnnounce }) {
  const isOwner = link.myRole === 'owner'
  const perms = link.permissions || []
  const can = (p) => !isOwner && (perms.includes('FULL_MANAGEMENT') || perms.includes(p))

  const [profile, setProfile] = useState(null)
  const [appts, setAppts] = useState([])
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [errors, setErrors] = useState({})
  const [active, setActive] = useState('profile')
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(null)

  const [edit, setEdit] = useState({ bio: '', profession: '', city: '', address: '', phoneNumber: '', nationality: '', maritalStatus: '' })
  const [status, setStatus] = useState('AVAILABLE')
  const [newAppt, setNewAppt] = useState({ title: '', scheduledAt: '', durationMinutes: 30 })
  const [rescheduling, setRescheduling] = useState(null)
  const [rescheduleDraft, setRescheduleDraft] = useState({ scheduledAt: '', durationMinutes: 30 })

  const loadConsole = async () => {
    try {
      const [p, ap] = await Promise.all([
        roadManagerApi.viewProfile(link.ownerId),
        roadManagerApi.appointments(link.id),
      ])
      setProfile(p.data)
      setAppts(ap.data || [])
      setEdit((prev) => ({
        ...prev,
        bio: p.data?.bio || '',
        profession: p.data?.profession || '',
        city: p.data?.city || '',
        address: p.data?.address || '',
        phoneNumber: p.data?.phoneNumber || '',
        nationality: p.data?.nationality || '',
        maritalStatus: p.data?.maritalStatus || '',
      }))
      setStatus(link.operationalStatus || 'AVAILABLE')
    } catch (err) {
      setErrors({ global: err.message || 'Could not load.' })
    }
  }

  useEffect(() => {
    loadConsole()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const saveProfile = async () => {
    setBusy(true)
    setErrors({})
    try {
      const res = await roadManagerApi.updateProfile(link.ownerId, edit)
      setProfile(res.data)
      onRefresh()
    } catch (err) {
      setErrors({ global: err.message })
    } finally {
      setBusy(false)
    }
  }

  const saveStatus = async () => {
    setBusy(true)
    setErrors({})
    try {
      await roadManagerApi.setStatus(link.ownerId, status)
      onRefresh()
    } catch (err) {
      setErrors({ global: err.message })
    } finally {
      setBusy(false)
    }
  }

  const sendAnnouncement = async () => {
    if (!msg.trim()) return
    setBusy(true)
    setErrors({})
    try {
      await onAnnounce(link, msg.trim())
      setMsg('')
    } catch (err) {
      setErrors({ global: err.message })
    } finally {
      setBusy(false)
    }
  }

  const createAppt = async () => {
    if (!newAppt.title.trim() || !newAppt.scheduledAt) {
      setErrors({ global: 'Title and start time are required.' })
      return
    }
    const duration = Number(newAppt.durationMinutes)
    if (!Number.isFinite(duration) || duration < 5 || duration > 1440) {
      setErrors({ global: 'Duration must be between 5 and 1440 minutes.' })
      return
    }
    const scheduledAt = toIsoInstant(newAppt.scheduledAt)
    if (!scheduledAt) {
      setErrors({ global: 'Enter a valid start time.' })
      return
    }
    setBusy(true)
    setErrors({})
    try {
      await roadManagerApi.createAppointment(link.ownerId, {
        title: newAppt.title.trim(),
        scheduledAt,
        durationMinutes: duration,
      })
      setNewAppt({ title: '', scheduledAt: '', durationMinutes: 30 })
      await loadConsole()
      onRefresh()
    } catch (err) {
      setErrors({ global: err.message })
    } finally {
      setBusy(false)
    }
  }

  const confirmAppt = async (id) => {
    try {
      await roadManagerApi.confirmAppointment(id)
      await loadConsole()
    } catch (err) {
      setErrors({ global: err.message })
    }
  }

  const startCancel = (appt) => {
    setCancelling(appt)
    setCancelReason('')
    setErrors({})
  }

  const confirmCancel = async () => {
    if (!cancelling) return
    try {
      await roadManagerApi.cancelAppointment(cancelling.id, cancelReason.trim())
      setCancelling(null)
      await loadConsole()
    } catch (err) {
      setErrors({ global: err.message })
    }
  }

  const startReschedule = (appt) => {
    if (rescheduling === appt.id) {
      setRescheduling(null)
      return
    }
    setRescheduling(appt.id)
    setRescheduleDraft({
      scheduledAt: toLocalInput(appt.scheduledAt),
      durationMinutes: appt.durationMinutes || 30,
    })
  }

  const saveReschedule = async (id) => {
    if (!rescheduleDraft.scheduledAt) {
      setErrors({ global: 'Pick a new start time before saving.' })
      return
    }
    const duration = Number(rescheduleDraft.durationMinutes)
    if (!Number.isFinite(duration) || duration < 5 || duration > 1440) {
      setErrors({ global: 'Duration must be between 5 and 1440 minutes.' })
      return
    }
    const scheduledAt = toIsoInstant(rescheduleDraft.scheduledAt)
    if (!scheduledAt) {
      setErrors({ global: 'Enter a valid start time.' })
      return
    }
    setErrors({})
    try {
      await roadManagerApi.rescheduleAppointment(
        id,
        scheduledAt,
        duration
      )
      setRescheduling(null)
      await loadConsole()
    } catch (err) {
      setErrors({ global: err.message })
    }
  }

  const canManageAppts = isOwner || can('SCHEDULE_APPOINTMENTS')
  const tabBtnC = (key, label, enabled) => (
    <button
      type="button"
      disabled={!enabled}
      onClick={() => setActive(key)}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-40 ${
        active === key
          ? 'bg-primary text-white shadow-sm'
          : cls(d, 'text-slate-600 hover:bg-primary/10 hover:text-primary', 'text-slate-300 hover:bg-white/10 hover:text-white')
      }`}
    >
      {label}
    </button>
  )

  const inputCls = `w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 ${cls(
    d,
    'border-slate-300 bg-white text-slate-800',
    'border-white/10 bg-night-800 text-white'
  )}`

  if (!profile) {
    if (errors.global) {
      return (
        <div role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-600 ring-1 ring-red-500/20 dark:text-red-400">
          {errors.global}
        </div>
      )
    }
    return (
      <div className="flex items-center justify-center py-12">
        <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {errors.global && (
        <div role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-600 ring-1 ring-red-500/20 dark:text-red-400">
          {errors.global}
        </div>
      )}

      {/* Persistent statement of whose profile this is. The manager is editing
          someone else's account, so the screen must never leave it ambiguous
          whose data is on screen — the single most important safety cue on the
          page. Sits above the profile header, not inside it. */}
      {!isOwner && profile.displayName && (
        <div
          role="status"
          className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 ring-1 ${cls(
            d,
            'bg-primary/5 text-primary ring-primary/20',
            'bg-primary/10 text-primary-200 ring-primary/400/25',
          )}`}
        >
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="text-sm font-semibold">
            You are managing <span className="font-bold">{profile.displayName}</span>
            <span className={`ml-1.5 font-normal ${cls(d, 'text-slate-500', 'text-slate-400')}`}>
              — changes you save here apply to their profile.
            </span>
          </p>
        </div>
      )}

      <div className="flex items-center gap-4">
        <Avatar name={profile.displayName} src={profile.profileImage} size="xl" className="ring-2 ring-primary/20" />
        <div className="min-w-0">
          <p className={`text-lg font-bold ${cls(d, 'text-slate-900', 'text-white')}`}>{profile.displayName}</p>
          <p className={`text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>
            @{profile.username}
            {profile.city || profile.country ? ` · ${[profile.city, profile.country].filter(Boolean).join(', ')}` : ''}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <StatusBadge d={d} status={link.status} />
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${cls(d, 'bg-rose-50 text-rose-700 ring-rose-200', 'bg-rose-500/15 text-rose-400 ring-rose-400/30')}`}>
              {status || link.operationalStatus || '—'} availability
            </span>
          </div>
        </div>
      </div>

      <div className={`flex flex-wrap gap-1.5 border-b pb-3 ${cls(d, 'border-slate-200', 'border-white/10')}`}>
        {tabBtnC('profile', isOwner ? 'Profile' : 'Profile & edit', true)}
        {tabBtnC('status', 'Status', !isOwner && can('STATUS'))}
        {tabBtnC('appointments', 'Appointments', canManageAppts)}
        {tabBtnC('announce', 'Communicate', !isOwner && can('COMMUNICATE'))}
      </div>

      {active === 'profile' && (
        <div className="space-y-3">
          <PermBadges d={d} permissions={perms} />
          {isOwner || !can('MANAGE_PROFILE') ? (
            <div className={`space-y-2 rounded-xl border p-4 ${cls(d, 'border-slate-200 bg-slate-50', 'border-white/10 bg-white/5')}`}>
              <FieldLine d={d} label="Profession" value={profile.profession} />
              <FieldLine d={d} label="City" value={profile.city} />
              <FieldLine d={d} label="Phone" value={profile.phoneNumber} />
              <FieldLine d={d} label="Nationality" value={profile.nationality} />
              <FieldLine d={d} label="Marital status" value={profile.maritalStatus} />
              {profile.bio && <FieldLine d={d} label="About" value={profile.bio} />}
            </div>
          ) : (
            <>
              <label className={`mb-1 block text-sm font-medium ${cls(d, 'text-slate-700', 'text-slate-300')}`}>
                Edit permitted profile fields (MANAGE_PROFILE)
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <FieldInput label="Bio" value={edit.bio} onChange={(v) => setEdit({ ...edit, bio: v })} cls={inputCls} d={d} span />
                <FieldInput label="Profession" value={edit.profession} onChange={(v) => setEdit({ ...edit, profession: v })} cls={inputCls} d={d} />
                <FieldInput label="City" value={edit.city} onChange={(v) => setEdit({ ...edit, city: v })} cls={inputCls} d={d} />
                <FieldInput label="Address" value={edit.address} onChange={(v) => setEdit({ ...edit, address: v })} cls={inputCls} d={d} />
                <FieldInput label="Phone number" value={edit.phoneNumber} onChange={(v) => setEdit({ ...edit, phoneNumber: v })} cls={inputCls} d={d} />
                <FieldInput label="Nationality" value={edit.nationality} onChange={(v) => setEdit({ ...edit, nationality: v })} cls={inputCls} d={d} />
                <FieldInput label="Marital status" value={edit.maritalStatus} onChange={(v) => setEdit({ ...edit, maritalStatus: v })} cls={inputCls} d={d} />
              </div>
              <button
                type="button"
                onClick={saveProfile}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent-gradient px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-4 w-4 rd-spin" /> : <Check className="h-4 w-4" />} Save profile changes
              </button>
            </>
          )}
        </div>
      )}

      {active === 'status' && (
        <div className="space-y-3">
          <p className={`text-sm ${cls(d, 'text-slate-600', 'text-slate-400')}`}>
            Update your availability on this profile. The owner is notified in real time and the change is audited.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {OPERATIONAL_STATUS_OPTIONS.map((opt) => (
              <label
                key={opt}
                className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 transition ${
                  status === opt ? 'border-primary/60 bg-primary/10' : cls(d, 'border-slate-200', 'border-white/10')
                }`}
              >
                <span className={`text-sm ${cls(d, 'text-slate-700', 'text-slate-300')}`}>
                  {opt.replaceAll('_', ' ').toLowerCase()}
                </span>
                <input
                  type="radio"
                  name="opstatus"
                  checked={status === opt}
                  onChange={() => setStatus(opt)}
                  className="h-4 w-4 accent-primary"
                />
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={saveStatus}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent-gradient px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 rd-spin" /> : <Flag className="h-4 w-4" />} Update status
          </button>
        </div>
      )}

      {active === 'appointments' && (
        <div className="space-y-4">
          {can('SCHEDULE_APPOINTMENTS') && (
            <div className={`rounded-xl border p-4 ${cls(d, 'border-slate-200 bg-slate-50', 'border-white/10 bg-white/5')}`}>
              <p className={`mb-3 flex items-center gap-1.5 text-sm font-semibold ${cls(d, 'text-slate-700', 'text-slate-300')}`}>
                <CalendarPlus className="h-4 w-4" /> Schedule an appointment
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <FieldInput label="Title" value={newAppt.title} onChange={(v) => setNewAppt({ ...newAppt, title: v })} cls={inputCls} d={d} span />
                <div>
                  <label className={`mb-1 block text-xs font-medium ${cls(d, 'text-slate-600', 'text-slate-400')}`}>Start</label>
                  <input type="datetime-local" value={newAppt.scheduledAt} onChange={(e) => setNewAppt({ ...newAppt, scheduledAt: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className={`mb-1 block text-xs font-medium ${cls(d, 'text-slate-600', 'text-slate-400')}`}>Duration (minutes, 5–1440)</label>
                  <input type="number" min="5" max="1440" value={newAppt.durationMinutes} onChange={(e) => setNewAppt({ ...newAppt, durationMinutes: e.target.value })} className={inputCls} />
                </div>
              </div>
              <button
                type="button"
                onClick={createAppt}
                disabled={busy}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-4 w-4 rd-spin" /> : <CalendarClock className="h-4 w-4" />} Book appointment
              </button>
            </div>
          )}

          <div className="space-y-2">
            {!appts.length && <p className={`text-sm ${cls(d, 'text-slate-500', 'text-slate-400')}`}>No appointments yet.</p>}
            {appts.map((a) => (
              <div key={a.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 ${cls(d, 'border-slate-200 bg-white', 'border-white/10 bg-night-800')}`}>
                <div className="min-w-0">
                  <p className={`flex items-center gap-2 text-sm font-semibold ${cls(d, 'text-slate-800', 'text-slate-200')}`}>
                    {a.title}
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide ${cls(d, 'bg-primary/10 text-primary', 'bg-primary/25 text-white')}`}>{a.status}</span>
                  </p>
                  <p className={`mt-0.5 text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>
                    {fmt(a.scheduledAt)}
                    {a.durationMinutes ? ` · ${a.durationMinutes} min` : ''}
                    {a.createdBy?.name ? ` · by ${a.createdBy.name}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  {a.status !== 'CANCELLED' && (
                    <>
                      {a.status === 'PLANNED' && (
                        <ConsoleBtn d={d} onClick={() => confirmAppt(a.id)} tone="green" icon={<CheckCircle2 className="h-3.5 w-3.5" />} label="Confirm" />
                      )}
                      <ConsoleBtn d={d} onClick={() => startReschedule(a)} tone="primary" icon={<RotateCcw className="h-3.5 w-3.5" />} label={rescheduling === a.id ? 'Close' : 'Reschedule'} />
                      <ConsoleBtn d={d} onClick={() => startCancel(a)} tone="red" icon={<X className="h-3.5 w-3.5" />} label="Cancel" />
                    </>
                  )}
                </div>
                {rescheduling === a.id && (
                  <div className="grid w-full gap-2 sm:grid-cols-[1fr_auto_auto]">
                    <input type="datetime-local" value={rescheduleDraft.scheduledAt} onChange={(e) => setRescheduleDraft({ ...rescheduleDraft, scheduledAt: e.target.value })} className={inputCls} />
                    <input type="number" min="5" max="1440" value={rescheduleDraft.durationMinutes} onChange={(e) => setRescheduleDraft({ ...rescheduleDraft, durationMinutes: e.target.value })} className={inputCls} />
                    <button type="button" onClick={() => saveReschedule(a.id)} className="rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-white">Save</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {active === 'announce' && (
        <div className="space-y-3">
          <p className={`text-sm ${cls(d, 'text-slate-600', 'text-slate-400')}`}>
            Post an announcement to the owner. It is delivered as a notification and a real-time event, and logged as a communication.
          </p>
          <ChatSuggestionsPanel
            surface="event-chat"
            context={{ venue: profile.city, time: '', origin: profile.city }}
            onInsert={(text) => setMsg(text)}
          />
          <label className="sr-only" htmlFor="rm-announce">Announcement message</label>
          <textarea
            id="rm-announce"
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            rows={4}
            placeholder="Write a message for the profile owner…"
            className={inputCls}
          />
          <button
            type="button"
            onClick={sendAnnouncement}
            disabled={busy || !msg.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent-gradient px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 rd-spin" /> : <Send className="h-4 w-4" />} Post announcement
          </button>
        </div>
      )}

      {/* In-app cancel reason dialog (replaces window.prompt) */}
      <Modal open={!!cancelling} onClose={() => setCancelling(null)} title={`Cancel "${cancelling?.title}"?`} description="The owner is notified and the change is logged." size="sm">
        <div className="space-y-3">
          <label className={`mb-1 block text-sm font-medium ${cls(d, 'text-slate-700', 'text-slate-300')}`} htmlFor="rm-cancel-reason">
            Reason (optional)
          </label>
          <textarea
            id="rm-cancel-reason"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            rows={3}
            placeholder="Why is this appointment cancelled?"
            className={inputCls}
          />
          <button
            type="button"
            onClick={confirmCancel}
            className="w-full rounded-xl bg-red-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-600"
          >
            Cancel appointment
          </button>
        </div>
      </Modal>
    </div>
  )
}

/* =====================================================================
 * Small presentational helpers
 * =================================================================== */

function Kpi({ d, icon: Icon, label, value, tone }) {
  const color = {
    primary: cls(d, 'text-primary', 'text-primary-light'),
    amber: 'text-amber-500',
    sky: cls(d, 'text-rose-600', 'text-rose-400'),
    green: cls(d, 'text-emerald-600', 'text-emerald-400'),
  }[tone]
  return (
    <div className={`rounded-2xl border p-3.5 shadow-sm ${cls(d, 'border-slate-200 bg-white', 'border-white/10 bg-night-800')}`}>
      <div className="flex items-center gap-2">
        <Icon className={`h-4 w-4 ${color}`} aria-hidden="true" />
        <span className={`text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>{label}</span>
      </div>
      <p className={`mt-1 text-2xl font-extrabold ${cls(d, 'text-slate-900', 'text-white')}`}>{value}</p>
    </div>
  )
}

function StatusBadge({ d, status }) {
  const tone = STATUS_TONE[status] || 'neutral'
  const map = {
    green: cls(d, 'bg-emerald-50 text-emerald-700 ring-emerald-200', 'bg-emerald-500/15 text-emerald-400 ring-emerald-400/30'),
    amber: cls(d, 'bg-amber-50 text-amber-700 ring-amber-200', 'bg-amber-500/15 text-amber-400 ring-amber-400/30'),
    red: cls(d, 'bg-red-50 text-red-700 ring-red-200', 'bg-red-500/15 text-red-400 ring-red-400/30'),
    sky: cls(d, 'bg-rose-50 text-rose-700 ring-rose-200', 'bg-rose-500/15 text-rose-400 ring-rose-400/30'),
    neutral: cls(d, 'bg-slate-100 text-slate-600 ring-slate-200', 'bg-slate-500/15 text-slate-300 ring-slate-400/30'),
    muted: cls(d, 'bg-slate-100 text-slate-500 ring-slate-200', 'bg-slate-500/15 text-slate-400 ring-slate-400/30'),
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${map[tone]}`}>
      {status}
    </span>
  )
}

function PermBadges({ d, permissions }) {
  if (!permissions.length) return <p className={`text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>No permissions granted.</p>
  return (
    <div className="flex flex-wrap gap-1.5">
      {permissions.map((p) => (
        <span
          key={p}
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${cls(d, 'bg-primary/10 text-primary ring-primary/20', 'bg-primary/25 text-white ring-primary/40')}`}
        >
          {permLabel(p)}
        </span>
      ))}
    </div>
  )
}

function FieldLine({ d, label, value }) {
  return (
    <div className="flex gap-2 text-sm">
      <span className={`w-28 shrink-0 font-medium ${cls(d, 'text-slate-500', 'text-slate-400')}`}>{label}</span>
      <span className={cls(d, 'text-slate-800', 'text-slate-200')}>{value || '—'}</span>
    </div>
  )
}

function FieldInput({ label, value, onChange, cls: inputCls, d, span }) {
  // Associate the label with the input: without this the field is invisible to
  // screen readers and `getByLabel`-style queries.
  const id = `rm-field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  return (
    <div className={span ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className={`mb-1 block text-xs font-medium ${cls(d, 'text-slate-600', 'text-slate-400')}`}>{label}</label>
      <input id={id} type="text" value={value} onChange={(e) => onChange(e.target.value)} className={inputCls} />
    </div>
  )
}

function ConsoleBtn({ d, onClick, tone, icon, label }) {
  const map = {
    primary: cls(d, 'bg-primary/10 text-primary ring-primary/20 hover:bg-primary/20', 'bg-primary/25 text-white ring-primary/40 hover:bg-primary/35'),
    green: cls(d, 'bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100', 'bg-emerald-500/15 text-emerald-400 ring-emerald-400/30 hover:bg-emerald-500/25'),
    red: cls(d, 'bg-red-500/10 text-red-700 ring-red-200 hover:bg-red-500/20', 'bg-red-500/15 text-red-400 ring-red-400/30 hover:bg-red-500/25'),
  }
  return (
    <button type="button" onClick={onClick} className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ring-1 ${map[tone]}`}>
      {icon} {label}
    </button>
  )
}

/* =====================================================================
 * Event Manager tabs — My events, Create event, Attendees and check-in,
 * Chat suggestions, Earnings.
 * =================================================================== */

const money = (v, currency = 'RWF') =>
  `${currency === 'RWF' ? '₣' : ''}${Number(v || 0).toLocaleString('en-US')}`

function TabSpinner() {
  return (
    <div className="flex min-h-[30vh] items-center justify-center">
      <span className="h-9 w-9 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
    </div>
  )
}

function TabEmpty({ d, icon, title, hint }) {
  return (
    <div className={`rounded-2xl px-6 py-12 text-center ring-1 ${cls(d, 'bg-white ring-slate-200', 'bg-white/5 ring-white/10')}`}>
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">{icon}</div>
      <p className={`mt-3 text-sm font-semibold ${cls(d, 'text-slate-800', 'text-slate-100')}`}>{title}</p>
      <p className={`mt-1 text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>{hint}</p>
    </div>
  )
}

/** My events — the Road Events this member organises. */
function EventsTab({ d, events }) {
  if (events === null) return <TabSpinner />
  if (!events.length) {
    return (
      <TabEmpty
        d={d}
        icon={<CalendarDays className="h-5 w-5" />}
        title="No events yet"
        hint="Events you host will appear here with their date, city and capacity."
      />
    )
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" data-testid="rm-events-grid">
      {events.map((e) => (
        <article key={e.id} className={`flex flex-col rounded-2xl p-5 shadow-sm ring-1 ${cls(d, 'bg-white ring-slate-200', 'bg-white/5 ring-white/10')}`}>
          <h3 className={`text-base font-bold ${cls(d, 'text-slate-900', 'text-white')}`}>{e.title || 'Untitled event'}</h3>
          {e.description && <p className={`mt-1 flex-1 text-sm ${cls(d, 'text-slate-500', 'text-slate-400')}`}>{e.description}</p>}
          <div className={`mt-3 space-y-1.5 text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>
            <p className="inline-flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />{fmt(e.startsAt)}</p>
            <p className="inline-flex items-center gap-1.5"><Search className="h-3.5 w-3.5 text-primary" aria-hidden="true" />{[e.venue, e.city].filter(Boolean).join(' · ') || '—'}</p>
          </div>
          <div className={`mt-4 flex items-center justify-between border-t pt-3 text-sm ${cls(d, 'border-slate-100', 'border-white/10')}`}>
            <span className={cls(d, 'text-slate-500', 'text-slate-400')}>{e.capacity ?? e.attendees?.length ?? 0} spots</span>
            <span className={`font-extrabold ${cls(d, 'text-slate-900', 'text-white')}`}>{Number(e.price) > 0 ? money(e.price, e.currency) : 'Free'}</span>
          </div>
        </article>
      ))}
    </div>
  )
}

const CREATE_FIELDS = [
  { key: 'title', label: 'Event title', required: true },
  { key: 'city', label: 'City', required: true },
  { key: 'venue', label: 'Venue' },
  { key: 'date', label: 'Date & time', type: 'datetime-local', required: true },
  { key: 'capacity', label: 'Capacity', type: 'number' },
  { key: 'price', label: 'Price (RWF)', type: 'number' },
]

/** Create event — captures a real local draft; publishing is a separate backend step. */
function CreateEventTab({ d, toast }) {
  const [form, setForm] = useState(() => ({
    title: '', city: '', venue: '', date: '', capacity: '', price: '', description: '',
  }))
  const [errors, setErrors] = useState({})

  const inputCls = cls(
    d,
    'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none',
    'w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:border-primary focus:outline-none',
  )

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  const submit = (e) => {
    e.preventDefault()
    const next = {}
    for (const f of CREATE_FIELDS) {
      if (f.required && !String(form[f.key] || '').trim()) next[f.key] = `${f.label} is required`
    }
    setErrors(next)
    if (Object.keys(next).length) return
    try {
      localStorage.setItem('roadnet_event_draft', JSON.stringify({ ...form, savedAt: new Date().toISOString() }))
    } catch { /* storage may be unavailable */ }
    toast?.success?.('Event draft saved on this device.')
  }

  return (
    <form onSubmit={submit} data-testid="rm-create-event" className={`max-w-2xl rounded-2xl p-5 shadow-sm ring-1 ${cls(d, 'bg-white ring-slate-200', 'bg-white/5 ring-white/10')}`}>
      <div className="grid gap-4 sm:grid-cols-2">
        {CREATE_FIELDS.map((f) => (
          <div key={f.key} className={f.key === 'title' ? 'sm:col-span-2' : ''}>
            <label htmlFor={`ce-${f.key}`} className={`mb-1 block text-xs font-medium ${cls(d, 'text-slate-600', 'text-slate-400')}`}>
              {f.label}{f.required ? ' *' : ''}
            </label>
            <input
              id={`ce-${f.key}`}
              type={f.type || 'text'}
              value={form[f.key]}
              onChange={(ev) => set(f.key, ev.target.value)}
              className={inputCls}
            />
            {errors[f.key] && <p role="alert" className="mt-1 text-[11px] font-medium text-red-600">{errors[f.key]}</p>}
          </div>
        ))}
        <div className="sm:col-span-2">
          <label htmlFor="ce-description" className={`mb-1 block text-xs font-medium ${cls(d, 'text-slate-600', 'text-slate-400')}`}>Description</label>
          <textarea id="ce-description" rows={3} value={form.description} onChange={(ev) => set('description', ev.target.value)} className={inputCls} />
        </div>
      </div>
      <button type="submit" className="btn-portal-primary mt-5">
        <Plus className="h-4 w-4" /> Save draft
      </button>
    </form>
  )
}

/** Attendees and check-in — per-event attendee lists with a check-in control. */
function AttendeesTab({ d, events, onCheckIn }) {
  const [codes, setCodes] = useState({})
  if (events === null) return <TabSpinner />
  if (!events.length) {
    return (
      <TabEmpty
        d={d}
        icon={<ClipboardCheck className="h-5 w-5" />}
        title="No events to check in"
        hint="Attendees appear here once you host an event with bookings."
      />
    )
  }
  return (
    <div className="space-y-5" data-testid="rm-attendees">
      {events.map((e) => {
        const attendees = e.attendees || e.bookings || []
        return (
          <section key={e.id} className={`rounded-2xl p-5 shadow-sm ring-1 ${cls(d, 'bg-white ring-slate-200', 'bg-white/5 ring-white/10')}`}>
            <h3 className={`text-base font-bold ${cls(d, 'text-slate-900', 'text-white')}`}>{e.title || 'Untitled event'}</h3>
            <p className={`mt-0.5 text-xs ${cls(d, 'text-slate-500', 'text-slate-400')}`}>{fmt(e.startsAt)} · {attendees.length} attendee(s)</p>

            {attendees.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {attendees.map((a) => (
                  <li key={a.id || a.userId || a.name} className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ring-1 ${cls(d, 'ring-slate-100', 'ring-white/10')}`}>
                    <span className={cls(d, 'text-slate-700', 'text-slate-200')}>{a.name || a.displayName || a.userName || 'Attendee'}</span>
                    <span className={`text-[11px] font-semibold ${a.checkedIn ? 'text-emerald-600' : cls(d, 'text-slate-400', 'text-slate-500')}`}>
                      {a.checkedIn ? 'Checked in' : 'Not checked in'}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                aria-label={`Check-in code for ${e.title || 'event'}`}
                placeholder="Check-in code"
                value={codes[e.id] || ''}
                onChange={(ev) => setCodes((c) => ({ ...c, [e.id]: ev.target.value }))}
                className={cls(d, 'min-w-[10rem] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm', 'min-w-[10rem] flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white')}
              />
              <button
                type="button"
                onClick={() => onCheckIn(e.id, codes[e.id] || '')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
              >
                <Check className="h-4 w-4" /> Check in
              </button>
            </div>
          </section>
        )
      })}
    </div>
  )
}

/** Chat suggestions — contextual prompts with a mark-as-read action. */
function SuggestionsTab({ d, suggestions }) {
  const [read, setRead] = useState(() => new Set())
  if (suggestions === null) return <TabSpinner />
  if (!suggestions.length) {
    return (
      <TabEmpty
        d={d}
        icon={<MessageSquare className="h-5 w-5" />}
        title="No suggestions"
        hint="Contextual prompts about your managed profiles will appear here."
      />
    )
  }
  return (
    <div className="space-y-3" data-testid="rm-suggestions">
      {suggestions.map((s) => {
        const isRead = s.read || read.has(s.id)
        return (
          <article key={s.id} className={`rounded-2xl p-5 shadow-sm ring-1 ${cls(d, 'bg-white ring-slate-200', 'bg-white/5 ring-white/10')}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className={`text-sm font-bold ${cls(d, 'text-slate-900', 'text-white')}`}>{s.title || s.label || 'Suggestion'}</h3>
                <p className={`mt-1 text-sm ${cls(d, 'text-slate-500', 'text-slate-400')}`}>{s.body || s.message || s.text}</p>
              </div>
              {!isRead && (
                <button
                  type="button"
                  onClick={() => {
                    setRead((prev) => new Set(prev).add(s.id))
                    roadManagerApi.markChatSuggestionRead(s.id).catch(() => {})
                  }}
                  className={cls(d, 'shrink-0 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20', 'shrink-0 rounded-lg bg-primary/25 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary/35')}
                >
                  Mark read
                </button>
              )}
            </div>
          </article>
        )
      })}
    </div>
  )
}

/** Earnings — provider earnings summary and payout request. */
function EarningsTab({ d, earnings, onPayout }) {
  if (earnings === null) return <TabSpinner />
  const currency = earnings.currency || 'RWF'
  const rows = [
    { label: 'Total earned', value: earnings.totalEarned ?? earnings.total ?? 0 },
    { label: 'Available', value: earnings.availableBalance ?? earnings.available ?? 0 },
    { label: 'Pending payout', value: earnings.pendingPayout ?? earnings.pending ?? 0 },
  ]
  const available = Number(rows[1].value) || 0
  return (
    <div className="max-w-2xl space-y-4" data-testid="rm-earnings">
      <div className={`rounded-2xl p-5 shadow-sm ring-1 ${cls(d, 'bg-white ring-slate-200', 'bg-white/5 ring-white/10')}`}>
        <h3 className={`text-sm font-semibold ${cls(d, 'text-slate-500', 'text-slate-400')}`}>Earnings summary</h3>
        <dl className="mt-3 space-y-2">
          {rows.map((r) => (
            <div key={r.label} className={`flex items-center justify-between border-b pb-2 last:border-b-0 last:pb-0 ${cls(d, 'border-slate-100', 'border-white/10')}`}>
              <dt className={`text-sm ${cls(d, 'text-slate-600', 'text-slate-300')}`}>{r.label}</dt>
              <dd className={`text-base font-extrabold ${cls(d, 'text-slate-900', 'text-white')}`}>{money(r.value, currency)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <button
        type="button"
        onClick={onPayout}
        disabled={available <= 0}
        className="btn-portal-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Wallet className="h-4 w-4" /> Request payout
      </button>
    </div>
  )
}