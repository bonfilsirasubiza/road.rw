import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  LogOut,
  UserRound,
  Heart,
  ChevronDown,
  Lock,
  BadgeCheck,
  TreePine,
  Camera,
} from 'lucide-react'
import useFocusTrap from './shell/useFocusTrap'
import useClickOutside from '../hooks/useClickOutside'
import LogoTipo from './LogoTipo'
import RoadNetLogoSvg from './RoadNetLogoSvg'
import { formatBadge } from '../utils/badge'
import { isRouteActive } from '../utils/routing'
import { USER_MENU_ITEMS } from './shell/navConfig'
import api from '../api/client'
import PhotoUploadModal from './PhotoUploadModal'
import AvatarUpload from './ui/AvatarUpload'
import { resolveMediaUrl } from '../config/images'
import { imageFor, memberAvatars } from '../utils/imageLibrary'

function SidebarAvatar({ user, size = 'h-9 w-9' }) {
  const [broken, setBroken] = useState(false)
  const displayName = user?.displayName || user?.username || 'Member'
  const profileImage = user?.profileImage ? resolveMediaUrl(user.profileImage) : ''
  const fallbackAvatar = memberAvatars[displayName.length % memberAvatars.length]
  const fallbackSrc = imageFor(fallbackAvatar, { w: 150, h: 150 }).src

  if (profileImage && !broken) {
    return (
      <img
        src={profileImage}
        alt={displayName}
        onError={() => setBroken(true)}
        className={`${size} shrink-0 rounded-full object-cover border-2 border-rose-500/20 shadow-sm`}
      />
    )
  }

  return (
    <img
      src={fallbackSrc}
      alt={displayName}
      className={`${size} shrink-0 rounded-full object-cover border-2 border-rose-500/20 shadow-sm`}
    />
  )
}

