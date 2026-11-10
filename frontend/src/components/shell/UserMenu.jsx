import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, User, SlidersHorizontal, Settings, ShieldCheck, Gift } from 'lucide-react'
import Popover from './Popover'

export function initials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function Avatar({ user, dark }) {
  const [broken, setBroken] = useState(false)
  const name = user?.displayName || user?.username || ''
  if (user?.profileImage && !broken) {
    return (
      <img
        src={user.profileImage}
        alt=""
        onError={() => setBroken(true)}
        className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-slate-200 dark:ring-white/15"
      />
    )
  }
  return (
    <span
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ring-2 ${
        dark ? 'bg-white/10 text-white ring-white/15' : 'bg-slate-100 text-slate-600 ring-slate-200'
      }`}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}

/**
 * Top-bar user block + account menu. Keyboard: ArrowUp/Down/Home/End move,
 * Esc closes (via Popover), Enter activates. No private data (email/phone) is
 * shown here.
 */
export default function UserMenu({ user, dark = false, onLogout }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const btnRef = useRef(null)
  const itemRefs = useRef([])

  const menu = [
    { label: 'My Profile', Icon: User, to: '/profile' },
    { label: 'Rewards & Wallet', Icon: Gift, to: '/rewards' },
    { label: 'Match Preferences', Icon: SlidersHorizontal, to: '/preferences' },
    { label: 'Settings', Icon: Settings, to: '/settings' },
    { label: 'Safety Center', Icon: ShieldCheck, to: '/safety' },
  ]

  const entries = [...menu, { label: 'Sign Out', Icon: LogOut, action: 'logout' }]

  useEffect(() => {
    if (!open) return
    itemRefs.current[active]?.focus()
  }, [open, active])

  const onMenuKeyDown = (e) => {
    const n = entries.length
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (i + 1) % n)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (i - 1 + n) % n)
    } else if (e.key === 'Home') {
      e.preventDefault()
      setActive(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setActive(n - 1)
    }
  }

  const activate = (entry) => {
    setOpen(false)
    if (entry.action === 'logout') onLogout?.()
    else if (entry.to) navigate(entry.to)
  }

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className={`flex items-center rounded-full p-0.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
          dark ? 'hover:bg-white/10' : 'hover:bg-slate-100'
        }`}
      >
        <Avatar user={user} dark={dark} />
      </button>

      <Popover
        open={open}
        onClose={() => setOpen(false)}
        anchorRef={btnRef}
        align="end"
        width={256}
        role="menu"
        ariaLabel="Account"
        className="p-1.5"
      >
        <div onKeyDown={onMenuKeyDown}>
          {menu.map((entry, i) => (
            <button
              key={entry.label}
              ref={(el) => {
                itemRefs.current[i] = el
              }}
              type="button"
              role="menuitem"
              onClick={() => activate(entry)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition focus-visible:outline-none focus-visible:bg-slate-100 dark:focus-visible:bg-white/10 ${
                dark ? 'text-shell-text hover:bg-white/10 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <entry.Icon size={16} aria-hidden="true" /> {entry.label}
            </button>
          ))}
          <div className={`my-1 h-px ${dark ? 'bg-white/10' : 'bg-slate-100'}`} />
          <button
            ref={(el) => {
              itemRefs.current[menu.length] = el
            }}
            type="button"
            role="menuitem"
            onClick={() => activate(entries[entries.length - 1])}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-portal-accent transition hover:bg-portal-accent/10 focus-visible:outline-none focus-visible:bg-portal-accent/10`}
          >
            <LogOut size={16} aria-hidden="true" /> Sign Out
          </button>
        </div>
      </Popover>
    </>
  )
}
