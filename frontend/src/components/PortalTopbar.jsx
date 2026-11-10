import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  Camera,
  ChevronDown,
  LogOut,
  Mail,
  Menu,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Search,
  Settings,
  Sun,
  UserRound,
  X,
} from 'lucide-react'
import useClickOutside from '../hooks/useClickOutside'
import RoadNetLogoSvg from './RoadNetLogoSvg'
import roadnetLogo from '../assets/logo.png'
import AnnouncementMarquee from './AnnouncementMarquee'
import ShellIconButton from './shell/IconButton'
import SearchBox from './ui/SearchBox'
import NotificationsBell from './shell/NotificationsBell'
import UserMenu from './shell/UserMenu'
import PhotoUploadModal from './PhotoUploadModal'
import api from '../api/client'

const REDUCED_MOTION =
  typeof window !== 'undefined'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false

function useReducedMotion() {
  const [reduced, setReduced] = useState(REDUCED_MOTION)
  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handler = (e) => setReduced(e.matches)
    mql.addEventListener('change', handler)
    return () => mql.removeEventListener('change', handler)
  }, [])
  return reduced
}

function AvatarButton({ user, dark, className = 'h-9 w-9', onClick }) {
  const [broken, setBroken] = useState(false)
  const displayName = user?.displayName || user?.username
  const ringCls = dark ? 'ring-white/15' : 'ring-slate-200'

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={user?.displayName || user?.username ? `Profile photo of ${user.displayName || user.username}` : 'Upload profile photo'}
      className={`relative flex shrink-0 items-center justify-center rounded-full ring-2 ${ringCls} transition hover:scale-105 ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {user?.profileImage && !broken ? (
        <img
          src={user.profileImage}
          alt={displayName || 'User'}
          onError={() => setBroken(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className={`flex h-full w-full items-center justify-center rounded-full ${dark ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-500'}`}>
          <UserRound className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
        </span>
      )}
      <span className="absolute -right-1 -bottom-1 h-5 w-5 rounded-full bg-white shadow-sm flex items-center justify-center">
        <Camera size={12} className="text-[#E11D2E]" />
      </span>
    </button>
  )
}

function IconButton({ label, onClick, badge = 0, dark, className = '', children }) {
  const base = dark
    ? 'text-[#9CA3AF] hover:bg-white/10 hover:text-white'
    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent ${base} ${className}`}
    >
      {children}
      {badge > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-portal-accent px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white dark:ring-night-800">
          {badge > 9 ? '9+' : badge}
        </span>
      )}
    </button>
  )
}

function AccountDropdown({ user, dark, onLogout, profilePath, settingsPath, onPhotoUpload }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useClickOutside(ref, () => setOpen(false), open)

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const displayName = user?.displayName || user?.username || 'Member'
  const contact = user?.email || (user?.username ? `@${user.username}` : '')

  const go = (path) => {
    if (!path) return
    setOpen(false)
    navigate(path)
  }

  const mutedCls = dark ? 'text-[#9CA3AF]' : 'text-slate-500'
  const menuCls = dark
    ? 'border border-white/10 bg-night-800 shadow-xl shadow-black/40'
    : 'border border-slate-200 bg-white shadow-xl shadow-slate-200/50'
  const itemCls = dark
    ? 'text-[#9CA3AF] hover:bg-white/10 hover:text-white'
    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'

  return (
    <div className="relative" ref={ref}>
      <div className="flex items-center gap-2">
        <AvatarButton user={user} dark={dark} onClick={onPhotoUpload} />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-haspopup="menu"
          className={`flex items-center gap-2.5 rounded-xl border p-1 pr-2.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent ${
            dark
              ? 'border-white/15 bg-white/10 hover:border-white/25'
              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
          }`}
        >
          <span className="hidden min-w-0 text-left sm:block">
            <span
              className={`block truncate text-[13px] font-semibold leading-snug ${
                dark ? 'text-white' : 'text-slate-900'
              }`}
            >
              {displayName}
            </span>
            {contact && <span className={`block truncate text-[10px] leading-snug tracking-wide ${mutedCls}`}>
              {contact}
            </span>}
          </span>
          <ChevronDown
            size={15}
            className={`shrink-0 transition-transform duration-200 ${
              open ? 'rotate-180' : ''
            } ${mutedCls}`}
          />
        </button>
      </div>

      {open && (
        <div
          className={`absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl p-1.5 ${menuCls}`}
          role="menu"
          aria-orientation="vertical"
        >
          <div
            className={`mb-1 flex items-center gap-3 border-b px-3 py-2.5 ${
              dark ? 'border-white/10' : 'border-slate-100'
            }`}
          >
            <AvatarButton user={user} dark={dark} />
            <div className="min-w-0">
              <p className={`truncate text-sm font-semibold ${dark ? 'text-white' : 'text-slate-900'}`}>
                {displayName}
              </p>
              {contact && <p className={`truncate text-xs ${mutedCls}`}>{contact}</p>}
            </div>
          </div>

          {profilePath && (
            <button
              type="button"
              role="menuitem"
              onClick={() => go(profilePath)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${itemCls}`}
            >
              <UserRound size={16} /> My Profile
            </button>
          )}

          {settingsPath && (
            <button
              type="button"
              role="menuitem"
              onClick={() => go(settingsPath)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${itemCls}`}
            >
              <Settings size={16} /> Settings
            </button>
          )}

          <div className={`my-1 h-px ${dark ? 'bg-white/10' : 'bg-slate-100'}`} />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onLogout?.()
            }}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${
              dark
                ? 'text-red-400 hover:bg-white/10 hover:text-red-300'
                : 'text-red-600 hover:bg-red-50 hover:text-red-700'
            }`}
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      )}
    </div>
  )
}

