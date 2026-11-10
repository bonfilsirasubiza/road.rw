import { useCallback, useEffect, useState } from 'react'
import api from '../api/client'
import {
  Search, UserPlus, Check, Clock, Inbox, X, Loader2, ShieldCheck, Loader, ChevronDown,
} from 'lucide-react'

/**
 * "Add friends" — the directory behind the sidebar entry.
 *
 * Lists every member who can be found (completed profile, opted into Discover)
 * with their relationship to the current member already resolved server-side, so
 * each row can show the correct action without a follow-up request. The goal is
 * breadth: a member should always be able to find someone new to talk to, which
 * is why this is a paginated directory rather than the narrower "people you have
 * been introduced to" list.
 */
export default function AddFriendsModal({ open, onClose, onSent, onToast }) {
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [selected, setSelected] = useState(null)

  const close = useCallback(() => {
    setSelected(null)
    setQ('')
    setPage(0)
    onClose()
  }, [onClose])

  useEffect(() => {
    if (!open) return
    let active = true
    setLoading(true)
    setError('')
    api
      .get('/friends/directory', { params: { q: q || undefined, page, size: 24 } })
      .then((res) => {
        if (!active) return
        // Later pages append. Replacing on every page would make "Load more"
        // silently drop the rows already on screen.
        setData((prev) => {
          if (page === 0 || !prev) return res.data
          const seen = new Set(prev.people.map((p) => p.id))
          const merged = res.data.people.filter((p) => !seen.has(p.id))
          return {
            ...res.data,
            people: [...prev.people, ...merged],
          }
        })
      })
      .catch((e) => {
        if (active) setError(e.response?.data?.message || 'Could not load people right now.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [open, q, page])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, close])

  if (!open) return null

  const people = data?.people || []

  // Reflect a relationship change immediately rather than waiting for a
  // refetch, so the row visibly flips to its new state.
  const patchRow = (personId, patch) =>
    setData((prev) =>
      prev
        ? {
            ...prev,
            people: prev.people.map((p) => (p.id === personId ? { ...p, ...patch } : p)),
          }
        : prev,
    )

  const sendRequest = async (person) => {
    setBusyId(person.id)
    try {
      const res = await api.post('/friends/requests', {
        userId: person.id,
        message: `Hi ${person.displayName || 'there'}, I would like to connect with you on ROAD.rw.`,
      })
      setSelected(null)
      patchRow(person.id, { status: 'PENDING_SENT', requestId: res.data?.id })
      onSent?.(res.data)
      onToast?.(`Friend request sent to ${person.displayName || 'that member'}.`)
    } catch (e) {
      onToast?.(e.response?.data?.message || 'Could not send the request.')
    } finally {
      setBusyId(null)
    }
  }

  // Accept and decline share a shape: POST the action, then move the row to the
  // state the server just committed it to. `connected` only marks accepting,
  // because that opens a chat; a declined row returns to being addable.
  const respondToRequest = async (person, action) => {
    if (!person.requestId) {
      onToast?.('That request is no longer available. Try reloading.')
      return
    }
    setBusyId(person.id)
    try {
      await api.post(`/friends/requests/${person.requestId}/${action}`)
      setSelected(null)
      if (action === 'accept') {
        patchRow(person.id, { status: 'CONNECTED', requestId: undefined })
        onToast?.(`You and ${person.displayName || 'that member'} can now chat.`)
      } else {
        patchRow(person.id, { status: 'NONE', requestId: undefined })
        onToast?.('Request declined.')
      }
    } catch (e) {
      onToast?.(e.response?.data?.message || 'Could not update that request.')
    } finally {
      setBusyId(null)
    }
  }

  const cancelRequest = async (person) => {
    if (!person.requestId) {
      onToast?.('That request is no longer available. Try reloading.')
      return
    }
    setBusyId(person.id)
    try {
      await api.post(`/friends/requests/${person.requestId}/cancel`)
      patchRow(person.id, { status: 'NONE', requestId: undefined })
      onToast?.('Friend request cancelled.')
    } catch (e) {
      onToast?.(e.response?.data?.message || 'Could not cancel that request.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add friends"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-h-[86vh] sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4">
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <UserPlus className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900">Add friends</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Anyone on ROAD who is open to being found. Send a request to start a chat.
            </p>
          </div>
          <button
            onClick={close}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search */}
        <div className="border-b border-slate-100 px-5 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setPage(0)
              }}
              placeholder="Search by name, username, or city"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        {/* List */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {error && (
            <div className="rounded-2xl bg-red-50 p-4 text-center text-sm text-red-600">{error}</div>
          )}

          {!error && loading && people.length === 0 && (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading people…
            </div>
          )}

          {!error && !loading && people.length === 0 && (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-slate-700">Nobody matched that search</p>
              <p className="mt-1 text-xs text-slate-400">Try a different name or city.</p>
            </div>
          )}

          <ul className="space-y-2">
            {people.map((p) => (
              <PersonRow
                key={p.id}
                person={p}
                busy={busyId === p.id}
                expanded={selected === p.id}
                onExpand={() => setSelected(selected === p.id ? null : p.id)}
                onSend={() => sendRequest(p)}
                onAccept={() => respondToRequest(p, 'accept')}
                onDecline={() => respondToRequest(p, 'decline')}
                onCancel={() => cancelRequest(p)}
              />
            ))}
          </ul>

          {loading && people.length > 0 && (
            <div className="flex items-center justify-center gap-2 py-4 text-xs text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading more…
            </div>
          )}

          {data?.hasMore && (
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={loading}
              className="mt-4 w-full rounded-2xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
            >
              {loading ? 'Loading…' : 'Load more people'}
            </button>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-5 py-3">
          <p className="text-[11px] text-slate-400">
            Only members who chose to be discoverable appear here.
          </p>
          <button
            onClick={close}
            className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white hover:text-slate-900"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}

const STATUS = {
  FRIEND: { label: 'Friends', tone: 'bg-emerald-50 text-emerald-700', Icon: Check },
  MATCH: { label: 'Your match', tone: 'bg-blue-50 text-blue-700', Icon: ShieldCheck },
  CONNECTED: { label: 'Connected', tone: 'bg-emerald-50 text-emerald-700', Icon: Check },
  PENDING_SENT: { label: 'Request sent', tone: 'bg-amber-50 text-amber-700', Icon: Clock },
  PENDING_RECEIVED: { label: 'Wants to connect', tone: 'bg-primary/10 text-primary', Icon: Inbox },
  NONE: { label: null, tone: null, Icon: null },
}

function PersonRow({ person, busy, expanded, onExpand, onSend, onAccept, onDecline, onCancel }) {
  const status = STATUS[person.status] || STATUS.NONE
  const canAdd = person.status === 'NONE'
  // A pending row without a request id cannot be acted on, so it shows the
  // status only rather than buttons that would fail.
  const actionable = Boolean(person.requestId)
  const initials = (person.displayName || person.username || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

  return (
    <li className="rounded-2xl border border-slate-100 bg-white transition hover:border-slate-200">
      <div className="flex items-center gap-3 p-3">
        {/* Avatar */}
        {person.profileImage ? (
          <img
            src={person.profileImage}
            alt=""
            className="h-11 w-11 shrink-0 rounded-full object-cover ring-1 ring-slate-100"
          />
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
            {initials || <UserPlus className="h-4 w-4" />}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-bold text-slate-900">{person.displayName || person.username}</p>
            {person.roadManager && (
              <span
                className="shrink-0 text-blue-500"
                title="Road Manager"
                aria-label="Road Manager"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
              </span>
            )}
            {person.verified && !person.roadManager && (
              <span className="shrink-0 text-emerald-500" title="Verified" aria-label="Verified">
                <Check className="h-3.5 w-3.5" />
              </span>
            )}
          </div>
          <p className="truncate text-xs text-slate-400">
            {person.username ? `@${person.username}` : ''}
            {person.city ? `${person.username ? ' · ' : ''}${person.city}` : ''}
            {person.country ? `, ${person.country}` : ''}
          </p>
        </div>

        {/* Pending is the one state that is not terminal, so it carries the
            action that moves it forward rather than a read-only badge. */}
        {person.status === 'PENDING_RECEIVED' && actionable ? (
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              onClick={onAccept}
              disabled={busy}
              className="inline-flex items-center gap-1 rounded-xl bg-accent-gradient px-3 py-1.5 text-xs font-semibold text-white shadow shadow-primary/20 transition hover:shadow-primary/30 disabled:opacity-60"
            >
              {busy ? <Loader className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
              Accept
            </button>
            <button
              onClick={onDecline}
              disabled={busy}
              className="rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-60"
            >
              Decline
            </button>
          </div>
        ) : person.status === 'PENDING_SENT' && actionable ? (
          <button
            onClick={onCancel}
            disabled={busy}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60"
          >
            {busy ? <Loader className="h-3 w-3 animate-spin" /> : <X className="h-3 w-3" />}
            Cancel
          </button>
        ) : status.tone ? (
          <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${status.tone}`}>
            <status.Icon className="h-3 w-3" />
            {status.label}
          </span>
        ) : (
          <button
            onClick={onExpand}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-accent-gradient px-3.5 py-2 text-xs font-semibold text-white shadow shadow-primary/20 transition hover:shadow-primary/30"
          >
            Add <Chevron className={expanded ? 'h-3.5 w-3.5 rotate-180' : 'h-3.5 w-3.5'} />
          </button>
        )}
      </div>

      {/* Inline confirm: avoids a second dialog for a two-tap action */}
      {expanded && canAdd && (
        <div className="border-t border-slate-100 bg-slate-50 px-3 py-3">
          <p className="text-xs text-slate-600">
            Send <span className="font-semibold text-slate-900">{person.displayName || person.username}</span> a friend
            request. They can accept to open a chat.
          </p>
          <div className="mt-2.5 flex gap-2">
            <button
              onClick={onSend}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent-gradient px-4 py-2 text-xs font-semibold text-white shadow shadow-primary/20 transition hover:shadow-primary/30 disabled:opacity-60"
            >
              {busy ? <Loader className="h-3.5 w-3.5 animate-spin" /> : <UserPlus className="h-3.5 w-3.5" />}
              {busy ? 'Sending…' : 'Send request'}
            </button>
            <button
              onClick={onExpand}
              className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 transition hover:text-slate-800"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </li>
  )
}

function Chevron({ className = '' }) {
  return <ChevronDown className={className} aria-hidden="true" />
}