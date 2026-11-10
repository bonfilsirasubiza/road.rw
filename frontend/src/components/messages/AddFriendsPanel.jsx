import { useCallback, useEffect, useState } from 'react'
import {
  Search, UserPlus, Check, X, Loader2, Clock, Inbox, ArrowLeft, Copy, Link2,
  Phone, Mail,
} from 'lucide-react'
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

const TABS = [
  { key: 'suggested', label: 'Suggested' },
  { key: 'requests', label: 'Requests' },
  { key: 'invite', label: 'Invite' },
]

const PAGE_SIZE = 6

/**
 * The middle-column "Add friends" surface. It replaces the conversation when
 * opened (or when no thread is selected) and is dismissed with the back arrow.
 *
 * The three tabs keep everything reachable without an inner scrollbar: the
 * suggested directory paginates a page at a time behind "Show more", pending
 * requests are their own tab, and invite is link / phone / email.
 */
export default function AddFriendsPanel({ onBack, pendingIntros = [], onToast, onSent, onOpenIntroductions }) {
  const [tab, setTab] = useState('suggested')
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250)
    return () => clearTimeout(t)
  }, [q])

  useEffect(() => { setVisibleCount(PAGE_SIZE) }, [tab, debounced])

  useEffect(() => {
    if (tab !== 'suggested') return undefined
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
  }, [tab, debounced, page])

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

  const copyInvite = useCallback(async () => {
    const link = typeof window !== 'undefined' ? `${window.location.origin}/register` : 'https://road.rw/register'
    try {
      await navigator.clipboard?.writeText(link)
      setCopied(true)
      onToast?.('Invite link copied.')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      onToast?.('Could not copy the link.')
    }
  }, [onToast])

  const people = data?.people || []
  const shown = people.slice(0, visibleCount)
  const canShowMore = visibleCount < people.length || !!data?.hasMore

  const showMore = () => {
    if (visibleCount < people.length) setVisibleCount((v) => v + PAGE_SIZE)
    else if (data?.hasMore) { setPage((p) => p + 1); setVisibleCount((v) => v + PAGE_SIZE) }
  }

  const inviteLink = typeof window !== 'undefined' ? `${window.location.origin}/register` : 'https://road.rw/register'

  return (
    <div data-testid="add-friends-panel" className="flex h-full min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b border-[color:var(--c-border)] px-4 py-3.5">
        <button
          type="button"
          data-testid="add-friends-back"
          onClick={onBack}
          aria-label="Back"
          className="rd-msg-btn rd-msg-btn-ghost h-10 w-10 shrink-0 p-0"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl rd-msg-blush text-[var(--c-crimson)]">
          <UserPlus className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="rd-msg-heading text-lg font-bold">Add friends</h2>
          <p className="rd-msg-muted truncate text-xs">Connect with people to start chatting.</p>
        </div>
      </div>

      <div className="border-b border-[color:var(--c-border)] px-4 py-3">
        {tab === 'suggested' && (
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--c-muted)]" aria-hidden="true" />
            <input
              type="search"
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(0) }}
              placeholder="Search by name, username, or city"
              aria-label="Search by name, username, or city"
              data-testid="add-friends-search"
              className="rd-msg-input rd-msg-focus w-full py-2.5 pl-10 pr-3 text-sm"
            />
          </div>
        )}
        <div className="flex items-center gap-2" role="tablist" aria-label="Add friends sections">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              data-testid={`add-friends-tab-${t.key}`}
              onClick={() => setTab(t.key)}
              className={`rd-msg-chip rd-msg-focus px-3.5 py-1.5 text-xs font-semibold ${tab === t.key ? 'rd-msg-chip-active' : ''}`}
            >
              {t.label}
              {t.key === 'requests' && pendingIntros.length > 0 && (
                <span className="ml-1.5 rounded-full px-1.5 text-[10px] font-bold text-white" style={{ background: 'var(--c-amber)' }}>
                  {pendingIntros.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div data-testid="add-friends-body" className="rd-msg-scroll min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {tab === 'suggested' && (
          <>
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
              {shown.map((person) => (
                <PersonRow key={person.id} person={person} busy={busyId === person.id} onAdd={() => add(person)} onCancel={() => cancel(person)} />
              ))}
            </ul>

            {loading && people.length > 0 && (
              <div className="rd-msg-muted flex items-center justify-center gap-2 py-4 text-xs">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading more…
              </div>
            )}

            {canShowMore && (
              <button
                type="button"
                data-testid="add-friends-show-more"
                onClick={showMore}
                disabled={loading}
                className="rd-msg-btn rd-msg-btn-outline mt-4 w-full text-sm"
              >
                {loading ? 'Loading…' : 'Show more'}
              </button>
            )}
          </>
        )}

        {tab === 'requests' && (
          pendingIntros.length === 0 ? (
            <div className="py-12 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl rd-msg-blush text-[var(--c-crimson)]">
                <Inbox className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="rd-msg-heading mt-4 text-sm font-bold">No pending requests</p>
              <p className="rd-msg-muted mt-1 text-xs">Introductions you send or receive will appear here.</p>
            </div>
          ) : (
            <ul className="space-y-1.5">
              {pendingIntros.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    onClick={onOpenIntroductions}
                    className="rd-msg-focus flex w-full items-center gap-3 rounded-2xl border border-[color:var(--c-border)] px-3 py-2.5 text-left transition hover:bg-[color:var(--c-hover)]"
                  >
                    <Avatar user={{ profileImage: row.recipientProfileImage, displayName: row.recipientName }} size={44} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{row.recipientName}</span>
                      <span className="rd-msg-muted block truncate text-xs">Pending introduction</span>
                    </span>
                    <Clock className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )
        )}

        {tab === 'invite' && (
          <div className="space-y-4">
            <div>
              <p className="rd-msg-heading text-sm font-bold">Invite a friend</p>
              <p className="rd-msg-muted mt-1 text-xs">Share your invite link, or send it by phone or email.</p>
            </div>

            <div className="flex items-center gap-2 rounded-2xl border border-[color:var(--c-border)] p-2">
              <Link2 className="ml-1 h-4 w-4 shrink-0 text-[color:var(--c-muted)]" aria-hidden="true" />
              <input
                readOnly
                value={inviteLink}
                data-testid="add-friends-invite-link"
                aria-label="Invite link"
                className="rd-msg-input min-w-0 flex-1 px-2 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={copyInvite}
                data-testid="add-friends-invite-copy"
                className="rd-msg-btn rd-msg-btn-primary shrink-0 px-3 py-1.5 text-xs"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <a href="sms:?body=Join%20me%20on%20ROAD.rw" className="rd-msg-btn rd-msg-btn-outline w-full text-sm">
                <Phone className="h-4 w-4" aria-hidden="true" /> Invite by phone
              </a>
              <a href="mailto:?subject=Join%20me%20on%20ROAD.rw" className="rd-msg-btn rd-msg-btn-outline w-full text-sm">
                <Mail className="h-4 w-4" aria-hidden="true" /> Invite by email
              </a>
            </div>
          </div>
        )}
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
