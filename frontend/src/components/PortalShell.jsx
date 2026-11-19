import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useState, useEffect, useCallback, useMemo } from 'react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../theme/ThemeContext'
import api from '../api/client'
import PortalSidebar from './PortalSidebar'
import PortalTopbar from './PortalTopbar'
import PortalOutlet from './motion/PortalOutlet'
import PremiumPageMasthead from './portal-premium/PremiumPageMasthead'
import {
  PortalAmbient,
  PortalRouteStrip,
  usePortalStageMotion,
} from './portal-premium/PortalStage'
import { usePortalReveal } from './portal-premium/PremiumUI'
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

const PAGE_RULES = [
  ['/fantasy', 'fantasy'],
  ['/support/reports', 'reports'],
  ['/support/help', 'help'],
  ['/safety/report', 'safety-report'],
  ['/safety/crime-punishment', 'safety-policy'],
  ['/safety', 'safety'],
  ['/discover/advertisement', 'advertisement'],
  ['/road-manager', 'road-manager'],
  ['/rewards', 'rewards'],
  ['/dashboard', 'dashboard'],
  ['/discover', 'discover'],
  ['/matches', 'matches'],
  ['/member', 'member'],
  ['/moments', 'moments'],
  ['/search', 'search'],
  ['/profile', 'profile'],
  ['/introduction', 'introduction'],
  ['/connection', 'connection'],
  ['/group-chats', 'group-chats'],
  ['/city-hubs', 'city-hubs'],
  ['/communities', 'communities'],
  ['/marketplace', 'marketplace'],
  ['/experiences', 'experiences'],
  ['/events', 'events'],
  ['/bookings', 'bookings'],
  ['/hubs', 'hubs'],
  ['/wallets', 'wallets'],
  ['/advertisement', 'advertisement'],
  ['/passport', 'passport'],
  ['/subscription', 'subscription'],
  ['/notifications', 'notifications'],
  ['/settings', 'settings'],
  ['/preferences', 'preferences'],
]

function resolvePage(pathname) {
  const path = pathname.split('?')[0].replace(/\/+$/, '') || '/'
  const match = PAGE_RULES.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))
  return match ? match[1] : 'portal'
}

export default function PortalShell() {
  const { user, logout } = useAuth()
  const isPaid = !!user && String(user.subscriptionTier || 'FREE').toUpperCase() !== 'FREE'
  const { theme } = useTheme()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const dataPage = resolvePage(pathname)
  const stageRef = usePortalStageMotion([pathname])
  const revealRef = usePortalReveal([pathname])
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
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
  const currentGroup = useMemo(
    () => groups.find((group) => (group.children || []).some((item) => item === currentItem)),
    [groups, currentItem],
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
      data-page={dataPage}
      className="px-portal flex h-dvh w-full max-w-full overflow-hidden [height:100svh] supports-[height:100dvh]:[height:100dvh]"
    >
      <div className="px-canvas flex w-full h-full p-2 sm:p-4 gap-2 sm:gap-4">
        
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

        <div className="flex flex-col flex-1 min-w-0 h-full gap-2 sm:gap-4">

          <div className="px-topbar-card shrink-0">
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
            />
          </div>

          <div className="px-main-card relative flex-1 min-h-0 flex flex-col">
            <main
              data-testid="portal-main"
              className="relative flex-1 min-w-0 overflow-y-auto"
              onScroll={handleMainScroll}
            >
              <div ref={revealRef} className="px-main-inner h-full">
                <div ref={stageRef} className="px-stage">
                  <PortalAmbient page={dataPage} />
                  <div className="px-stage-content">
                    <PortalRouteStrip
                      section={currentGroup?.label || 'Portal'}
                      title={pageTitle}
                      subtitle={pageSubtitle}
                    />
                    <PremiumPageMasthead page={dataPage} />
                    <PortalOutlet><Outlet /></PortalOutlet>
                  </div>
                </div>
              </div>
            </main>
          </div>
          
        </div>
      </div>
    </div>
  )
}