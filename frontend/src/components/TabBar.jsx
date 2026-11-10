import { useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { navGroupsForRole, NAV_GROUPS } from '../config/nav'

export default function TabBar() {
  const { role } = useAuth()
  const location = useLocation()
  const groups = navGroupsForRole(role)

  const activeGroup = groups.find((g) =>
    g.children.some(
      (c) => location.pathname === c.path || location.pathname.startsWith(c.path + '/')
    )
  ) || groups[0]

  return (
    <div className="border-b border-line bg-ink-800/70 backdrop-blur sticky top-16 z-10">
      <div className="flex overflow-x-auto admin-scroll">
        {groups.map((group) => {
          const isActive = activeGroup?.id === group.id
          return (
            <TabItem key={group.id} group={group} isActive={isActive} />
          )
        })}
      </div>

      {activeGroup && activeGroup.children.length > 1 && (
        <div className="flex items-center gap-1.5 px-4 lg:px-6 py-2 border-t border-line/50 overflow-x-auto admin-scroll">
          {activeGroup.children.map((child) => (
            <NavLink
              key={child.path}
              to={child.path}
              className={({ isActive }) =>
                `flex items-center gap-1.5 whitespace-nowrap rounded-none border-b-2 px-3 py-1.5 text-[13px] font-medium transition shrink-0 ${
                  isActive
                    ? 'border-primary text-slate-400'
                    : 'border-transparent text-slate-400 hover:text-white hover:bg-ink-600'
                }`
              }
            >
              <child.icon size={14} strokeWidth={2} />
              <span>{child.label}</span>
            </NavLink>
          ))}
        </div>
      )}
    </div>
  )
}

function TabItem({ group, isActive }) {
  const ref = useRef(null)

  useEffect(() => {
    if (isActive && ref.current) {
      ref.current.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
    }
  }, [isActive])

  if (group.children.length === 1) {
    return (
      <NavLink
        ref={ref}
        to={group.children[0].path}
        className={({ isActive: linkActive }) =>
          `relative flex items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-medium transition shrink-0 ${
            linkActive
              ? 'text-white'
: 'text-slate-400 hover:text-white'
          }`
        }
      >
        {({ isActive: linkActive }) => (
          <>
            <group.icon size={16} strokeWidth={2} />
            <span>{group.children[0].label}</span>
            {(linkActive || isActive) && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-brand-gradient" />
            )}
          </>
        )}
      </NavLink>
    )
  }

  return (
    <button
      ref={ref}
      className={`relative flex items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-medium transition shrink-0 ${
        isActive
          ? 'text-white'
          : 'text-slate-400 hover:text-slate-200'
      }`}
    >
      <group.icon size={16} strokeWidth={2} />
      <span>{group.label}</span>
      {isActive && (
        <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-brand-gradient" />
      )}
    </button>
  )
}
