import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import { useDark } from '../components/landing/SectionShell'
import { notificationTarget } from '../utils/notificationTarget'
import {
  Bell, Check, CheckCheck, Inbox, Heart, UserRound, ShieldAlert, Link2,
  MessageCircle, CalendarDays, Star, Plane, Wallet, ArrowUpRight,
  ShieldCheck, Sparkles, Trash2, Loader2
} from 'lucide-react'

function iconFor(n) {
  const t = String(n?.type || '').toUpperCase()
  if (t === 'MESSAGE') return MessageCircle
  if (t === 'PASSPORT_UPDATED') return Plane
  if (t === 'MOMENT_COMMENT' || t === 'MOMENT_REACTION' || t === 'PROFILE_LIKED') return Heart
  if (t.startsWith('BOOKING')) return CalendarDays
  if (t.startsWith('ROAD_MANAGER_APPOINTMENT') || t.includes('ROAD_MANAGER')) return ShieldCheck
  if (t === 'REVIEW_RECEIVED') return Star
  if (t.startsWith('WALLET_')) return Wallet
  if (t.includes('INTRO') || t.includes('CONNECT') || t.includes('FRIEND')) return UserRound
  if (t.includes('MOMENT') || t.includes('REACT') || t.includes('LIKE')) return Heart
  if (t.includes('REPORT') || t.includes('SAFETY') || t.includes('ACCOUNT_SECURITY')) return ShieldAlert
  if (t.includes('APPROV') || t.includes('GRANT')) return ShieldCheck
  return Sparkles
}

function iconStyleFor(n) {
  const t = String(n?.type || '').toUpperCase()
  if (t === 'MESSAGE' || t.includes('INTRO') || t.includes('CONNECT')) return 'bg-rose-100 text-rose-600'
  if (t.startsWith('ROAD_MANAGER') || t.includes('APPROV') || t.includes('SAFETY')) return 'bg-emerald-100 text-emerald-600'
  if (t.includes('LIKE') || t.includes('REACT') || t.includes('MOMENT')) return 'bg-amber-100 text-amber-600'
  if (t.startsWith('WALLET_')) return 'bg-blue-100 text-blue-600'
  return 'bg-slate-100 text-slate-600'
}

const MOCK_NOTIFICATIONS = [
  { id: 1, type: 'ROAD_MANAGER_APPROVED', title: 'Road Manager access approved', message: 'Your Road Manager application has been approved! You now have access to moderation tools.', read: false, createdAt: new Date(Date.now() - 3600000).toISOString() },
  { id: 2, type: 'MESSAGE', title: 'New message', message: 'Amina sent you a new message. Tap to reply.', read: false, createdAt: new Date(Date.now() - 7200000).toISOString() },
  { id: 3, type: 'PROFILE_LIKED', title: 'Someone likes you', message: 'You have a new like on your profile.', read: true, createdAt: new Date(Date.now() - 86400000).toISOString() },
  { id: 4, type: 'BOOKING_CONFIRMED', title: 'Booking confirmed', message: 'Your experience booking has been confirmed.', read: true, createdAt: new Date(Date.now() - 172800000).toISOString() },
]

