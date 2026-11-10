import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Search, Mic, Paperclip, Image as ImageIcon, Film, ShieldCheck, Trash2,
  Users, UserPlus, Clock, X, MoreHorizontal, BellOff, Bell, Flag, ShieldOff, Check,
} from 'lucide-react'
import Avatar from './Avatar'
import VerificationTick from '../VerificationTick'
import { ConversationListSkeleton } from './Skeletons'
import { previewOf, fmtListTime } from './helpers'

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'requests', label: 'Requests' },
]

const TAB_STORAGE_KEY = 'portal.chat.listTab'
const MUTE_STORAGE_KEY = 'portal.chat.muted'
const PAGE_SIZE = 8

function readTab() {
  try {
    const v = localStorage.getItem(TAB_STORAGE_KEY)
    return FILTERS.some((f) => f.key === v) ? v : 'all'
  } catch {
    return 'all'
  }
}

function readMuted() {
  try {
    const raw = JSON.parse(localStorage.getItem(MUTE_STORAGE_KEY) || '[]')
    return new Set(Array.isArray(raw) ? raw : [])
  } catch {
    return new Set()
  }
}

function PreviewIcon({ kind }) {
  const map = {
    voice: Mic,
    file: Paperclip,
    image: ImageIcon,
    video: Film,
    protected: ShieldCheck,
    deleted: Trash2,
  }
  const Icon = map[kind]
  if (!Icon) return null
  return <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
}

/**
 * Column A — every conversation, newest activity first.
 *
 * Client-side search is debounced, the three chips filter in place, and the
 * request queue lives behind its own chip so the main list stays purely
 * "people you can already chat with". Each row exposes a hover/focus menu with
 * only the actions the data supports (mute / mark-unread are local; report and
 * block hand off to the existing safety flow).
 */