const slug = (s) => `sb-grp-${String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

/**
 * Individual-portal sidebar. Deep-navy panel (theme-independent) built on the
 * `shell-*` tokens. Shared with the provider/organisation portals via the
 * `navItems` prop, which keeps its previous behaviour.
 */
export function PortalSidebarLegacy({
  open,
  onClose,
  onToggleCollapse,
  collapsed,
  sections,
  navItems,
  portalLink,
  unread = 0,
  unreadMsgs = 0,
  showSettings,
  user,
  onLogout,
  portalLabel,
}) {
  const mini = collapsed
  const [showAvatarModal, setShowAvatarModal] = useState(false)
  const { pathname } = useLocation()
  const asideRef = useRef(null)

  useFocusTrap(asideRef, open)

  useEffect(() => {
    if (open) onClose?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useEffect(() => {
    if (!open) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const widthCls = mini ? 'w-[72px]' : 'w-[min(86vw,300px)] min-[800px]:w-[258px]'
  const labelVisible = mini ? 'sr-only' : 'inline'
  const logoTo = portalLink?.to || '/discover'
  const brandSubtitle = portalLabel ? `${portalLabel} Portal` : 'Individual Portal'

  const badgeFor = (to) => {
    if (to === '/notifications' && unread > 0) return { count: unread, unit: 'unread notifications' }
    if (to === '/connection' && unreadMsgs > 0) return { count: unreadMsgs, unit: 'unread chats' }
    return null
  }

  const navBase = `group/sb-link relative flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info-500 focus-visible:ring-offset-2 focus-visible:ring-offset-shell-bg ${
    mini ? 'justify-center px-2' : 'justify-start'
  }`
  const navState = (isActive) =>
    isActive ? 'bg-shell-active text-white' : 'text-shell-text hover:bg-shell-hover hover:text-white'
  const iconCls = (isActive) => `shrink-0 ${isActive ? 'text-white' : 'text-shell-muted group-hover/sb-link:text-white'}`
  const groupLabelCls = 'px-3 pb-1.5 pt-3.5 text-[11px] font-bold uppercase tracking-[0.1em] text-shell-muted'

  const activeRail = (
    <span
      aria-hidden="true"
      className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full bg-portal-accent"
    />
  )

  const renderItem = ({ to, label, desc, Icon }) => {
    const b = badgeFor(to)
    return (
      <li key={to}>
        <NavLink
          to={to}
          onClick={onClose}
          className={({ isActive }) => `${navBase} ${navState(isActive)}`}
          title={mini ? label : undefined}
          aria-label={mini ? label : undefined}
        >
          {({ isActive }) => (
            <>
              {isActive && activeRail}
              <Icon size={18} strokeWidth={2} className={iconCls(isActive)} aria-hidden="true" />
              <span className={`min-w-0 flex-1 ${labelVisible}`}>
                <span className="block truncate">{label}</span>
                {desc && !mini && (
                  <span className={`block truncate text-[10px] leading-snug ${isActive ? 'text-white/70' : 'text-shell-muted'}`}>
                    {desc}
                  </span>
                )}
              </span>
              {b &&
                (mini ? (
                  <span
                    aria-hidden="true"
                    className="absolute right-2 top-2 h-2 w-2 rounded-full bg-portal-accent"
                  />
                ) : (
                  <span className="ml-auto inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-portal-accent px-1.5 text-[11px] font-bold text-white">
                    <span aria-hidden="true">{formatBadge(b.count)}</span>
                    <span className="sr-only">{`${b.count} ${b.unit}`}</span>
                  </span>
                ))}
            </>
          )}
        </NavLink>
      </li>
    )
  }

  const renderSections = () =>
    sections.map((section) => {
      const headingId = slug(section.label)
      return (
        <nav key={section.label} aria-labelledby={headingId} className="min-w-0">
          <h3 id={headingId} className={mini ? 'sr-only' : groupLabelCls}>
            {section.label}
          </h3>
          <ul className="space-y-0.5">{section.items.map(renderItem)}</ul>
        </nav>
      )
    })

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/60 min-[800px]:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        ref={asideRef}
        role={open ? 'dialog' : undefined}
        aria-modal={open ? true : undefined}
        aria-label={open ? 'Navigation' : undefined}
        className={`fixed inset-y-0 left-0 z-40 flex min-h-0 shrink-0 flex-col overflow-hidden border-r border-shell-divider bg-shell-bg transition-transform duration-300 min-[800px]:static min-[800px]:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        } ${widthCls}`}
      >
        <div className="relative flex h-16 shrink-0 items-center gap-3 border-b border-shell-divider px-3">
          <NavLink
            to={logoTo}
            onClick={onClose}
            aria-label="Go to Discover"
            className="flex min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-brand-gradient text-white shadow-md">
              <Heart className="h-5 w-5 fill-white" aria-hidden="true" />
            </span>
            {!mini && (
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-[17px] font-bold text-white">ROAD.rw</span>
                <span className="block truncate text-[13px] text-shell-muted">{brandSubtitle}</span>
              </span>
            )}
          </NavLink>
          {onToggleCollapse && !mini && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-shell-muted transition hover:bg-shell-hover hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info-500 min-[800px]:flex"
            >
              <PanelLeftClose size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>

        {mini && onToggleCollapse && (
          <div className="relative hidden justify-center py-2 min-[800px]:flex">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-shell-muted transition hover:bg-shell-hover hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info-500"
            >
              <PanelLeftOpen size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        )}

        <nav
          className="admin-scroll relative flex-1 space-y-1 overflow-y-auto px-2.5 pb-3 pt-1 min-w-0"
          aria-label="Main navigation"
        >
          {sections ? (
            renderSections()
          ) : (
            <ul className="space-y-0.5">{navItems.map(renderItem)}</ul>
          )}

          {!sections && showSettings && (
            <ul className="space-y-0.5">
              <li>
                <NavLink
                  to="/settings"
                  onClick={onClose}
                  className={({ isActive }) => `${navBase} ${navState(isActive)}`}
                  title={mini ? 'Settings' : undefined}
                  aria-label={mini ? 'Settings' : undefined}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && activeRail}
                      <Settings size={18} strokeWidth={2} className={iconCls(isActive)} aria-hidden="true" />
                      <span className={`min-w-0 flex-1 ${labelVisible}`}>Settings</span>
                    </>
                  )}
                </NavLink>
              </li>
            </ul>
          )}
        </nav>

        <div className="relative shrink-0 border-t border-shell-divider p-3">
          {user && (
            <div className={`flex items-center gap-2.5 px-1 pb-2 ${mini ? 'justify-center' : ''}`}>
              <SidebarAvatar user={user} />
              {!mini && (
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-sm font-semibold text-white">
                    {user?.displayName || user?.username}
                  </span>
                </span>
              )}
              {mini && (
                <button
                  type="button"
                  onClick={() => setShowAvatarModal(true)}
                  className="ml-2 rounded-xl border border-slate-300 px-2 py-1 text-[10px] font-semibold text-slate-500 transition hover:bg-slate-50"
                >
                  Upload
                </button>
              )}
            </div>
          )}
          {showAvatarModal && (
            <AvatarUpload
              onImageSelected={(src) => {
                console.log('Image selected:', src)
              }}
              onCrop={(croppedSrc) => {
                console.log('Cropped image:', croppedSrc)
              }}
              initialSrc={user?.profileImage}
            />
          )}
          <button
            type="button"
            onClick={onLogout}
            title="Sign Out"
            aria-label="Sign Out"
            className={`flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-semibold text-portal-accent transition hover:bg-portal-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info-500 ${
              mini ? 'justify-center' : 'justify-start'
            }`}
          >
            <LogOut size={18} strokeWidth={2} aria-hidden="true" />
            {!mini && <span>Sign Out</span>}
          </button>
        </div>
      </aside>
    </>
  )
}

function MemberAvatar({ user, size = 'h-9 w-9' }) {
  const [broken, setBroken] = useState(false)
  const displayName = user?.displayName || user?.username || 'Member'
  const profileImage = user?.profileImage ? resolveMediaUrl(user.profileImage) : ''
  const fallbackAvatar = memberAvatars[displayName.length % memberAvatars.length]
  const fallbackSrc = imageFor(fallbackAvatar, { w: 150, h: 150 }).src

  if (profileImage && !broken) {
    return (
      <img
        src={profileImage}
        alt={displayName}
        onError={() => setBroken(true)}
        className={`${size} shrink-0 rounded-full object-cover border-2 border-rose-500/20 shadow-sm`}
      />
    )
  }

  return (
    <img
      src={fallbackSrc}
      alt={displayName}
      className={`${size} shrink-0 rounded-full object-cover border-2 border-rose-500/20 shadow-sm`}
    />
  )
}

const WEALTH_TIERS = [
  { min: 120_001, level: 3 },
  { min: 90_001, level: 2 },
  { min: 70_000, level: 1 },
]

function wealthTierFor(balance) {
  if (!Number.isFinite(Number(balance))) return null
  return WEALTH_TIERS.find((tier) => Number(balance) >= tier.min) || null
}

function greetingFor(date = new Date()) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

/**
 * Individual-portal sidebar: white surface wrapped in a rounded bordered
 * container with breathing room on all sides, animated nav content, pill
 * active items, and a gradient promo card at the bottom.
 */
function MemberSidebar({
  open,
  onClose,
  onToggleCollapse,
  collapsed = false,
  groups = [],
  user,
  onLogout,
  unreadMsgs = 0,
  portalLink,
  plan = 'free',
}) {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const asideRef = useRef(null)
  const menuRef = useRef(null)

  const isItemActive = (to) => {
    if (to && to.includes('?')) {
      const [path, query] = to.split('?')
      return pathname === path && search.replace(/^\?/, '') === query
    }
    return pathname === to
  }

  const activeGroup = () =>
    groups.find((g) => g.children?.some((c) => isItemActive(c.to)))

  const [openId, setOpenId] = useState(
    () => activeGroup()?.id
      ?? groups.find((g) => (g.children?.length || 0) > 1)?.id
      ?? groups[0]?.id
      ?? null,
  )
  const [menuOpen, setMenuOpen] = useState(false)
  const [walletBalance, setWalletBalance] = useState(null)
  const [touchStartX, setTouchStartX] = useState(null)
  const [photoModalOpen, setPhotoModalOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  useFocusTrap(asideRef, open)
  useClickOutside(menuRef, () => setMenuOpen(false), menuOpen)

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 30)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (open) onClose?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useEffect(() => {
    if (!open) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    const hit = activeGroup()
    if (hit) setOpenId(hit.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useEffect(() => {
    if (!user?.id) return undefined
    let active = true
    const load = () => {
      api.get('/me/access')
        .then((res) => { if (active) setWalletBalance(res.data?.walletBalance ?? null) })
        .catch(() => {})
    }
    const onWallet = () => load()
    load()
    window.addEventListener('roadnet:notification', onWallet)
    window.addEventListener('roadnet:badges', onWallet)
    return () => {
      active = false
      window.removeEventListener('roadnet:notification', onWallet)
      window.removeEventListener('roadnet:badges', onWallet)
    }
  }, [user?.id])

  const handleSavePhoto = useCallback(async (photoFile) => {
    if (!user?.id) return
    try {
      const fd = new FormData()
      fd.append('file', photoFile)
      const res = await api.post('/me/profile-image', fd)
      const url = res.data?.url || res.data?.profileImageUrl || res.data?.imageUrl
      if (url && user.profileImage !== url) {
        window.dispatchEvent(
          new CustomEvent('roadnet:photo-updated', { detail: { profileImage: url } }),
        )
      }
    } catch {
      /* handled elsewhere */
    } finally {
      setPhotoModalOpen(false)
    }
  }, [user?.id, user?.profileImage])

  const mini = collapsed
  const displayName = user?.displayName || user?.username || 'Member'
  const widthCls = mini ? 'w-[80px]' : 'w-[min(86vw,272px)] min-[800px]:w-[264px]'
  const logoTo = portalLink?.to || '/discover'

  const badgeFor = (child) => (child.badge === 'chats' && unreadMsgs > 0 ? unreadMsgs : null)

  const GRADIENT = 'linear-gradient(135deg, #F5254B 0%, #E11D48 45%, #C2185B 100%)'

  const renderChild = (child) => {
    const active = isItemActive(child.to)
    const badge = badgeFor(child)
    const ChildIcon = child.Icon
    const locked = Boolean(child.requiresPlan) && planRank(plan) < planRank(child.requiresPlan)

    const className = `group/child relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition-all duration-200 motion-reduce:transition-none ${
      active
        ? 'font-semibold text-white shadow-md shadow-rose-500/25'
        : 'text-[#3A2B31] hover:bg-[#FFF1F4] hover:text-[#1F1116]'
    }`

    const content = (
      <>
        {ChildIcon ? (
          <ChildIcon
            size={15}
            strokeWidth={2}
            aria-hidden="true"
            className={`shrink-0 transition-colors ${active ? 'text-white' : 'text-[#A88C95] group-hover/child:text-[#E11D48]'}`}
          />
        ) : (
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${active ? 'bg-white' : 'bg-[#E6C9D1] group-hover/child:bg-[#E11D48]'}`}
          />
        )}
        <span className="min-w-0 flex-1 truncate">{child.label}</span>
        {locked && (
          <Lock size={13} aria-label={`Needs ${child.requiresPlan}`} className={`shrink-0 ${active ? 'text-white/80' : 'text-[#A88C95]'}`} />
        )}
        {badge ? (
          <span className={`ml-auto inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1.5 text-[11px] font-bold motion-safe:animate-pulse ${
            active ? 'bg-white/25 text-white' : 'bg-[#E11D48] text-white shadow-sm shadow-rose-500/30'
          }`}>
            {formatBadge(badge)}
          </span>
        ) : null}
      </>
    )

    return (
      <li key={child.to} className="animate-[fadeSlide_0.35s_ease-out_both]">
        {child.to.includes('?') ? (
          <Link
            to={child.to}
            onClick={onClose}
            data-testid="sidebar-sublink"
            aria-current={active ? 'page' : undefined}
            className={className}
            style={active ? { background: GRADIENT } : undefined}
          >
            {content}
          </Link>
        ) : (
          <NavLink
            to={child.to}
            onClick={onClose}
            data-testid="sidebar-sublink"
            className={className}
            style={({ isActive }) => (isActive ? { background: GRADIENT } : undefined)}
          >
            {content}
          </NavLink>
        )}
      </li>
    )
  }

  const renderGroup = (group, index) => {
    const active = group.children?.some((c) => isItemActive(c.to))
    const single = (group.children?.length || 0) === 1
    const expanded = !mini && !single && openId === group.id
    const Icon = group.Icon
    const locked = Boolean(group.requiresPlan) && planRank(plan) < planRank(group.requiresPlan)

    return (
      <div
        key={group.id}
        className="animate-[fadeSlide_0.4s_ease-out_both] px-1 py-0.5"
        style={{ animationDelay: `${80 + index * 45}ms` }}
      >
        <button
          type="button"
          data-testid="sidebar-group"
          data-group={group.id}
          data-active={active ? 'true' : undefined}
          aria-expanded={single ? undefined : expanded}
          title={locked ? `${group.label} — needs ${group.requiresPlan}` : mini ? group.label : undefined}
          aria-label={mini ? group.label : undefined}
          onClick={() => {
            if (mini || single) {
              navigate(group.children?.[0]?.to || logoTo)
              onClose?.()
              return
            }
            setOpenId((o) => (o === group.id ? null : group.id))
          }}
          className={`group/sb-link relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] focus-visible:ring-offset-2 focus-visible:ring-offset-white ${
            mini ? 'justify-center px-2' : ''
          } ${
            single && active
              ? 'text-white shadow-lg shadow-rose-500/30'
              : 'text-[#1F1116] hover:bg-[#FFF1F4]'
          }`}
          style={single && active ? { background: GRADIENT } : undefined}
        >
          <Icon
            size={18}
            strokeWidth={2}
            className={`shrink-0 transition-colors ${single && active ? 'text-white' : 'text-[#7A6570] group-hover/sb-link:text-[#E11D48]'}`}
            aria-hidden="true"
          />
          {!mini && (
            <>
              <span className="min-w-0 flex-1 truncate text-left">{group.label}</span>
              {locked && (
                <Lock size={14} aria-hidden="true" className={`shrink-0 ${single && active ? 'text-white/80' : 'text-[#A88C95]'}`} />
              )}
              {!single && (
                <ChevronDown
                  size={16}
                  aria-hidden="true"
                  className={`shrink-0 transition-transform duration-300 motion-reduce:transition-none ${single && active ? 'text-white/80' : 'text-[#A88C95]'} ${expanded ? 'rotate-180' : ''}`}
                />
              )}
            </>
          )}
        </button>
        {!single && (
          <div
            className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
              expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
            aria-hidden={!expanded}
          >
            <ul
              data-testid={`sidebar-group-${group.id}`}
              className="min-h-0 space-y-0.5 pt-1 pl-2"
              inert={expanded ? undefined : ''}
            >
              {group.children.map(renderChild)}
            </ul>
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <style>{`
        @keyframes fadeSlide {
          from { opacity: 0; transform: translateX(-8px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.96); }
          to   { opacity: 1; transform: scale(1); }
        }
        @keyframes floatHeart {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50%      { transform: translateY(-4px) rotate(6deg); }
        }
      `}</style>

      {open && (
        <div className="fixed inset-0 z-30 bg-black/40 min-[800px]:hidden" onClick={onClose} aria-hidden="true" />
      )}

      <aside
        ref={asideRef}
        data-testid="portal-sidebar"
        role={open ? 'dialog' : undefined}
        aria-modal={open ? true : undefined}
        aria-label={open ? 'Navigation' : undefined}
        onTouchStart={(e) => {
          if (open) setTouchStartX(e.touches?.[0]?.clientX ?? null)
        }}
        onTouchEnd={(e) => {
          if (!open || touchStartX == null) return
          const dx = (e.changedTouches?.[0]?.clientX ?? touchStartX) - touchStartX
          setTouchStartX(null)
          if (dx < -60) onClose?.()
        }}
        style={{ backgroundColor: '#FFFFFF' }}
        className={`fixed inset-y-0 left-0 z-40 flex min-h-0 shrink-0 flex-col overflow-hidden transition-transform duration-300 min-[800px]:static min-[800px]:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        } ${widthCls}`}
      >
        <div
          className="relative m-3 flex min-h-0 flex-1 flex-col overflow-hidden rounded-[26px] border border-[#F3D9E0] bg-white transition-all duration-500"
          style={{
            boxShadow:
              '0 10px 30px -12px rgba(225, 29, 72, 0.18), 0 2px 6px rgba(225, 29, 72, 0.05)',
          }}
        >
          <div className="relative flex h-16 shrink-0 items-center gap-2 px-3 pt-1">
            <NavLink
              to={logoTo}
              onClick={onClose}
              data-testid="sidebar-logo"
              aria-label="Go to Discover"
              className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg transition-transform duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                mounted ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
              }`}
            >
              {mini ? (
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-lg shadow-rose-500/30 transition-transform hover:scale-105"
                  style={{ background: GRADIENT }}
                >
                  <RoadNetLogoSvg className="h-7 w-7" />
                </span>
              ) : (
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg shadow-rose-500/40 transition-transform duration-300 hover:scale-105"
                    style={{ background: GRADIENT }}
                  >
                    <Heart className="h-5 w-5 fill-white animate-[floatHeart_3s_ease-in-out_infinite]" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate text-[17px] font-extrabold tracking-tight text-[#1F1116]">
                      ROAD<span className="text-[#E11D48]">.</span>NET
                    </span>
                    <span className="block truncate text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#A88C95]">
                      Connect · Share · Grow
                    </span>
                  </span>
                </span>
              )}
            </NavLink>
            {onToggleCollapse && !mini && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#A88C95] transition hover:bg-[#FFF1F4] hover:text-[#E11D48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] min-[800px]:flex"
              >
                <PanelLeftClose size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>

          {mini && onToggleCollapse && (
            <div className="relative hidden justify-center py-1 min-[800px]:flex">
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Expand sidebar"
                title="Expand sidebar"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#A88C95] transition hover:bg-[#FFF1F4] hover:text-[#E11D48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]"
              >
                <PanelLeftOpen size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          )}

          <nav
            data-testid="sidebar-nav"
            aria-label="Main navigation"
            className="relative min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-2 pt-1"
          >
            {groups.map(renderGroup)}
          </nav>

          {!mini && (
            <div
              className="relative mx-2 mb-2 shrink-0 overflow-hidden rounded-3xl p-4 text-white shadow-lg shadow-rose-500/25 animate-[scaleIn_0.5s_ease-out_both]"
              style={{ background: GRADIENT, animationDelay: '350ms' }}
            >
              <Heart
                className="pointer-events-none absolute -right-2 -top-2 h-16 w-16 fill-white/15 text-white/15 animate-[floatHeart_4s_ease-in-out_infinite]"
                aria-hidden="true"
              />
              <Heart
                className="pointer-events-none absolute right-7 top-5 h-5 w-5 fill-white/25 text-white/25 animate-[floatHeart_3.2s_ease-in-out_infinite]"
                aria-hidden="true"
              />
              <p className="relative text-[14.5px] font-extrabold leading-snug">
                Find your<br />perfect match!
              </p>
              <button
                type="button"
                onClick={() => navigate('/plans')}
                className="relative mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[12px] font-bold text-[#E11D48] shadow-sm transition hover:scale-[1.03] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              >
                Upgrade Now
                <span aria-hidden="true">→</span>
              </button>
            </div>
          )}

          <div ref={menuRef} className="relative shrink-0 border-t border-[#F3D9E0] p-2">
            <button
              type="button"
              data-testid="sidebar-user"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
              className={`flex w-full items-center gap-2.5 rounded-2xl px-2 py-1.5 text-left transition hover:bg-[#FFF1F4] ${
                mini ? 'justify-center' : ''
              }`}
            >
              <MemberAvatar user={user} size="h-8 w-8" />
              {!mini && (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold leading-snug text-[#1F1116]">
                      {displayName}
                    </span>
                    <span className="block truncate text-[11px] leading-snug text-[#A88C95]">Member</span>
                  </span>
                  <ChevronDown
                    size={15}
                    aria-hidden="true"
                    className={`shrink-0 text-[#A88C95] transition-transform duration-200 ${menuOpen ? 'rotate-180' : ''}`}
                  />
                </>
              )}
            </button>

            {menuOpen && (
              <div
                role="menu"
                data-testid="sidebar-user-menu"
                className="absolute bottom-full left-2 right-2 z-50 mb-2 rounded-2xl border border-[#F3D9E0] bg-white p-1.5 shadow-xl shadow-rose-500/10 animate-[scaleIn_0.18s_ease-out_both]"
              >
                {USER_MENU_ITEMS.map(({ to, label, Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false)
                      onClose?.()
                    }}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-[#3A2B31] transition hover:bg-[#FFF1F4] hover:text-[#1F1116]"
                  >
                    <Icon size={16} aria-hidden="true" />
                    {label}
                  </NavLink>
                ))}
                <div className="my-1 h-px bg-[#F3D9E0]" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    onLogout?.()
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-semibold text-[#E11D48] transition hover:bg-[#FFF1F4]"
                >
                  <LogOut size={16} aria-hidden="true" />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      <PhotoUploadModal
        open={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        currentPhoto={user?.profileImage ?? null}
        onSave={handleSavePhoto}
      />
    </>
  )
}

const PORTAL_PLAN_ORDER = ['free', 'plus', 'gold', 'platinum']
const planRank = (p) => {
  const i = PORTAL_PLAN_ORDER.indexOf(String(p || 'free').toLowerCase())
  return i < 0 ? 0 : i
}

export default function PortalSidebar(props) {
  return props.groups ? <MemberSidebar {...props} /> : <PortalSidebarLegacy {...props} />
}