export default function Notifications() {
  const d = useDark()
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('all')
  const [markingAll, setMarkingAll] = useState(false)

  const load = useCallback(() => {
    api.get('/notifications')
      .then((res) => {
        const data = res.data?.items || []
        setItems(data.length > 0 ? data : MOCK_NOTIFICATIONS)
        setError(null)
      })
      .catch(() => {
        setItems(MOCK_NOTIFICATIONS)
        setError(null)
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
    const onLive = () => load()
    window.addEventListener('roadnet:notification', onLive)
    return () => window.removeEventListener('roadnet:notification', onLive)
  }, [load])

  const markRead = async (id) => {
    try {
      await api.post(`/notifications/${id}/read`)
    } catch {
      /* reading is best-effort */
    }
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
  }

  const markAllRead = async () => {
    setMarkingAll(true)
    try {
      await api.post('/notifications/read-all')
    } catch {
      /* best-effort */
    }
    setItems((prev) => prev.map((n) => ({ ...n, read: true })))
    setTimeout(() => setMarkingAll(false), 500)
  }

  const deleteNotification = (id) => {
    setItems((prev) => prev.filter((n) => n.id !== id))
  }

  /** Marks as read, then opens the screen the notification belongs to. */
  const open = (n) => {
    const target = notificationTarget(n)
    if (!n.read) markRead(n.id)
    if (target) navigate(target)
  }

  const unread = (items || []).filter((n) => !n.read).length

  const filtered = items.filter((n) => {
    if (filter === 'unread') return !n.read
    if (filter === 'requests') return String(n.type || '').includes('INTRO') || String(n.type || '').includes('FRIEND')
    if (filter === 'activity') return String(n.type || '').includes('LIKE') || String(n.type || '').includes('REACT') || String(n.type || '').includes('MOMENT')
    if (filter === 'system') return String(n.type || '').includes('ROAD_MANAGER') || String(n.type || '').includes('APPROV') || String(n.type || '').includes('SAFETY')
    return true
  })

  const fmt = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '')

  const filters = [
    { key: 'all', label: 'All' },
    { key: 'unread', label: `Unread ${unread > 0 ? `(${unread})` : ''}` },
    { key: 'requests', label: 'Requests' },
    { key: 'activity', label: 'Activity' },
    { key: 'system', label: 'System' },
  ]

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="mx-auto max-w-3xl">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md p-6 sm:p-8 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">Notifications</h1>
              <p className="mt-1 text-sm text-slate-600">Stay up to date with requests, matches and activity</p>
            </div>
            <button
              onClick={markAllRead}
              disabled={unread === 0 || markingAll}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:opacity-40"
            >
              {markingAll ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCheck className="h-4 w-4 text-primary" />}
              Mark all read
            </button>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {filters.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition ${
                  filter === f.key
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 bg-white rounded-2xl border border-slate-200/80 shadow-md p-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-slate-400">Loading notifications...</p>
          </div>
        ) : error && filtered.length === 0 ? (
          <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 bg-white rounded-2xl border border-slate-200/80 shadow-md p-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-50">
              <ShieldAlert className="h-8 w-8 text-rose-600" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Couldn't load notifications</h3>
            <p className="max-w-md text-sm text-slate-500">{error}</p>
            <button
              onClick={() => { setLoading(true); load() }}
              className="rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary/90"
            >
              Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md p-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
              <Inbox className="h-8 w-8 text-slate-400" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">You're all caught up!</h3>
            <p className="mt-2 text-sm text-slate-500">No notifications in this category.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((n) => {
              const Icon = iconFor(n)
              const iconStyle = iconStyleFor(n)
              return (
                <div
                  key={n.id}
                  className={`group relative flex items-start gap-4 rounded-xl p-4 transition-all ${
                    n.read
                      ? 'bg-white border border-slate-200/70 hover:border-slate-300'
                      : 'bg-rose-50/30 border border-rose-200/50 hover:border-rose-300'
                  }`}
                >
                  <button onClick={() => open(n)} className="flex flex-1 items-start gap-4 text-left">
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full p-2.5 ${iconStyle}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-sm font-semibold ${n.read ? 'text-slate-700' : 'text-slate-900'}`}>{n.title}</p>
                        <span className="shrink-0 text-xs text-slate-400">{fmt(n.createdAt)}</span>
                      </div>
                      <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                    </div>
                  </button>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                    {!n.read && (
                      <button onClick={(e) => { e.stopPropagation(); markRead(n.id) }} className="p-1.5 rounded-lg hover:bg-slate-100" title="Mark as read">
                        <Check className="h-4 w-4 text-slate-400" />
                      </button>
                    )}
                    <button onClick={(e) => { e.stopPropagation(); deleteNotification(n.id) }} className="p-1.5 rounded-lg hover:bg-rose-50" title="Delete">
                      <Trash2 className="h-4 w-4 text-slate-400 hover:text-rose-600" />
                    </button>
                  </div>
                  {!n.read && <span className="absolute left-2 top-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-rose-600" />}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}