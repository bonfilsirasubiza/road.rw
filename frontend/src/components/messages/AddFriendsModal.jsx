import { useCallback, useEffect, useRef, useState } from 'react'
import { Search, UserPlus, Check, X, Loader2, Clock, Inbox } from 'lucide-react'
import api from '../../api/client'
import Avatar from './Avatar'
import VerificationTick from '../VerificationTick'

const STATUS_LABEL = {
  CONNECTED: { label: 'Connected', tone: 'connected' },
  FRIEND: { label: 'Friends', tone: 'connected' },
  MATCH: { label: 'Your match', tone: 'connected' },
  PENDING_SENT: { label: 'Pending', tone: 'pending' },
  PENDING_RECEIVED: { label: 'Wants to connect', tone: 'incoming' },
}

/**
 * Centered "Add friends" directory.
 *
 * Debounced search, initials fallback for broken avatars, and three row states
 * (Add / Pending with Cancel / Connected). Focus is trapped while open and
 * restored to the trigger on close; Escape and an outside click both dismiss.
 */
export default function AddFriendsModal({ open, onClose, onSent, onToast }) {
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const panelRef = useRef(null)
  const searchRef = useRef(null)
  const restoreRef = useRef(null)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250)
    return () => clearTimeout(t)
  }, [q])

  const close = useCallback(() => {
    setQ('')
    setDebounced('')
    setPage(0)
    setData(null)
    onClose?.()
  }, [onClose])

  useEffect(() => {
    if (!open) return undefined
    restoreRef.current = document.activeElement
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); close() }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll('button, [href], input, [tabindex]:not([tabindex="-1"])')
        if (!focusables.length) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKey, true)
    const raf = requestAnimationFrame(() => searchRef.current?.focus())
    return () => {
      document.removeEventListener('keydown', onKey, true)
      cancelAnimationFrame(raf)
      const restore = restoreRef.current
      if (restore && typeof restore.focus === 'function') restore.focus()
    }
  }, [open, close])

  useEffect(() => {
    if (!open) return undefined
    let active = true
    setLoading(true)
    setError('')
    api.get('/friends/directory', { params: { q: debounced || undefined, page, size: 24 } })
      .then((res) => {
        if (!active) return
        setData((prev) => {
          if (page === 0 || !prev) return res.data
          const seen = new Set(prev.people.map((p) => p.id))
          const merged = res.data.people.filter((p) => !seen.has(p.id))
          return { ...res.data, people: [...prev.people, ...merged] }
        })
      })
      .catch((e) => active && setError(e.response?.data?.message || 'Could not load people right now.'))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [open, debounced, page])

  const patchRow = (id, patch) =>
    setData((prev) => (prev ? { ...prev, people: prev.people.map((p) => (p.id === id ? { ...p, ...patch } : p)) } : prev))

  const add = async (person) => {
    setBusyId(person.id)
    try {
      const res = await api.post('/friends/requests', {
        userId: person.id,
        message: `Hi ${person.displayName || 'there'}, I would like to connect with you on ROAD.rw.`,
      })
      patchRow(person.id, { status: 'PENDING_SENT', requestId: res.data?.id })
      onSent?.(res.data)
      onToast?.(`Friend request sent to ${person.displayName || 'that member'}.`)
    } catch (e) {
      onToast?.(e.response?.data?.message || 'Could not send the request.')
    } finally {
      setBusyId(null)
    }
  }

  const cancel = async (person) => {
    if (!person.requestId) { onToast?.('That request is no longer available.'); return }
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

  if (!open) return null
  const people = data?.people || []

  return (
    <div
      className="rd-messages fixed inset-0 z-[110] flex items-end justify-center bg-black/45 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add friends"
      onMouseDown={(e) => { if (e.target === e.currentTarget) close() }}
    >
      <div ref={panelRef} className="rd-msg-pop flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[color:var(--c-border)] rd-msg-panel shadow-2xl sm:max-h-[86vh] sm:rounded-3xl">
        <div className="flex items-start gap-3 border-b border-[color:var(--c-border)] px-5 py-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl rd-msg-blush text-[var(--c-crimson)]">
            <UserPlus className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="rd-msg-heading text-lg font-bold">Add friends</h2>
            <p className="rd-msg-muted mt-0.5 text-xs">Connect with people on ROAD.rw to start chatting.</p>
          </div>
          <button type="button" onClick={close} aria-label="Close" className="rd-msg-btn rd-msg-btn-ghost h-11 w-11 p-0">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-[color:var(--c-border)] px-5 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--c-muted)]" aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(0) }}
              placeholder="Search by name, username, or city"
              aria-label="Search by name, username, or city"
              className="rd-msg-input rd-msg-focus w-full py-2.5 pl-10 pr-3 text-sm"
            />
          </div>
        </div>

        <div className="rd-msg-scroll min-h-0 flex-1 overflow-y-auto px-3 py-3 sm:px-5">
          {error && <div className="rd-msg-danger rounded-2xl p-4 text-center text-sm">{error}</div>}

          {!error && loading && people.length === 0 && (
            <div className="rd-msg-muted flex items-center justify-center gap-2 py-12 text-sm">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading people…
            </div>
          )}

          {!error && !loading && people.length === 0 && (
            <div className="py-12 text-center">
              <p className="rd-msg-heading text-sm font-bold">Nobody matched that search</p>
              <p className="rd-msg-muted mt-1 text-xs">Try a different name, username or city.</p>
            </div>
          )}

          <ul className="space-y-1.5">
            {people.map((person) => (
              <PersonRow key={person.id} person={person} busy={busyId === person.id} onAdd={() => add(person)} onCancel={() => cancel(person)} />
            ))}
          </ul>

          {loading && people.length > 0 && (
            <div className="rd-msg-muted flex items-center justify-center gap-2 py-4 text-xs">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading more…
            </div>
          )}

          {data?.hasMore && (
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={loading}
              className="rd-msg-btn rd-msg-btn-outline mt-4 w-full text-sm"
            >
              {loading ? 'Loading…' : 'Load more people'}
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[color:var(--c-border)] px-5 py-3">
          <p className="rd-msg-muted text-[11px]">Only members who opted into Discover appear here.</p>
          <button type="button" onClick={close} className="rd-msg-btn rd-msg-btn-ghost px-4 text-sm">Done</button>
        </div>
      </div>
    </div>
  )
}

function PersonRow({ person, busy, onAdd, onCancel }) {
  const status = STATUS_LABEL[person.status]
  const canAdd = person.status === 'NONE' || (!person.status && !person.connected)
  const isPending = person.status === 'PENDING_SENT' && person.requestId

  return (
    <li className="flex items-center gap-3 rounded-2xl border border-[color:var(--c-border)] px-3 py-2.5">
      <Avatar user={person} size={48} online={!!person.online} />
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-1.5">
          <p className="rd-msg-heading truncate text-sm font-bold">{person.displayName || person.username || 'Member'}</p>
          <VerificationTick user={person} />
        </div>
        <p className="rd-msg-muted truncate text-xs">
          {person.username ? `@${person.username}` : ''}
          {person.city ? `${person.username ? ' · ' : ''}${person.city}` : ''}
        </p>
      </div>

      {isPending ? (
        <button type="button" onClick={onCancel} disabled={busy} className="rd-msg-btn rd-msg-btn-outline min-h-0 shrink-0 px-3.5 py-1.5 text-xs">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />} Cancel
        </button>
      ) : canAdd ? (
        <button type="button" onClick={onAdd} disabled={busy} className="rd-msg-btn rd-msg-btn-primary min-h-0 shrink-0 px-4 py-1.5 text-xs">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserPlus className="h-3.5 w-3.5" />} Add
        </button>
      ) : status ? (
        <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${status.tone === 'connected' ? 'text-[color:var(--c-online)]' : 'rd-msg-muted'}`}>
          {status.tone === 'connected' ? <Check className="h-3 w-3" /> : status.tone === 'incoming' ? <Inbox className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
          {status.label}
        </span>
      ) : null}
    </li>
  )
}