export default function ConversationList({
  connections,
  summaries,
  unreadMap,
  typingMap,
  recordingMap,
  onlineUsers,
  activeId,
  loading,
  myId,
  pendingIntros = [],
  onSelect,
  onAddFriends,
  onFindPeople,
  onOpenIntroductions,
  onReportUser,
  onBlockUser,
}) {
  const [filter, setFilter] = useState(readTab)
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [mutedSet, setMutedSet] = useState(readMuted)
  const [manualUnread, setManualUnread] = useState(() => new Set())
  const [menuFor, setMenuFor] = useState(null)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const menuRef = useRef(null)
  const rowRefs = useRef([])

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim().toLowerCase()), 200)
    return () => clearTimeout(t)
  }, [query])

  useEffect(() => {
    try { localStorage.setItem(TAB_STORAGE_KEY, filter) } catch { /* storage unavailable */ }
  }, [filter])

  useEffect(() => {
    try { localStorage.setItem(MUTE_STORAGE_KEY, JSON.stringify([...mutedSet])) } catch { /* storage unavailable */ }
  }, [mutedSet])

  useEffect(() => {
    if (!menuFor) return
    const close = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuFor(null) }
    const onKey = (e) => { if (e.key === 'Escape') setMenuFor(null) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuFor])

  const rows = useMemo(() => {
    const list = (connections || []).map((conn) => {
      const summary = summaries[conn.connectionId]
      const last = summary?.lastMessage
      const other = conn.otherUser || {}
      const name = other.displayName || other.fullName || other.username || 'Member'
      const online = onlineUsers?.[other.id] === true ? true : !!summary?.online
      const mine = !!last && (last.senderId === myId || last.mine === true)
      return {
        conn,
        other,
        name,
        online,
        last,
        mine,
        preview: previewOf(last),
        unread: unreadMap[conn.connectionId] || 0,
        manualUnread: manualUnread.has(conn.connectionId),
        muted: mutedSet.has(conn.connectionId),
        typing: !!typingMap[conn.connectionId],
        recording: !!recordingMap[conn.connectionId],
      }
    })
    const filtered = list.filter((row) => {
      if (filter === 'unread' && row.unread <= 0 && !row.manualUnread) return false
      if (debounced) {
        const hay = `${row.name} ${row.preview.text}`.toLowerCase()
        if (!hay.includes(debounced)) return false
      }
      return true
    })
    filtered.sort((a, b) => {
      const at = new Date(a.last?.createdAt || 0).getTime()
      const bt = new Date(b.last?.createdAt || 0).getTime()
      return bt - at
    })
    return filtered
  }, [connections, summaries, unreadMap, typingMap, recordingMap, onlineUsers, filter, debounced, myId, manualUnread, mutedSet])

  const totalUnread = useMemo(
    () => Object.values(unreadMap || {}).reduce((sum, n) => sum + (n || 0), 0),
    [unreadMap],
  )

  const toggleMute = useCallback((id) => {
    setMutedSet((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
    setMenuFor(null)
  }, [])

  const markUnread = useCallback((id) => {
    setManualUnread((prev) => new Set(prev).add(id))
    setMenuFor(null)
  }, [])

  const onRowKeyDown = (e, index) => {
    const n = rows.length
    if (e.key === 'ArrowDown') { e.preventDefault(); rowRefs.current[(index + 1) % n]?.focus() }
    else if (e.key === 'ArrowUp') { e.preventDefault(); rowRefs.current[(index - 1 + n) % n]?.focus() }
    else if (e.key === 'Home') { e.preventDefault(); rowRefs.current[0]?.focus() }
    else if (e.key === 'End') { e.preventDefault(); rowRefs.current[n - 1]?.focus() }
  }

  const showRequests = filter === 'requests'
  const isEmpty = (connections || []).length === 0 && pendingIntros.length === 0

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-[color:var(--c-border)] px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="rd-msg-heading text-lg font-bold">
            Connections <span className="rd-msg-muted text-sm font-semibold">· {(connections || []).length}</span>
          </h2>
          {totalUnread > 0 && (
            <span data-testid="unread-badge" aria-label={`${totalUnread} unread`} className="rounded-full px-2 py-0.5 text-[11px] font-bold text-white" style={{ background: 'var(--c-crimson)' }}>
              {totalUnread}
            </span>
          )}
        </div>

        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--c-muted)]" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                if (query) setQuery('')
                else e.currentTarget.blur()
              }
            }}
            placeholder="Search conversations"
            aria-label="Search conversations"
            className="rd-msg-input rd-msg-focus w-full py-2.5 pl-10 pr-9 text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[color:var(--c-muted)] hover:bg-[color:var(--c-hover)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              aria-pressed={filter === f.key}
              className={`rd-msg-chip rd-msg-focus px-3 py-1.5 text-xs font-semibold ${filter === f.key ? 'rd-msg-chip-active' : ''}`}
            >
              {f.label}
              {f.key === 'requests' && pendingIntros.length > 0 && (
                <span className="ml-1.5 rounded-full px-1.5 text-[10px] font-bold text-white" style={{ background: 'var(--c-amber)' }}>
                  {pendingIntros.length}
                </span>
              )}
              {f.key === 'unread' && totalUnread > 0 && (
                <span className="ml-1.5 rounded-full px-1.5 text-[10px] font-bold text-white" style={{ background: 'var(--c-crimson)' }}>
                  {totalUnread}
                </span>
              )}
            </button>
          ))}
          <button
            type="button"
            onClick={onAddFriends}
            className="rd-msg-chip rd-msg-focus px-3 py-1.5 text-xs font-semibold border border-[color:var(--c-border)] hover:bg-[color:var(--c-hover)]"
          >
            <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="ml-1">Add People</span>
          </button>
        </div>
      </div>

        <div data-testid="conversation-scroll" className="rd-msg-scroll no-scrollbar min-h-0 flex-1 overflow-y-auto px-2 py-2">
        {loading ? (
          <ConversationListSkeleton />
        ) : showRequests ? (
          pendingIntros.length === 0 ? (
            <p className="rd-msg-muted px-4 py-10 text-center text-sm">No new requests.</p>
          ) : (
            pendingIntros.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={onOpenIntroductions}
                className="rd-msg-focus flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left rd-msg-hover"
              >
                <Avatar user={{ profileImage: row.recipientProfileImage, displayName: row.recipientName }} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{row.recipientName}</span>
                  <span className="rd-msg-muted block truncate text-xs">Pending introduction</span>
                </span>
                <Clock className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
              </button>
            ))
          )
        ) : isEmpty ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-3xl rd-msg-blush text-[var(--c-crimson)]">
              <Users className="h-7 w-7" aria-hidden="true" />
            </span>
            <p className="rd-msg-heading mt-4 text-base font-bold">No conversations yet.</p>
            <p className="rd-msg-muted mt-1 text-xs leading-snug">Say hello to someone new.</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <button type="button" onClick={onFindPeople} className="rd-msg-btn rd-msg-btn-primary px-4 text-sm">
                Find people
              </button>
              <button type="button" onClick={onAddFriends} className="rd-msg-btn rd-msg-btn-outline px-4 text-sm">
                <UserPlus className="h-4 w-4" aria-hidden="true" /> Add friends
              </button>
            </div>
          </div>
        ) : rows.length === 0 ? (
          <p className="rd-msg-muted px-4 py-10 text-center text-sm">
            {filter === 'unread' ? "You're all caught up." : 'No conversations match that search.'}
          </p>
        ) : (
          <>
            <ul className="space-y-0.5" role="list">
            {rows.slice(0, visibleCount).map((row, index) => {
              const isActive = activeId === row.conn.connectionId
              const status = row.recording
                ? 'Recording voice…'
                : row.typing
                  ? 'Typing…'
                  : row.preview.text
              const showTyping = row.typing || row.recording
              return (
                <li key={row.conn.connectionId} className="group relative">
                  <button
                    type="button"
                    ref={(el) => { rowRefs.current[index] = el }}
                    onClick={() => onSelect(row.conn)}
                    onKeyDown={(e) => onRowKeyDown(e, index)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`rd-msg-focus flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition ${
                      isActive ? 'rd-msg-conv-active' : 'rd-msg-hover'
                    }`}
                  >
                    <Avatar user={row.other} size={48} online={row.online} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-1">
                          <span className="rd-msg-heading truncate text-sm font-bold">
                            {row.name}
                          </span>
                          <VerificationTick user={row.other} />
                        </span>
                        {row.last?.createdAt && (
                          <span className="shrink-0 text-[11px] text-[color:var(--c-muted)] transition-opacity group-hover:opacity-0 group-focus-within:opacity-0">
                            {fmtListTime(row.last.createdAt)}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2">
                        <span
                          className={`flex min-w-0 items-center gap-1.5 truncate text-[13px] ${
                            showTyping ? 'font-medium text-[color:var(--c-crimson)]' : 'text-[color:var(--c-ink)]'
                          }`}
                        >
                          {!showTyping && <PreviewIcon kind={row.preview.kind} />}
                          <span className="truncate">
                            {showTyping ? status : `${row.mine ? 'You: ' : ''}${row.preview.text}`}
                          </span>
                        </span>
                        {row.unread > 0 && (
                          <span
                            className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-bold text-white"
                            style={{ background: 'var(--c-crimson)' }}
                          >
                            {row.unread}
                          </span>
                        )}
                        {row.manualUnread && row.unread === 0 && (
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: 'var(--c-crimson)' }} aria-label="Marked unread" />
                        )}
                        {row.muted && (
                          <BellOff className="h-3.5 w-3.5 shrink-0 text-[color:var(--c-muted)]" aria-label="Muted" />
                        )}
                      </span>
                    </span>
                  </button>

                  <div
                    ref={menuFor === row.conn.connectionId ? menuRef : null}
                    className="absolute right-2 top-2.5 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 opacity-0 [@media(pointer:coarse)]:opacity-100"
                  >
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setMenuFor((v) => (v === row.conn.connectionId ? null : row.conn.connectionId)) }}
                      aria-label={`Conversation actions for ${row.name}`}
                      aria-haspopup="menu"
                      aria-expanded={menuFor === row.conn.connectionId}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[color:var(--c-muted)] hover:bg-[color:var(--c-hover)]"
                    >
                      <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                    </button>
                    {menuFor === row.conn.connectionId && (
                      <div
                        role="menu"
                        className="rd-msg-pop absolute right-0 top-full z-30 mt-1 w-44 overflow-hidden rounded-xl border border-[color:var(--c-border)] rd-msg-card py-1 text-left shadow-lg"
                      >
                        <button role="menuitem" type="button" onClick={() => toggleMute(row.conn.connectionId)} className="rd-msg-focus flex w-full items-center gap-2 px-3 py-2 text-xs hover:bg-[color:var(--c-hover)]">
                          {row.muted ? <Bell className="h-3.5 w-3.5" aria-hidden="true" /> : <BellOff className="h-3.5 w-3.5" aria-hidden="true" />}
                          {row.muted ? 'Unmute' : 'Mute'}
                        </button>
                        <button role="menuitem" type="button" onClick={() => markUnread(row.conn.connectionId)} className="rd-msg-focus flex w-full items-center gap-2 px-3 py-2 text-xs hover:bg-[color:var(--c-hover)]">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" /> Mark as unread
                        </button>
                        <div className="my-1 h-px bg-[color:var(--c-border)]" />
                        <button role="menuitem" type="button" onClick={() => { setMenuFor(null); onReportUser?.(row.other) }} className="rd-msg-focus flex w-full items-center gap-2 px-3 py-2 text-xs hover:bg-[color:var(--c-hover)]">
                          <Flag className="h-3.5 w-3.5" aria-hidden="true" /> Report
                        </button>
                        <button role="menuitem" type="button" onClick={() => { setMenuFor(null); onBlockUser?.(row.other) }} className="rd-msg-focus flex w-full items-center gap-2 px-3 py-2 text-xs hover:bg-[color:var(--c-hover)]">
                          <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" /> Block
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
          {rows.length > visibleCount && (
            <div className="px-2 pt-2">
              <button
                type="button"
                data-testid="conversation-show-more"
                onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                className="rd-msg-btn rd-msg-btn-outline w-full text-sm"
              >
                Show more
              </button>
            </div>
          )}
          </>
        )}
      </div>
    </div>
  )
}
