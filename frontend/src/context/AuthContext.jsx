import { createContext, useContext, useEffect, useState } from 'react'
import api from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    // Failsafe: ProtectedRoute blocks on `ready`, one boot-time /me call that
    // neither settles nor dies would otherwise leave every protected page on
    // the Loading screen forever. Releasing it late just lets the guard make
    // its normal decision (dashboard or the login redirect).
    const bootTimer = setTimeout(() => setReady(true), 12000)

    const token = localStorage.getItem('roadnet_token')
    // Registration intentionally returns no token until the email is verified;
    // guard against the literal string "null" being persisted by an older build
    // (localStorage.setItem coerces null to "null"), which produced
    // "Authorization: Bearer null" and a confusing 401 on profile completion.
    if (!token || token === 'null') {
      localStorage.removeItem('roadnet_token')
      setReady(true)
      clearTimeout(bootTimer)
      return
    }
    try {
      const cached = JSON.parse(localStorage.getItem('roadnet_user') || 'null')
      if (cached) setUser(cached)
    } catch {
      /* ignore malformed cache */
    }
    api
      .get('/me')
      .then((res) => {
        setUser(res.data)
        localStorage.setItem('roadnet_user', JSON.stringify(res.data))
      })
      .catch((error) => {
        const status = error.response?.status
        // A forced-password session is refused everywhere except the change
        // endpoint. That refusal is not a lost session: keep the token so the
        // user can reach the change screen instead of bouncing them to login.
        if (status === 403 && error.response?.data?.code === 'PASSWORD_CHANGE_REQUIRED') {
          setUser((prev) => (prev ? { ...prev, mustChangePassword: true } : prev))
          return
        }
        if (status === 401 || status === 403) {
          localStorage.removeItem('roadnet_token')
          localStorage.removeItem('roadnet_user')
          setUser(null)
        }
        // Transient failures (backend restarting / network blip) keep the
        // session and the cached profile instead of force-logging-out.
      })
      .finally(() => {
        setReady(true)
        clearTimeout(bootTimer)
      })
  }, [])

  const login = (data) => {
    // A missing token means the server has not issued a session yet (e.g. the
    // account still needs email verification). Never persist a null token:
    // doing so sent "Bearer null" on every later request and surfaced as
    // "Authentication is required" when completing the profile.
    const token = typeof data?.token === 'string' && data.token.trim() ? data.token : null
    if (!token) return false
    localStorage.setItem('roadnet_token', token)
    localStorage.setItem('roadnet_user', JSON.stringify(data.user))
    setUser(data.user)
    // A fresh token from the server means the session is valid right now; the
    // guard's Loading gate is released so the redirect lands on the role
    // dashboard immediately instead of waiting on a stale boot-time /me call.
    setReady(true)
    return true
  }

  /**
   * Everything tied to *who is signed in*.
   *
   * Only the token and the cached profile used to be removed, which left the
   * intended destination, the queued like and the half-finished setup draft on
   * the device. The next person to sign in on a shared machine was redirected to
   * the previous member's page and had a like applied in their name. The theme
   * and sidebar keys are device preferences, so they stay.
   */
  const clearSession = () => {
    const SESSION_KEYS = [
      'roadnet_token',
      'roadnet_user',
      'roadnet_intended_destination',
      'roadnet_pending_reaction',
      'roadnet_setup_draft',
      'roadnet_remembered_identifier',
      // A link-code invite belongs to the person who opened it, not to the next
      // account that signs in on this device.
      'roadnet_ref_code',
      'roadnet_ref_meta',
    ]
    for (const key of SESSION_KEYS) localStorage.removeItem(key)
    try {
      sessionStorage.removeItem('roadnet_pending_reaction')
    } catch { /* ignore */ }
  }

  // Ends the session everywhere: the server invalidates the token, so every tab
  // and every portal stops working, not just this one.
  //
  // The local clear is synchronous so callers can navigate immediately, and the
  // revoke carries the token explicitly because the storage it lives in is gone
  // by the time the request is sent.
  const logout = () => {
    const token = localStorage.getItem('roadnet_token')
    clearSession()
    setUser(null)
    if (token) {
      api.post('/auth/logout', null, { headers: { Authorization: `Bearer ${token}` } })
        .catch(() => { /* the session is already dropped locally */ })
    }
  }

  // Another tab signed out: drop this one too. Without this the member stays
  // "logged in" on every other open tab until they reload.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'roadnet_token' && !e.newValue) {
        clearSession()
        setUser(null)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const setUserData = (data) => {
    localStorage.setItem('roadnet_user', JSON.stringify(data))
    setUser(data)
  }

  const refreshUser = () =>
    api.get('/me').then((res) => {
      setUserData(res.data)
      return res.data
    })

  const value = { user, role: user?.role, ready, login, logout, setUserData, refreshUser }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}