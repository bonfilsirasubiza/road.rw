import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, MessageCircle, Heart, Gift, ShieldCheck, Sparkles } from 'lucide-react'
import Popover from './Popover'
import IconButton from './IconButton'
import { shellApi } from '../../services/shellApi'
import { relativeTime } from '../../utils/relativeTime'

const TYPE_ICONS = {
  MESSAGE: MessageCircle,
  MATCH: Heart,
  INTRO: Heart,
  REWARD: Gift,
  SAFETY: ShieldCheck,
}

function iconFor(type) {
  return TYPE_ICONS[type] || Bell
}

/**
 * Bell + notifications popover. Real data: GET /api/notifications (latest 5),
 * POST /api/notifications/{id}/read and /read-all. Lazy: the list is only
 * fetched when the popover opens.
 */
export default function NotificationsBell({
  count = 0,
  dark = false,
  viewAllPath = '/notifications',
  onChange,
}) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('idle')
  const [items, setItems] = useState([])
  const [reloadKey, setReloadKey] = useState(0)
  const btnRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    let active = true
    setStatus('loading')
    shellApi
      .notifications(5)
      .then((data) => {
        if (!active) return
        setItems(Array.isArray(data?.items) ? data.items : [])
        setStatus('ready')
      })
      .catch(() => {
        if (active) setStatus('error')
      })
    return () => {
      active = false
    }
  }, [open, reloadKey])

  const markAll = () => {
    shellApi
      .markAllRead()
      .then(() => {
        setItems((xs) => xs.map((x) => ({ ...x, read: true })))
        onChange?.(0)
      })
      .catch(() => {})
  }

  const openItem = (n) => {
    setOpen(false)
    if (!n.read) {
      shellApi
        .markRead(n.id)
        .then(() => onChange?.(Math.max(0, count - 1)))
        .catch(() => {})
    }
    navigate(n.actionUrl || viewAllPath)
  }

  const label = count > 0 ? `Notifications — ${count} unread` : 'Notifications'

  return (
    <>
      <IconButton
        ref={btnRef}
        label={label}
        badge={count}
        dark={dark}
        onClick={() => setOpen((o) => !o)}
        expanded={open}
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
      </IconButton>

      <Popover
        open={open}
        onClose={() => setOpen(false)}
        anchorRef={btnRef}
        align="end"
        width={340}
        role="dialog"
        ariaLabel="Notifications"
        className="p-2"
      >
        <div className="flex items-center justify-between px-2 pb-2">
          <p className={`text-sm font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>Notifications</p>
          {items.some((n) => !n.read) && (
            <button
              type="button"
              onClick={markAll}
              className="rounded-md px-2 py-1 text-xs font-semibold text-portal-accent transition hover:bg-portal-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info-500"
            >
              Mark all as read
            </button>
          )}
        </div>

        {status === 'loading' && (
          <div className="space-y-1" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 rounded-lg px-2 py-2">
                <span className="h-8 w-8 shrink-0 animate-skeleton rounded-full bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 bg-[length:200%_100%]" />
                <span className="h-3 w-2/3 animate-skeleton rounded-full bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 bg-[length:200%_100%]" />
              </div>
            ))}
          </div>
        )}

        {status === 'error' && (
          <div className="px-2 py-3 text-sm">
            <p className={dark ? 'text-shell-text' : 'text-slate-600'}>
              That didn&rsquo;t work. Check your connection and try again.
            </p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="mt-2 rounded-lg border border-portal-accent/40 px-2.5 py-1 text-xs font-semibold text-portal-accent transition hover:bg-portal-accent/10"
            >
              Retry
            </button>
          </div>
        )}

        {status === 'ready' && items.length === 0 && (
          <p className={`px-2 py-6 text-center text-sm ${dark ? 'text-shell-muted' : 'text-slate-500'}`}>
            You&rsquo;re all caught up
          </p>
        )}

        {status === 'ready' && items.length > 0 && (
          <ul className="space-y-0.5">
            {items.map((n) => {
              const Icon = iconFor(n.type)
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => openItem(n)}
                    className={`flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info-500 ${
                      dark ? 'hover:bg-white/10' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${dark ? 'bg-white/10 text-shell-text' : 'bg-slate-100 text-slate-500'}`}>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-sm font-medium ${dark ? 'text-white' : 'text-slate-800'}`}>
                        {n.title || 'Notification'}
                      </span>
                      {n.message && (
                        <span className={`block truncate text-xs ${dark ? 'text-shell-muted' : 'text-slate-500'}`}>
                          {n.message}
                        </span>
                      )}
                      <span className={`mt-0.5 block text-[11px] ${dark ? 'text-shell-muted' : 'text-slate-400'}`}>
                        {relativeTime(n.createdAt)}
                      </span>
                    </span>
                    {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-portal-accent" aria-label="Unread" />}
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        <div className={`mt-1 border-t pt-1 ${dark ? 'border-white/10' : 'border-slate-100'}`}>
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              navigate(viewAllPath)
            }}
            className="flex w-full items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold text-info-500 transition hover:bg-info-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info-500"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> View all
          </button>
        </div>
      </Popover>
    </>
  )
}
