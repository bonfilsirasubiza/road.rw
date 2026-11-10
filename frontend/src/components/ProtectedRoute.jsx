import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import roadnetLogo from '../assets/logo.png'
import RoadNetLogoSvg from './RoadNetLogoSvg'
import { ROLES } from '../config/nav'
import {
  endSetupCompletion,
  intendedDestination,
  isSetupCompletionInFlight,
  peekIntended,
  rememberIntended,
} from '../utils/authRedirect'

const isStaff = (user) => !!(user.role && ROLES.includes(user.role))

const memberHome = (user) => (user.profileCompleted ? '/discover' : '/setup')

export default function ProtectedRoute({ require, requireAdmin, children }) {
  const { user, ready } = useAuth()
  const location = useLocation()

  // The wizard holds this flag only while its post-completion navigation is in
  // flight. Once the router has genuinely left /setup the transition is done, so
  // the flag is released here and the guard behaves normally again.
  useEffect(() => {
    if (location.pathname !== '/setup') endSetupCompletion()
  }, [location.pathname])

  if (!ready) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-brand-50 flex flex-col items-center justify-center gap-4">
        <img src={roadnetLogo} alt="ROAD.rw" className="h-14 w-14 object-contain" />
        <p className="text-slate-400 text-sm">Loading...</p>
      </div>
    )
  }

  if (!user) {
    // Persist the interrupted page so it survives the login / verification /
    // setup pages, not just the router state of this single navigation.
    rememberIntended(intendedDestination(location))
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  const staff = isStaff(user)

  // Forced password change. A Road Manager provisioned this account and the
  // temporary password was emailed in plaintext, so nothing else is reachable
  // until the holder picks their own. This sits above the account-type routing
  // because the obligation applies to every portal: a staff or provider account
  // created with a temporary password is just as exposed.
  //
// /change-password is the one escape hatch from this redirect, otherwise it
  // would loop. /setup must be exempt too, otherwise a fresh account deadlocks:
  // /change-password bounces to /setup for lacking a completed profile, and
  // /setup bounces straight back here.
  const isForcedChangeScreen = location.pathname === '/change-password'

  if (user.mustChangePassword && !isForcedChangeScreen) {
    return <Navigate to="/change-password" replace />
  }

  // Provider portal — only PROVIDER accounts may render children.
  if (require === 'provider') {
    if (staff) return <Navigate to="/admin/dashboard" replace />
    if (user.accountType === 'PROVIDER') return <Outlet />
    if (user.accountType === 'ORGANISATION_AGENCY') return <Navigate to="/organization/dashboard" replace />
    return <Navigate to={memberHome(user)} replace />
  }

  // Organization portal — only ORGANISATION_AGENCY accounts may render children.
  if (require === 'organization') {
    if (staff) return <Navigate to="/admin/dashboard" replace />
    if (user.accountType === 'ORGANISATION_AGENCY') return <Outlet />
    if (user.accountType === 'PROVIDER') return <Navigate to="/provider/dashboard" replace />
    return <Navigate to={memberHome(user)} replace />
  }

  // Admin portal — only staff / admin roles may render children.
  if (requireAdmin) {
    if (staff) return <Outlet />
    if (user.accountType === 'PROVIDER') return <Navigate to="/provider/dashboard" replace />
    if (user.accountType === 'ORGANISATION_AGENCY') return <Navigate to="/organization/dashboard" replace />
    return <Navigate to={memberHome(user)} replace />
  }

  // Default: member portal / generic protected pages.
  // Privileged accounts never render member pages.
  if (user.accountType === 'PROVIDER' && !location.pathname.startsWith('/provider')) {
    return <Navigate to="/provider/dashboard" replace />
  }

  if (
    user.accountType === 'ORGANISATION_AGENCY' &&
    !location.pathname.startsWith('/organization')
  ) {
    return <Navigate to="/organization/dashboard" replace />
  }

  if (staff && !location.pathname.startsWith('/admin')) {
    return <Navigate to="/admin/dashboard" replace />
  }

  if (
    user.role === 'USER' &&
    !user.profileCompleted &&
    location.pathname !== '/setup' &&
    !isForcedChangeScreen
  ) {
    return <Navigate to="/setup" replace />
  }

  if (user.profileCompleted && location.pathname === '/setup') {
    // The wizard completes the profile and then navigates to whatever the member
    // was originally trying to reach. This guard renders in the same pass, from
    // the still-current `/setup` location, so redirecting here would `replace`
    // that navigation and silently drop the intended destination — every member
    // who signed up from a CTA would land somewhere they never asked for. While
    // the wizard owns the transition the guard stays out of the way; the intent
    // is read (not consumed) as a second line of defence for a stale render.
    if (isSetupCompletionInFlight()) return children ?? <Outlet />
    return <Navigate to={peekIntended() || '/discover'} replace />
  }

  // Layout-route children render through Outlet; a directly-wrapped page (the
  // forced change screen) arrives as an element instead. Supporting both keeps
  // single pages from having to invent a wrapper route that renders nothing.
  return children ?? <Outlet />
}