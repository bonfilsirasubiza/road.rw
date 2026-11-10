import { useState, useEffect } from 'react'
import { useNavigate, Outlet } from 'react-router-dom'
import AdminNavbar from '../components/AdminNavbar'
import PortalTopbar from '../components/PortalTopbar'
import BrandBackdrop from '../components/motion/BrandBackdrop'
import PortalOutlet from '../components/motion/PortalOutlet'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../theme/ThemeContext'

const STORAGE_KEY = 'roadnet_sidebar_admin'

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved !== null) setSidebarCollapsed(saved === 'collapsed')
  }, [])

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
          title="ROAD.rw Admin"
          subtitle="Admin Portal"
          user={user}
          onLogout={handleLogout}
          theme={theme}
          toggleTheme={toggle}
          profilePath="/admin/settings"
          settingsPath="/admin/settings"
          notificationsPath="/admin/notifications"
        />
      </div>

      {/* Body — sidebar card + center content container */}
      <div className="flex min-h-0 flex-1 gap-3 px-3 pb-3 pt-2.5 sm:gap-4 sm:px-4 sm:pb-4 sm:pt-3">
        <AdminNavbar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          collapsed={sidebarCollapsed}
          onToggleCollapse={toggleCollapse}
          theme={theme}
        />

        <main
          className={`relative flex min-w-0 flex-1 flex-col overflow-y-auto overflow-x-hidden admin-scroll rounded-xl border shadow-sm ${
            dark
              ? 'bg-night-900 border-white/10 shadow-black/30'
              : 'bg-white border-slate-200 shadow-slate-200/40'
          }`}
        >
          {/* Brand backdrop pinned to the scroll container. Admin screens are
              dense with tables, so this uses the quietest density and the art
              never competes with the data. */}
          <BrandBackdrop theme={theme} density="subtle" parallax={false} />
          <div className="relative flex-1 p-4 lg:p-6">
            <PortalOutlet><Outlet /></PortalOutlet>
          </div>
        </main>
      </div>
    </div>
  )
}