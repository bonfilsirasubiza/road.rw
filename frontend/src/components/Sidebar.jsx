import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { navItemsForRole } from '../config/nav'
import RoadNetLogoSvg from './RoadNetLogoSvg'

export default function Sidebar({ open, onClose }) {
  const { role } = useAuth()
  const items = navItemsForRole(role)

  return (
    <>
      {/* Mobile overlay */}
      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={onClose} />}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-[232px] shrink-0 bg-night-900 border-r border-night-700 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 h-16 border-b border-night-700">
          <RoadNetLogoSvg className="h-9 w-9 rounded-xl bg-white border border-slate-200 shadow-sm p-0.5" />
          <div>
            <p className="text-white font-bold leading-none tracking-tight">
              ROAD<span className="text-primary">.rw</span>
            </p>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">Admin Portal</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto admin-scroll px-3 py-4 space-y-0.5">
          {items.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              className="group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#9CA3AF] transition hover:text-white hover:bg-night-800"
            >
              {({ isActive }) => (
                <>
                  <item.icon size={18} strokeWidth={2} className="shrink-0" />
                  <span
                    className={`truncate border-b-2 pb-0.5 ${
                      isActive ? 'border-primary-light' : 'border-transparent'
                    }`}
                  >
                    {item.label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

      </aside>
    </>
  )
}