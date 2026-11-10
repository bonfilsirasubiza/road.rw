import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import api, { API_ERROR_EVENT } from '../api/client'
import { useAuth } from './AuthContext'

/**
 * The client's mirror of the server's plan matrix.
 *
 * Every lock icon, disabled button and upgrade prompt reads `can()` from here,
 * and the values come from `GET /me/access` — the same `PlanAccessService`
 * matrix the API guards with. The client never re-derives a rule, so a control
 * cannot look locked when the server would allow it (or the reverse).
 *
 * `refresh()` is called after a successful payment, which is what makes locked
 * controls open without a page reload.
 */

const AccessContext = createContext(null)

/** Optimistic defaults so the first paint is not a flash of unlocked controls. */
const DEFAULT_FEATURES = {
  chat_unlimited: false,
  voice_video: false,
  file_share: false,
  road_manager: false,
  passport: false,
  content_management: false,
  admin_panel: false
}

const DEFAULT_QUOTA = { unlimited: false, limit: 10, remaining: 10, resetAt: null, windowHours: 24 }

export function AccessProvider({ children }) {
  const { user } = useAuth()
  const [state, setState] = useState({
    plan: 'free',
    tier: 'FREE',
    role: 'user',
    features: DEFAULT_FEATURES,
    required: {},
    emailVerified: false,
    verification: null,
    messageQuota: DEFAULT_QUOTA,
    walletBalance: 0,
    loaded: false
  })
  const [upgrade, setUpgrade] = useState(null)
  const inflight = useRef(null)

  const refresh = useCallback(
    async ({ silent = true } = {}) => {
      if (inflight.current) return inflight.current
      const request = api
        .get('/me/access')
        .then((res) => {
          const data = res.data || {}
          setState((prev) => ({
            ...prev,
            plan: data.plan || prev.plan,
            tier: data.tier || prev.tier,
            role: data.role || prev.role,
            features: { ...DEFAULT_FEATURES, ...(data.features || {}) },
            required: data.required || {},
            emailVerified: Boolean(data.emailVerified),
            verification: data.verification || null,
            messageQuota: { ...DEFAULT_QUOTA, ...(data.messageQuota || {}) },
            walletBalance: data.walletBalance ?? prev.walletBalance,
            loaded: true
          }))
          return data
        })
        .catch((error) => {
          // A silent refresh must never blank the UI; keep the last good matrix.
          if (!silent) throw error
          setState((prev) => ({ ...prev, loaded: true }))
          return null
        })
        .finally(() => {
          inflight.current = null
        })
inflight.current = request
        return request
      },
    []
  )

  // Refetch whenever the identity changes: on first load and after a payment
  // (refreshUser -> new user object -> this effect fires).
  useEffect(() => {
    if (!user) {
      setState((prev) => ({ ...prev, loaded: true }))
      return
    }
    refresh()
  }, [user, refresh])

  const can = useCallback((feature) => Boolean(state.features[feature]), [state.features])

  /**
   * Opens the upgrade modal for a feature. `required` comes from the server, so
   * the modal never guesses which plan to advertise.
   */
  const requireFeature = useCallback(
    (feature, options = {}) => {
      if (can(feature)) return true
      setUpgrade({
        feature,
        required: state.required[feature] || 'gold',
        reason: options.reason || null,
        context: options.context || null
      })
      return false
    },
    [can, state.required]
  )

  /**
   * Catches the case the client could not: a 403 raised after the page rendered,
   * such as a limit reached mid-session or a plan downgraded elsewhere. The API
   * client broadcasts the code; this opens the same modal a locked click would.
   */
  useEffect(() => {
    function onApiError(event) {
      const { code, details, feature } = event.detail || {}
      if (code === 'PLAN_REQUIRED') {
        setUpgrade({
          feature: details?.feature || feature || 'upgrade',
          required: details?.required || 'gold',
          reason: details?.message || null
        })
        // The server just told us our matrix is stale.
        refresh()
      } else if (code === 'EMAIL_NOT_VERIFIED') {
        // A verification just landed (or lapsed); re-read rather than guess.
        refresh()
      }
    }
    window.addEventListener(API_ERROR_EVENT, onApiError)
    return () => window.removeEventListener(API_ERROR_EVENT, onApiError)
  }, [refresh])

  const value = useMemo(
    () => ({
      ...state,
      can,
      requireFeature,
      refresh,
      openUpgrade: setUpgrade,
      closeUpgrade: () => setUpgrade(null),
      upgrade
    }),
    [state, can, requireFeature, refresh, upgrade]
  )

  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>
}

export function useAccess() {
  return useContext(AccessContext)
}