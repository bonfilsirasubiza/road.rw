import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { rememberIntended, sanitizeAuthPath, sanitizeReturnTo } from '../../utils/authRedirect'
import AuthPrompt from './AuthPrompt'

/**
 * Auth gate for the public landing page.
 *
 * A visitor can click almost anything on the marketing site — a hub card, an
 * event, "browse experiences" — and every one of those destinations lives
 * behind `ProtectedRoute`. Without this, the visitor is silently bounced to a
 * bare login page that never mentions what they were trying to reach, and after
 * signing in they land on a generic dashboard instead of the thing they chose.
 *
 * `requireAuth` therefore:
 *   1. lets a signed-in member straight through to the destination;
 *   2. for an anonymous visitor, records the destination, then opens a prompt
 *      offering Register (primary) or Login, instead of navigating away;
 *   3. sends the visitor to the chosen auth screen, carrying the destination so
 *      `postAuthTarget` returns them to it once they are authenticated.
 *
 * The destination is written to sessionStorage *and* to router state, because
 * the register flow spans a page-level verification-email step that would
 * otherwise lose router state.
 */
export default function useLandingAuth() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [pending, setPending] = useState(null)

  const requireAuth = useCallback(
    (to) => {
      // Every landing CTA comes through the shared allow-list first, so a
      // destination that is off-router (or tampered with) can never become a
      // navigation target.
      const target = sanitizeReturnTo(to)
      if (!target) return
      // Signed in: no prompt, straight to the destination.
      if (user) {
        navigate(target)
        return
      }
      setPending(target)
    },
    [navigate, user],
  )

  /** Sends the visitor to an auth screen while preserving the intent. */
  const proceedTo = useCallback(
    (authPath) => {
      if (!pending) return
      rememberIntended(pending)
      setPending(null)
      // The auth screen is chosen by the prompt (register or login); the
      // destination rides along as ?redirect= so it survives a reload, and in
      // router state for the immediate hop.
      //
      // Note: this must be sanitizeAuthPath, not sanitizeReturnTo. The latter
      // refuses auth pages on purpose (they are never a *return* target), which
      // made '/register' resolve to null and fall through to '/login' — the
      // "Create account" button quietly became "Sign in".
      const safeAuth = sanitizeAuthPath(authPath) || '/login'
      const redirect = encodeURIComponent(pending)
      const next = safeAuth.includes('?') ? `${safeAuth}&redirect=${redirect}` : `${safeAuth}?redirect=${redirect}`
      navigate(next, { state: { from: { pathname: pending } } })
    },
    [navigate, pending],
  )

  const cancel = useCallback(() => setPending(null), [])

  return {
    /** Wrap this around any element that targets a member-only destination. */
    requireAuth,
    /** Render once, near the root of the landing page. */
    authPrompt: <AuthPrompt target={pending} onChoose={proceedTo} onCancel={cancel} />,
  }
}