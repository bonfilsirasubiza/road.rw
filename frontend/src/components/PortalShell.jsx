import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useState, useEffect, useCallback, useMemo } from 'react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../theme/ThemeContext'
import api from '../api/client'
import PortalSidebar from './PortalSidebar'
import PortalTopbar from './PortalTopbar'
import PortalRightRail from './PortalRightRail'
import DiscoverRightRail from './discover/rail/DiscoverRightRail'
import PortalOutlet from './motion/PortalOutlet'
import useNotificationsSocket from '../hooks/useNotificationsSocket'
import { Compass } from 'lucide-react'
import { buildNavGroups } from './shell/navConfig'
import { isRouteActive } from '../utils/routing'
import { readSidebarCollapsed, writeSidebarCollapsed } from '../utils/sidebarStorage'

const ANNOUNCEMENTS = [
  'New features available — see what just shipped',
  'Explore new experiences near you',
  'Celebrating new members joining ROAD.rw',
]

const UPGRADE_ANNOUNCEMENTS = [
  'Upgrade your membership for premium access',
  'Subscription updates — manage billing any time',
]

export default function PortalShell({ rightRail = false }) {
  const { user, logout } = useAuth()
  const isPaid = !!user && String(user.subscriptionTier || 'FREE').toUpperCase() !== 'FREE'
  const { theme } = useTheme()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  
  const isDiscover = pathname.startsWith('/discover') && rightRail
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [railOpen, setRailOpen] = useState(true)
  const [unread, setUnread] = useState(0)
  const [unreadMsgs, setUnreadMsgs] = useState(0)
  const [latest, setLatest] = useState(null)
  const [topbarScrolled, setTopbarScrolled] = useState(false)

  useNotificationsSocket()

  useEffect(() => {
    setSidebarCollapsed(readSidebarCollapsed())
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (!(e.key === 'k' || e.key === 'K')) return
      if (!(e.metaKey || e.ctrlKey)) return
      e.preventDefault()
      const input = document.querySelector(
        'input[type="search"], input[placeholder*="Search" i], input[placeholder*="search" i]',
      )
      if (input && input.offsetParent !== null) {
        input.focus()
        input.select?.()
        return
      }
      navigate('/search')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  useEffect(() => {
    try {
      const saved = localStorage.getItem('portal.rightRail.open')
      if (saved !== null) setRailOpen(saved !== 'hidden')
    } catch {
      /* storage unavailable */
    }
  }, [])

  const toggleRail = useCallback(() => {
    setRailOpen((open) => {
      const next = !open
      try {
        localStorage.setItem('portal.rightRail.open', next ? 'open' : 'hidden')
      } catch {
        /* storage unavailable */
      }
      return next
    })
  }, [])

  useEffect(() => {
    let active = true
    const refresh = () => {
      api.get('/notifications/unread-count')
        .then((res) => { if (active) setUnread(res.data?.count || 0) })
        .catch(() => {})
      api.get('/notifications/latest-unread')
        .then((res) => { if (active) setLatest(res.data?.id ? res.data : null) })
        .catch(() => {})
      api.get('/connection/unread-count')
        .then((res) => { if (active) setUnreadMsgs(res.data?.count || 0) })
        .catch(() => {})
    }
    const onNotification = () => { if (active) refresh() }
    window.addEventListener('roadnet:notification', onNotification)
    window.addEventListener('roadnet:chat-activity', onNotification)
    refresh()
    const id = setInterval(refresh, 20000)
    return () => {
      active = false
      clearInterval(id)
      window.removeEventListener('roadnet:notification', onNotification)
      window.removeEventListener('roadnet:chat-activity', onNotification)
    }
  }, [])

  const handleLogout = () => {
    logout()
    setSidebarOpen(false)
    navigate('/login')
  }

  const groups = useMemo(() => buildNavGroups(), [])
  const searchItems = useMemo(
    () => groups.flatMap((g) => g.children || []),
    [groups],
  )

  const currentItem = useMemo(
    () => searchItems.find((i) => isRouteActive(i.to, pathname)),
    [pathname, searchItems],
  )
  const firstName = String(
    user?.displayName || user?.username || 'there',
  ).split(' ')[0]
  const pageTitle = currentItem?.label || 'Discover'
  const pageSubtitle = `Welcome back, ${firstName}`

  const handleMainScroll = useCallback((e) => {
    setTopbarScrolled(e.target.scrollTop > 8)
  }, [])

  return (
    <div
      data-testid="portal-shell"
      // Canvas background changed to the soft pink seen in the image
      className="flex h-dvh w-full max-w-full overflow-hidden bg-gradient-to-br from-[#FFF5F7] to-[#FFE4EC] [height:100svh] supports-[height:100dvh]:[height:100dvh]"
    >
      {/* Main layout wrapper with padding to create the floating effect */}
      <div className="flex w-full h-full p-2 sm:p-4 gap-2 sm:gap-4">
        
        {/* Sidebar (already styled internally as a white card) */}
        <PortalSidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onToggleCollapse={() => {
            setSidebarCollapsed((c) => {
              const next = !c
              writeSidebarCollapsed(next)
              return next
            })
          }}
          collapsed={sidebarCollapsed}
          variant="card"
          groups={groups}
          portalLink={{ to: '/discover', label: 'Discover', Icon: Compass }}
          unread={unread}
          unreadMsgs={unreadMsgs}
          user={user}
          onLogout={handleLogout}
          plan={user?.subscriptionTier}
          isPaid={isPaid}
          theme={theme}
        />

        {/* Right Side Content Area */}
        <div className="flex flex-col flex-1 min-w-0 h-full gap-2 sm:gap-4">
          
          {/* Topbar (now floating with a gap above content) */}
          <div className="shrink-0 rounded-[24px] bg-white shadow-[0_4px_20px_-4px_rgba(225,18,70,0.05)] border border-[#F3D9E0] overflow-hidden">
            <PortalTopbar
              variant="panel"
              title={pageTitle}
              subtitle={pageSubtitle}
              onMenuToggle={() => setSidebarOpen((o) => !o)}
              user={user}
              onLogout={handleLogout}
              theme={theme}
              unread={unread}
              unreadMsgs={unreadMsgs}
              profilePath="/profile"
              settingsPath="/settings"
              notificationsPath="/notifications"
              latestNotification={latest}
              searchItems={searchItems}
              searchPlaceholder="Search the portal…"
              announcements={isPaid ? ANNOUNCEMENTS : [...ANNOUNCEMENTS, ...UPGRADE_ANNOUNCEMENTS]}
              scrolled={topbarScrolled}
              liveSearch
              notificationsPopover
              onUnreadChange={setUnread}
              railOpen={rightRail && railOpen}
              onToggleRail={rightRail ? toggleRail : undefined}
            />
          </div>

          {/* Main Content Card (wrapped in a white rounded container) */}
          <div
            className={`
              relative flex-1 min-h-0 bg-white rounded-[28px] border border-[#F3D9E0] shadow-[0_8px_30px_-8px_rgba(225,18,70,0.06)] overflow-hidden
              ${isDiscover ? 'flex flex-col rail:flex-row' : 'flex flex-col rail:flex-row'}
            `}
          >
            <main
              data-testid="portal-main"
              className="relative flex-1 min-w-0 overflow-y-auto"
              onScroll={handleMainScroll}
            >
              <div className="p-4 sm:p-6 lg:p-8 h-full">
                <PortalOutlet><Outlet /></PortalOutlet>
              </div>
            </main>

            {rightRail && railOpen && (
              <div className="shrink-0 border-l border-[#F3D9E0]">
                {isDiscover ? <DiscoverRightRail user={user} /> : <PortalRightRail user={user} />}
              </div>
            )}
          </div>
          
        </div>
      </div>
    </div>
  )
}