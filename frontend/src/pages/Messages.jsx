import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MessageSquare, Phone, Video, Search, Lock, ArrowLeft } from 'lucide-react'
import api from '../api/client'
import useChatSocket from '../hooks/useChatSocket'
import { useAccess } from '../context/AccessContext'
import { useToast } from '../context/ToastContext'
import { useReducedMotion } from '../components/motion'
import useMessageQuota from '../hooks/useMessageQuota'

/**
 * Inbox: every conversation you are part of, newest activity first.
 *
 * This is a list, not a second chat implementation — opening a conversation goes
 * to `/connection?connection=<id>`, which already owns message history, replies,
 * reactions and attachments. What lives here is what the inbox is actually for:
 * finding the thread, seeing what is unread, and starting a call.
 *
 * The call buttons are Gold. They read `can('voice_video')` from the server
 * matrix and open the shared upgrade modal otherwise, so they are never a button
 * that does nothing.
 */
export default function Messages() {
  const toast = useToast()
  const navigate = useNavigate()
  const reducedMotion = useReducedMotion()
  const { can, requireFeature } = useAccess()
  const { quota } = useMessageQuota()

  const socket = useChatSocket()
  const [summaries, setSummaries] = useState([])
  const [profiles, setProfiles] = useState({})
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [nonce, setNonce] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/chat/summary')
      const items = res.data?.summaries || []
      setSummaries(items)

      // Names come from the member records; a failure here must not blank the
      // inbox, so it is tolerated and falls back to the preview alone.
      const missing = [...new Set(items.map((i) => i.otherUserId).filter(Boolean))]
      const entries = await Promise.allSettled(
        missing.map((id) => api.get(`/users/${id}`))
      )
      const next = {}
      entries.forEach((entry, index) => {
        if (entry.status === 'fulfilled') {
          next[missing[index]] = entry.value.data
        }
      })
      setProfiles(next)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    load()
  }, [load, nonce])

  // A new message anywhere bumps the list; the connection page owns the socket,
  // this just keeps the inbox honest while it is open.
  useEffect(
    () =>
      socket.onEvent((event) => {
        if (event?.type === 'message' || event?.type === 'message_read') {
          setNonce((n) => n + 1)
        }
      }),
    [socket]
  )

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return summaries
      .map((item) => {
        const profile = profiles[item.otherUserId]
        const name =
          profile?.displayName ||
          profile?.fullName ||
          profile?.name ||
          `Member ${item.otherUserId ?? '—'}`
        return { ...item, name, profile }
      })
      .filter((item) => {
        if (!needle) return true
        const preview = item.lastMessage?.content || item.lastMessage?.preview || ''
        return item.name.toLowerCase().includes(needle) || preview.toLowerCase().includes(needle)
      })
      .sort((a, b) => {
        const at = new Date(a.lastMessage?.createdAt || 0).getTime()
        const bt = new Date(b.lastMessage?.createdAt || 0).getTime()
        if (bt !== at) return bt - at
        return (b.unread || 0) - (a.unread || 0)
      })
  }, [summaries, profiles, query])

  const totalUnread = useMemo(
    () => summaries.reduce((sum, item) => sum + (item.unread || 0), 0),
    [summaries]
  )

  function startCall(item, kind) {
    // Gold gate. Handled before anything else so a locked call never shows a
    // spinner it cannot finish.
    if (!requireFeature('voice_video', {
      reason: `${kind === 'video' ? 'Video' : 'Voice'} calls are part of Gold and above.`
    })) {
      return
    }
    const phone = item.profile?.phoneNumber || item.profile?.phone
    if (!phone) {
      toast.error('That member has not shared a phone number yet.')
      return
    }
    const target = kind === 'video' ? 'video' : 'call'
    window.location.href = `${target}:${String(phone).replace(/[^\d+]/g, '')}`
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="-ml-1 flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-ink-600 hover:text-slate-900 lg:hidden"
            aria-label="Back"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Messages</h1>
            <p className="mt-1 text-sm text-slate-500">
              {totalUnread > 0 ? `${totalUnread} unread` : 'You are all caught up'}
            </p>
          </div>
        </div>
      </header>

      {!quota.unlimited && quota.limit != null && (
        <div className="mt-4 rounded-xl bg-ink-600 px-4 py-3 text-sm text-slate-600 ring-1 ring-line">
          <span className="font-medium text-slate-900">
            {quota.remaining} of {quota.limit} messages
          </span>{' '}
          left in your 24-hour window.
        </div>
      )}

      <div className="relative mt-5">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your conversations"
          aria-label="Search conversations"
          className="w-full rounded-lg border border-line bg-surface py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
        />
      </div>

      {loading && summaries.length === 0 ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <MessageSquare
            size={22}
            className={reducedMotion ? 'text-slate-300' : 'animate-pulse text-slate-300'}
          />
        </div>
      ) : rows.length === 0 ? (
        <p className="mt-6 rounded-xl bg-surface p-8 text-center text-sm text-slate-500 ring-1 ring-line">
          {query
            ? 'No conversation matches that search.'
            : 'No conversations yet. Say hello to someone on Discover and it will show up here.'}
        </p>
      ) : (
        <ul className="mt-5 divide-y divide-line overflow-hidden rounded-xl bg-surface ring-1 ring-line">
          {rows.map((item) => {
            const last = item.lastMessage
            const preview =
              last?.preview ||
              (last?.attachmentName ? `Sent ${last.attachmentName}` : null) ||
              (last ? last.content : 'No messages yet')
            const unread = item.unread || 0
            return (
              <li key={item.connectionId} className="flex items-center gap-3 px-4 py-3">
                <Link
                  to={`/connection?connection=${item.connectionId}`}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <span className="relative shrink-0">
                    {item.profile?.avatarUrl ? (
                      <img
                        src={item.profile.avatarUrl}
                        alt=""
                        className="h-11 w-11 rounded-full object-cover ring-1 ring-line"
                      />
                    ) : (
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
                        {item.name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    {item.online && (
                      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-surface" />
                    )}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span
                        className={`truncate text-sm ${unread ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'}`}
                      >
                        {item.name}
                      </span>
                      {last?.createdAt && (
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {new Date(last.createdAt).toLocaleDateString()}
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 flex items-center gap-2">
                      <span
                        className={`truncate text-xs ${unread ? 'text-slate-700' : 'text-slate-500'}`}
                      >
                        {preview}
                      </span>
                      {unread > 0 && (
                        <span className="ml-auto shrink-0 rounded-full bg-brand-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          {unread}
                        </span>
                      )}
                    </span>
                  </span>
                </Link>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => startCall(item, 'voice')}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-ink-600 hover:text-slate-900"
                    aria-label={`Call ${item.name}`}
                  >
                    <Phone size={16} className={can('voice_video') ? '' : 'opacity-60'} />
                  </button>
                  <button
                    type="button"
                    onClick={() => startCall(item, 'video')}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-ink-600 hover:text-slate-900"
                    aria-label={`Video call ${item.name}`}
                  >
                    <Video size={16} className={can('voice_video') ? '' : 'opacity-60'} />
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {!can('voice_video') && rows.length > 0 && (
        <p className="mt-4 flex items-center gap-2 text-xs text-slate-500">
          <Lock size={13} /> Calls are part of Gold and above.
        </p>
      )}
    </div>
  )
}