function SearchBar({ dark, onSearch, searchPlaceholder = 'Search...' }) {
  const [value, setValue] = useState('')
  const inputRef = useRef(null)

  const handleSubmit = (e) => {
    e.preventDefault()
    onSearch?.(value)
  }

  const handleClear = () => {
    setValue('')
    inputRef.current?.focus()
  }

  return (
    <form onSubmit={handleSubmit} className="relative w-full">
      <Search
        className={`absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
          dark ? 'text-[#9CA3AF]' : 'text-slate-400'
        }`}
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={searchPlaceholder}
        aria-label={searchPlaceholder}
        className={`w-full rounded-xl border py-1.5 pl-9 pr-8 text-sm transition outline-none focus-visible:ring-2 focus-visible:ring-portal-accent ${
          dark
            ? 'border-white/10 bg-white/5 text-white placeholder-white/30 focus:border-white/25 focus:bg-white/10'
            : 'border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:border-primary/30 focus:bg-white focus:shadow-sm'
        }`}
      />
      {value && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className={`absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 ${
            dark ? 'text-white/40 hover:text-white' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </form>
  )
}

export default function PortalTopbar({
  onMenuToggle,
  title = 'ROAD.rw',
  subtitle = '',
  user,
  onLogout,
  theme,
  toggleTheme,
  unread = 0,
  unreadMsgs = 0,
  profilePath = '/profile',
  settingsPath = '/settings',
  notificationsPath = '/notifications',
  messagesPath = '/connection',
  variant = 'default',
  announcements = [],
  onSearch,
  searchPlaceholder = 'Search...',
  searchItems = [],
  scrolled = false,
  liveSearch = false,
  notificationsPopover = false,
  onUnreadChange,
  railOpen = true,
  onToggleRail,
}) {
  const navigate = useNavigate()
  const dark = theme === 'dark'
  const isPanel = variant === 'panel'
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [photoModalOpen, setPhotoModalOpen] = useState(false)
  const reducedMotion = useReducedMotion()

  const bellLabel = unread > 0 ? `Notifications — ${unread} unread` : 'Notifications'
  const messagesLabel = unreadMsgs > 0 ? `Messages — ${unreadMsgs} unread` : 'Messages'

  const handleSavePhoto = useCallback(async (photoFile) => {
    try {
      const fd = new FormData()
      fd.append('file', photoFile)
      const res = await api.post('/me/profile-image', fd)
      const url = res.data?.url || res.data?.profileImageUrl || res.data?.imageUrl
      if (url) {
        window.dispatchEvent(
          new CustomEvent('roadnet:photo-updated', { detail: { profileImage: url } }),
        )
      }
    } catch {
      /* upload errors handled by API layer */
    } finally {
      setPhotoModalOpen(false)
    }
  }, [])

  const dividerCls = dark ? 'bg-white/10' : 'bg-slate-200'
  const plainBtnCls = dark
    ? 'border border-white/15 bg-white/10 text-white/80 hover:text-white'
    : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:border-slate-300'

  const actions = (
    <div className="ml-auto flex shrink-0 items-center gap-1.5">
      {(onSearch || searchItems.length > 0) && (
        <IconButton
          dark={dark}
          label="Search"
          className="sm:hidden"
          onClick={() => setMobileSearchOpen((o) => !o)}
        >
          <Search className="h-5 w-5" />
        </IconButton>
      )}

      {notificationsPath && (
        <IconButton
          dark={dark}
          label={bellLabel}
          badge={unread}
          onClick={() => navigate(notificationsPath)}
        >
          <Bell className="h-5 w-5" />
        </IconButton>
      )}

      {isPanel && messagesPath && (
        <IconButton
          dark={dark}
          label={messagesLabel}
          badge={unreadMsgs}
          onClick={() => navigate(messagesPath)}
        >
          <Mail className="h-5 w-5" />
        </IconButton>
      )}

      {onToggleRail && (
        <IconButton
          dark={dark}
          label={railOpen ? 'Hide right panel' : 'Show right panel'}
          onClick={onToggleRail}
        >
          {railOpen ? <PanelRightClose className="h-5 w-5" /> : <PanelRightOpen className="h-5 w-5" />}
        </IconButton>
      )}

      {toggleTheme && (
        <IconButton
          dark={dark}
          label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={toggleTheme}
        >
          {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </IconButton>
      )}

      <span className={`mx-1 hidden h-6 w-px sm:block ${dividerCls}`} />

      <AccountDropdown
        user={user}
        dark={dark}
        onLogout={onLogout}
        profilePath={profilePath}
        settingsPath={settingsPath}
        onPhotoUpload={() => setPhotoModalOpen(true)}
      />
    </div>
  )

  if (isPanel) {
    const shadowCls = scrolled ? 'shadow-md' : 'shadow-sm'

    return (
      <header
        className={`rd-glass-bar relative z-30 flex w-full shrink-0 flex-col rounded-2xl border transition-shadow duration-300 ${shadowCls}`}
      >
        <div
          className="pointer-events-none absolute inset-0 rounded-2xl opacity-70"
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(90% 140% at 0% 0%, rgba(217, 38, 56,0.12) 0%, rgba(217, 38, 56,0) 58%)',
          }}
        />
        <div className="relative flex h-16 w-full min-w-0 items-center gap-3 px-3 sm:px-4">
          {onMenuToggle && (
            <button
              type="button"
              onClick={onMenuToggle}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info-500 focus-visible:ring-offset-2 lg:hidden ${plainBtnCls}`}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
          )}

          {/* Search: inline field on tablet+, icon-triggered sheet on phones. */}
          {liveSearch && (
            <div className="relative hidden min-w-0 max-w-[400px] flex-1 sm:block">
              <SearchBox
                global
                size="sm"
                placeholder="Search people, activities, events…"
                onSubmit={(q) => navigate(`/search?q=${encodeURIComponent(q)}`)}
                onCreateMoment={() => navigate('/moments')}
                onAddFriend={() => navigate('/matches')}
              />
            </div>
          )}
          {liveSearch && (
            <ShellIconButton
              label="Search"
              dark={dark}
              className="sm:hidden"
              expanded={mobileSearchOpen}
              onClick={() => setMobileSearchOpen((o) => !o)}
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </ShellIconButton>
          )}

          <div className="ml-auto flex shrink-0 items-center gap-2">
            {notificationsPath &&
              (notificationsPopover ? (
                <NotificationsBell
                  count={unread}
                  dark={dark}
                  viewAllPath={notificationsPath}
                  onChange={onUnreadChange}
                />
              ) : (
                <ShellIconButton
                  label={bellLabel}
                  badge={unread}
                  dark={dark}
                  onClick={() => navigate(notificationsPath)}
                >
                  <Bell className="h-5 w-5" aria-hidden="true" />
                </ShellIconButton>
              ))}

            {messagesPath && (
              <ShellIconButton
                label={messagesLabel}
                badge={unreadMsgs}
                dark={dark}
                onClick={() => navigate(messagesPath)}
              >
                <Mail className="h-5 w-5" aria-hidden="true" />
              </ShellIconButton>
            )}

            {onToggleRail && (
              <ShellIconButton
                label={railOpen ? 'Hide right panel' : 'Show right panel'}
                dark={dark}
                pressed={railOpen}
                onClick={onToggleRail}
              >
                {railOpen ? (
                  <PanelRightClose className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <PanelRightOpen className="h-5 w-5" aria-hidden="true" />
                )}
              </ShellIconButton>
            )}

            {toggleTheme && (
              <ShellIconButton
                label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
                dark={dark}
                pressed={dark}
                onClick={toggleTheme}
              >
                {dark ? (
                  <Sun className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Moon className="h-5 w-5" aria-hidden="true" />
                )}
              </ShellIconButton>
            )}

            <UserMenu user={user} dark={dark} onLogout={onLogout} />
          </div>
        </div>

        {announcements.length > 0 && (
          <div
            className={`relative flex items-center border-t px-3 sm:px-4 ${
              dark ? 'border-white/10' : 'border-slate-200/70'
            }`}
          >
            <AnnouncementMarquee messages={announcements} dark={dark} />
          </div>
        )}

        {mobileSearchOpen && liveSearch && (
          <div
            className={`relative rounded-b-2xl border-t p-3 sm:hidden ${
              dark ? 'border-white/10 bg-night-900' : 'border-slate-200 bg-white'
            } ${reducedMotion ? '' : 'rd-anim-slide-up'}`}
          >
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <SearchBox
                  global
                  size="sm"
                  placeholder="Search people, activities, events…"
                  onSubmit={(q) => navigate(`/search?q=${encodeURIComponent(q)}`)}
                  onCreateMoment={() => navigate('/moments')}
                  onAddFriend={() => navigate('/matches')}
                />
              </div>
              <button
                type="button"
                onClick={() => setMobileSearchOpen(false)}
                aria-label="Close search"
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition ${plainBtnCls}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </header>
    )
  }

  const shadowCls = scrolled ? 'shadow-md' : 'shadow-sm'

  return (
    <header
      className={`rd-glass-bar relative z-30 flex h-16 w-full min-w-0 shrink-0 items-center gap-3 rounded-xl border px-3 transition-shadow duration-300 lg:px-4 ${shadowCls}`}
    >
      <div
        className="pointer-events-none absolute inset-0 rounded-xl opacity-70"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(90% 140% at 0% 0%, rgba(217, 38, 56,0.12) 0%, rgba(217, 38, 56,0) 58%)',
        }}
      />
      {onMenuToggle && (
        <button
          type="button"
          onClick={onMenuToggle}
          className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent lg:hidden ${plainBtnCls}`}
          aria-label="Toggle menu"
        >
          <Menu size={18} />
        </button>
      )}

      <div className="relative flex min-w-0 items-center gap-3">
        <img
          src={roadnetLogo}
          alt="ROAD.rw"
          className="h-9 w-9 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1 shadow-sm"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p
            className={`truncate text-[15px] font-bold leading-tight tracking-tight ${
              dark ? 'text-white' : 'text-slate-900'
            }`}
          >
            {title}
          </p>
          {subtitle && (
            <p
              className={`truncate text-[9px] uppercase leading-tight tracking-[0.18em] ${
                dark ? 'text-red-300/70' : 'text-primary/70'
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {onSearch && (
        <div className="relative mx-auto hidden min-w-0 max-w-md flex-1 justify-center px-4 md:flex">
          <SearchBar dark={dark} onSearch={onSearch} searchPlaceholder={searchPlaceholder} />
        </div>
      )}

      {actions}

      {mobileSearchOpen && onSearch && (
        <div
          className={`absolute inset-x-0 top-full z-50 rounded-b-xl p-3 shadow-md md:hidden ${
            dark ? 'bg-night-900' : 'bg-white'
          } ${reducedMotion ? '' : 'rd-anim-slide-up'}`}
        >
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <SearchBar dark={dark} onSearch={onSearch} searchPlaceholder={searchPlaceholder} />
            </div>
            <button
              type="button"
              onClick={() => setMobileSearchOpen(false)}
              aria-label="Close search"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${plainBtnCls}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
      <PhotoUploadModal
        open={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        currentPhoto={user?.profileImage ?? null}
        onSave={handleSavePhoto}
      />
    </header>
  )
}
