import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getPostAuthRedirect } from '../utils/authRedirect'

/**
 * Sends a visitor through auth while preserving where they were.
 *
 * The landing page has its own prompt-driven flow (`useLandingAuth`), but any
 * action that only *appears* once you are signed in — liking a moment from a
 * public card, sending a chat reaction — can still meet a lapsed session on a
 * gated page. Those call sites need the same guarantee the landing CTAs have:
 * remember the destination, then hand it to `getPostAuthRedirect`, which is the
 * single validator that decides the post-login landing page.
 *
 * @returns {(target: string) => void} redirect helper for a member-only path
 */
export default function useRequireAuthRedirect() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  return useCallback(
    (target) => {
      navigate(getPostAuthRedirect(target, { isAuthenticated: !!user, navigate, location }))
    },
    [user, navigate, location],
  )
}
