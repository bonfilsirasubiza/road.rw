import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { ChevronRight, PanelLeftClose, PanelLeftOpen, UserRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { navGroupsForRole, findActiveGroup } from '../config/nav'
import { roleLabel } from '../config/roles'

export default function AdminNavbar({
  open,
  onClose,
  collapsed = false,
  onToggleCollapse,
  theme = 'light',
}) {
  const { user, role } = useAuth()
  const location = useLocation()
  const groups = navGroupsForRole(role)

  const activeGroup = findActiveGroup(location.pathname)

  const [expanded, setExpanded] = useState({})

  useEffect(() => {
    if (activeGroup) {
      setExpanded((prev) => ({ ...prev, [activeGroup.id]: true }))
    }
  }, [activeGroup])

  const toggleGroup = (id) => {
    if (collapsed) {
      if (onToggleCollapse) {
        onToggleCollapse()
        setExpanded((prev) => ({ ...prev, [id]: true }))
      }
      return
    }
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const dark = theme === 'dark'
  const mini = collapsed

  const widthClass = mini ? 'w-[76px]' : 'w-[260px]'
  const textCls = mini ? 'justify-center px-2' : 'justify-start px-3'

  const textPrimaryCls = dark ? 'text-white' : 'text-slate-900'
  const textNavCls = dark ? 'text-slate-300' : 'text-slate-600'
  const hoverNavCls = dark
    ? 'hover:text-white hover:bg-white/5'
    : 'hover:text-primary-dark hover:bg-red-50'
  const iconInactiveCls = dark ? 'text-[#9CA3AF]' : 'text-primary'
  const mutedCls = dark ? 'text-[#9CA3AF]' : 'text-slate-500'

  const toggleBtnCls = dark
    ? 'border border-white/10 text-[#9CA3AF] hover:bg-white/10 hover:text-white'
    : 'border border-red-100 text-slate-500 hover:bg-red-50 hover:text-primary'

  const cardCls = `rounded-xl border shadow-lg ${
    dark
      ? 'bg-night-900 border-white/10 shadow-black/30'
      : 'bg-gradient-to-b from-red-50/70 via-white to-white border-red-100 shadow-red-200/40'
  }`

  const linkCls = ({ isActive }) =>
    `group/sb-link relative flex items-center gap-3 rounded-xl text-sm font-medium transition ${textCls} py-2.5 ${
      isActive
        ? 'text-white bg-accent-gradient shadow-sm'
        : `${textNavCls} ${hoverNavCls}`
    }`

  const iconCls = ({ isActive }) =>
    `shrink-0 transition ${isActive ? 'text-white' : iconInactiveCls}`

  const indicator = ({ isActive }) =>
    isActive && (
      <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-primary" />
    )

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 shrink-0 flex flex-col transition-all duration-300 ${widthClass} ${cardCls} ${
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Top accent border */}
        <div
          className={`h-[3px] w-full shrink-0 rounded-t-xl bg-gradient-to-r ${
            dark ? 'from-primary via-accent-400 to-primary' : 'from-primary via-accent-400 to-accent-500'
          }`}
        />

        {/* Slim top bar — collapse toggle only */}
        <div className={`flex h-10 shrink-0 items-center ${mini ? 'justify-center' : 'justify-end'} px-2.5`}>
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition ${toggleBtnCls}`}
            >
              {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>
          )}
        </div>

        {/* Nav groups */}
        <nav className="flex-1 overflow-y-auto admin-scroll space-y-0.5 px-2.5 pb-1 min-w-0">
          {groups.map((group) => {
            const isExpanded = expanded[group.id]
            const isGroupActive = activeGroup?.id === group.id

            // Single-child group → plain link (works expanded AND mini rail)
            if (group.children.length === 1) {
              const child = group.children[0]
              return (
                <NavLink
                  key={group.id}
                  to={child.path}
                  onClick={onClose}
                  className={linkCls}
                >
                  {({ isActive }) => (
                    <>
                      <child.icon size={18} strokeWidth={2} className={iconCls({ isActive })} />
                      <span className={`truncate ${mini ? 'hidden sr-only' : 'inline'}`}>{child.label}</span>
                      {indicator({ isActive })}
                    </>
                  )}
                </NavLink>
              )
            }

            // Multi-child group → expandable accordion
            const open = isExpanded && !mini
            return (
              <div key={group.id}>
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  title={group.label}
                  className={`w-full group relative flex items-center gap-3 rounded-xl text-sm font-medium transition ${textCls} py-2.5 ${
                    isGroupActive && open
                      ? dark
                        ? 'text-white bg-white/10'
                        : 'bg-red-50 text-slate-900'
                      : `${textNavCls} ${hoverNavCls}`
                  }`}
                >
                  <group.icon
                    size={18}
                    strokeWidth={2}
                    className={`shrink-0 transition ${isGroupActive ? (dark ? 'text-white' : 'text-primary') : iconInactiveCls}`}
                  />
                  {!mini && (
                    <span className="truncate flex-1 text-left">{group.label}</span>
                  )}
                  {!mini && (
                    <ChevronRight
                      size={15}
                      className={`shrink-0 text-slate-400 transition-transform duration-200 ${open ? 'rotate-90' : ''}`}
                    />
                  )}
                  {isGroupActive && !mini && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-primary" />
                  )}
                </button>

                {open && (
                  <div className={`ml-3 pl-3 border-l mt-0.5 mb-1 space-y-0.5 ${dark ? 'border-white/10' : 'border-red-100'}`}>
                    {group.children.map((child) => (
                      <NavLink
                        key={child.label + child.path}
                        to={child.path}
                        onClick={onClose}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition ${
                            isActive
                              ? 'text-white bg-accent-gradient'
                              : `${textNavCls} ${hoverNavCls}`
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <child.icon size={14} strokeWidth={2} className="shrink-0" />
                            <span className="truncate">{child.label}</span>
                            {isActive && (
                              <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white shrink-0" />
                            )}
                          </>
                        )}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        {/* Bottom — user card */}
        <div className="shrink-0 px-2.5 pb-2.5 pt-1">
          <div
            className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 ${
              dark ? 'rd-border-gradient-night-soft' : 'rd-border-gradient-soft'
            }`}
          >
            {user?.profileImage ? (
              <span className={`h-9 w-9 shrink-0 overflow-hidden rounded-full ring-2 ${dark ? 'ring-white/15' : 'ring-red-100'}`}>
                <img src={user.profileImage} alt={user?.displayName} className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />
              </span>
            ) : (
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${dark ? 'bg-slate-700 text-slate-300' : 'bg-slate-100 text-slate-400'}`} role="img" aria-label={`${user?.displayName || 'User'} photo not provided`}>
                <UserRound className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
              </span>
            )}
            {!mini && (
              <div className="min-w-0 flex-1">
                <p className={`truncate text-sm font-semibold leading-tight ${textPrimaryCls}`}>
                  {user?.displayName || user?.username}
                </p>
                <p className={`truncate text-[11px] leading-tight ${mutedCls}`}>
                  {roleLabel(role)}
                </p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  )
}