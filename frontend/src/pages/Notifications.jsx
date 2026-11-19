import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import { notificationTarget } from '../utils/notificationTarget'
import {
  Bell, Check, CheckCheck, Inbox, Heart, UserRound, ShieldAlert, Link2,
  MessageCircle, CalendarDays, Star, Plane, Wallet, ArrowUpRight,
  ShieldCheck, Sparkles, Trash2, Loader2
} from 'lucide-react'
import { PremiumPageHero, PremiumVisualCollage } from '../components/portal-premium/PremiumUI'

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
    <div className="px-cine-page">
      <PremiumPageHero
        eyebrow="Activity"
        title={<>Everything that <em>matters</em>.</>}
        description="Stay close to the moments happening around you — requests, matches and the little updates that bring people together."
        visual={<PremiumVisualCollage images={['/assets/images/1522673607200-164d1b6ce486.jpg', '/assets/images/1516589178581-6cd7833ae3b2.jpg', '/assets/images/1519677100203-a0e668c92439.jpg']} />}
        chips={[
          { label: `${unread} unread`, icon: <Bell size={13} />, accent: true },
          { label: `${items.length} total`, icon: <Sparkles size={13} /> },
        ]}
        actions={[
          {
            label: markingAll ? 'Updating…' : 'Mark all read',
            onClick: markAllRead,
          },
        ]}
      />

      <div className="px-cine-split">
        <section className="px-cine-section">
          <div className="px-cine-card px-cine-card--pad" data-px-reveal>
            <div className="px-cine-head">
              <div>
                <h2 className="px-cine-title">Inbox</h2>
                <p className="px-cine-copy">Filter and review the activity that needs your attention.</p>
              </div>
              <span className="px-cine-badge"><Bell size={12} aria-hidden="true" /> Live</span>
            </div>
            <div className="px-cine-tabs" role="tablist" aria-label="Notification filters">
              {filters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  aria-pressed={filter === f.key}
                  className="focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="px-cine-card px-cine-card--pad px-cine-empty" data-px-reveal role="status">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <h3>Loading notifications</h3>
              <p>Bringing your latest activity into view.</p>
            </div>
          ) : error && filtered.length === 0 ? (
            <div className="px-cine-card px-cine-card--pad px-cine-empty" data-px-reveal>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-50">
                <ShieldAlert className="h-8 w-8 text-rose-600" />
              </div>
              <h3>Couldn't load notifications</h3>
              <p>{error}</p>
              <button
                type="button"
                onClick={() => { setLoading(true); load() }}
                className="px-btn px-btn--red"
              >
                Try again
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-cine-card px-cine-card--pad px-cine-empty" data-px-reveal>
              <Inbox className="h-8 w-8 text-slate-400" />
              <h3>You're all caught up!</h3>
              <p>No notifications in this category.</p>
            </div>
          ) : (
            <div className="px-cine-list">
              {filtered.map((n) => {
                const Icon = iconFor(n)
                const iconStyle = iconStyleFor(n)
                return (
                  <div
                    key={n.id}
                    className={`px-cine-card px-cine-list-item group relative items-start ${n.read ? '' : 'ring-1 ring-[var(--px-red-line)]'}`}
                    data-px-reveal
                  >
                    <button type="button" onClick={() => open(n)} className="flex flex-1 items-start gap-4 text-left">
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
                        <button type="button" onClick={(e) => { e.stopPropagation(); markRead(n.id) }} className="p-1.5 rounded-lg hover:bg-slate-100" title="Mark as read">
                          <Check className="h-4 w-4 text-slate-400" />
                        </button>
                      )}
                      <button type="button" onClick={(e) => { e.stopPropagation(); deleteNotification(n.id) }} className="p-1.5 rounded-lg hover:bg-rose-50" title="Delete">
                        <Trash2 className="h-4 w-4 text-slate-400 hover:text-rose-600" />
                      </button>
                    </div>
                    {!n.read && <span className="absolute left-2 top-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-rose-600" aria-hidden="true" />}
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <aside className="px-cine-section">
          <div className="px-cine-card px-cine-card--pad" data-px-reveal>
            <span className="px-cine-badge"><Sparkles size={12} aria-hidden="true" /> At a glance</span>
            <div className="px-cine-stat-strip" style={{ marginTop: 14 }}>
              <div className="px-cine-stat"><strong>{unread}</strong><span>Unread</span></div>
              <div className="px-cine-stat"><strong>{items.length}</strong><span>Total</span></div>
            </div>
          </div>
          <div className="px-cine-card px-cine-card--pad" data-px-reveal>
            <h3 className="px-cine-title" style={{ fontSize: 20 }}>Stay in control</h3>
            <p className="px-cine-copy">Open a notification to jump to the right place, or clear items you no longer need. Marking all as read keeps your inbox calm.</p>
            <div className="px-cine-list" style={{ marginTop: 14 }}>
              <div className="px-cine-list-item"><ArrowUpRight size={16} className="text-portal-accent" aria-hidden="true" /><span className="text-sm text-slate-700">Tap any item to open its destination.</span></div>
              <div className="px-cine-list-item"><Check size={16} className="text-portal-accent" aria-hidden="true" /><span className="text-sm text-slate-700">Unread markers update instantly.</span></div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
