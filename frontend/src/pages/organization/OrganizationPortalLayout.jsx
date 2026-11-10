import { Navigate, Outlet, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../theme/ThemeContext'
import PortalSidebar from '../../components/PortalSidebar'
import PortalTopbar from '../../components/PortalTopbar'
import BrandBackdrop from '../../components/motion/BrandBackdrop'
import PortalOutlet from '../../components/motion/PortalOutlet'
import PartnerStatusBanner from '../../components/PartnerStatusBanner'
import { organizationApi } from '../../api/organization'
import {
  Building2,
  LayoutDashboard,
  Users,
  Store,
  CalendarRange,
  BookOpen,
  Star,
  Wallet,
  UserCog,
  ShieldCheck,
} from 'lucide-react'

const STORAGE_KEY = 'roadnet_sidebar_org'

const NAV_ITEMS = [
  { to: '/organization/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/organization/profile', label: 'Profile', Icon: Building2 },
  { to: '/organization/managed-profiles', label: 'Managed Profiles', Icon: Users },
  { to: '/organization/listings', label: 'Listings', Icon: Store },
  { to: '/organization/calendar', label: 'Calendar', Icon: CalendarRange },
  { to: '/organization/bookings', label: 'Bookings', Icon: BookOpen },
  { to: '/organization/reviews', label: 'Reviews', Icon: Star },
  { to: '/organization/earnings', label: 'Earnings', Icon: Wallet },
  { to: '/organization/staff', label: 'Staff', Icon: UserCog },
  { to: '/organization/safety', label: 'Safety', Icon: ShieldCheck },
]

export default function OrganizationPortalLayout() {
  const { user, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved !== null) setSidebarCollapsed(saved === 'collapsed')
  }, [])

  if (!user) return <Navigate to="/login" replace />

  const handleLogout = () => {
    logout()
    setSidebarOpen(false)
    navigate('/login')
  }

  const toggleCollapse = () => {
    setSidebarCollapsed((c) => {
      const next = !c
      localStorage.setItem(STORAGE_KEY, next ? 'collapsed' : 'expanded')
      return next
    })
  }

  const dark = theme === 'dark'

  return (
    <div className={`flex h-dvh flex-col overflow-hidden overflow-x-hidden [height:100svh] supports-[height:100dvh]:[height:100dvh] ${dark ? 'bg-night-950' : 'bg-white'}`}>
      {/* Topbar — full-width floating card */}
      <div className="shrink-0 px-3 pt-2.5 sm:px-4 sm:pt-3">
        <PortalTopbar
          variant="card"
          onMenuToggle={() => setSidebarOpen((o) => !o)}
          title="ROAD.rw"
          subtitle="Agency Portal"
          user={user}
          onLogout={handleLogout}
          theme={theme}
          toggleTheme={toggle}
          profilePath="/organization/profile"
          settingsPath={null}
          notificationsPath={null}
        />
      </div>

      <PartnerStatusBanner fetcher={organizationApi.verificationStatus} portalLabel="organisation" />

      {/* Body — sidebar card + center content container */}
      <div className="flex min-h-0 flex-1 gap-3 px-3 pb-3 pt-2.5 sm:gap-4 sm:px-4 sm:pb-4 sm:pt-3">
        <PortalSidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onToggleCollapse={toggleCollapse}
          collapsed={sidebarCollapsed}
          variant="card"
          navItems={NAV_ITEMS}
          portalLabel="Agency"
          user={user}
          theme={theme}
        />

        <main
          className={`relative flex min-w-0 flex-1 flex-col overflow-y-auto overflow-x-hidden rounded-xl border shadow-lg ${
            dark
              ? 'bg-night-900 border-white/10 shadow-black/30'
              : 'bg-gradient-to-b from-red-50/70 via-white to-white border-red-100 shadow-red-200/40'
          }`}
        >
          <div className={`sticky top-0 z-10 h-[3px] w-full shrink-0 bg-gradient-to-r ${dark ? 'from-primary via-accent-400 to-primary' : 'from-primary via-accent-400 to-accent-500'}`} />
          {/* Brand backdrop pinned to the scroll container, so it stays behind
              the content as the organisation moves through the portal. */}
          <BrandBackdrop theme={theme} density="subtle" parallax={false} />
          <div className="relative flex-1 p-4 lg:p-6">
            <PortalOutlet><Outlet /></PortalOutlet>
          </div>
        </main>
      </div>
    </div>
  )
}