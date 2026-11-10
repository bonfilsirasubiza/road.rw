import { useCallback, useEffect, useRef, useState } from 'react'
import api from '../api/client'

/**
 * The free-plan message allowance: 10 messages per day.
 *
 * The day boundary is midnight UTC, fixed by the server and echoed back as
 * `resetAt`, so the composer can unlock itself without a reload the moment the
 * window rolls over. `blocked` is derived from `remaining` and `resetAt`
 * together — it must clear at the boundary, not only on the next poll. The hook
 * is never trusted for enforcement: the server counts, this only mirrors what it
 * reports.
 *
 * Polling `/chat/limits` keeps the on-screen number in step with the server
 * rather than drifting from local arithmetic.
 */

const POLL_MS = 60_000
const TICK_MS = 1_000

const UNLIMITED = { unlimited: true, limit: null, remaining: null, resetAt: null, lifetime: false, upgradeDirective: null }

export default function useMessageQuota({ poll = true } = {}) {
  const [quota, setQuota] = useState(UNLIMITED)
  const [now, setNow] = useState(() => Date.now())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const resetting = useRef(false)

  const load = useCallback(async () => {
    try {
      const res = await api.get('/chat/limits')
      const data = res.data || {}
      setQuota({
        unlimited: Boolean(data.unlimited),
        limit: data.limit ?? null,
        remaining: data.remaining ?? null,
        resetAt: data.resetAt || null,
        lifetime: Boolean(data.lifetime),
        upgradeDirective: data.upgradeDirective || null
      })
      setError(null)
    } catch (err) {
      // Not being able to read the counter must not block sending, so the hook
      // reports it and falls back to "no known limit". The server still enforces.
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!poll || quota.unlimited) return undefined
    const timer = setInterval(load, POLL_MS)
    return () => clearInterval(timer)
  }, [load, poll, quota.unlimited])

  // One local tick drives the countdown, so the display counts down smoothly
  // instead of jumping once a minute with the poll.
  useEffect(() => {
    if (quota.unlimited || !quota.resetAt) return undefined
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(timer)
  }, [quota.unlimited, quota.resetAt])

  const resetMs = quota.resetAt ? new Date(quota.resetAt).getTime() - now : null
  const expired = resetMs != null && resetMs <= 0

  // Re-read exactly once when the window rolls over, then stop ticking until the
  // server sends a new resetAt.
  useEffect(() => {
    if (!expired || resetting.current) return
    resetting.current = true
    load().finally(() => {
      resetting.current = false
    })
  }, [expired, load])

  const secondsLeft = Math.max(0, Math.floor((resetMs ?? 0) / 1000))

  return {
    quota,
    loading,
    error,
    resetAt: quota.resetAt,
    secondsLeft,
    countdown: formatCountdown(secondsLeft),
    /** True while today's window is closed: spent, and not yet past resetAt. */
    blocked: !quota.unlimited && quota.remaining != null && quota.remaining <= 0 && !expired,
    refresh: load
  }
}

/** `23:59` while it is short, `1h 04m` once it is not. */
export function formatCountdown(totalSeconds) {
  const seconds = Math.max(0, Number(totalSeconds) || 0)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, '0')}m`
  if (minutes > 0) return `${minutes}:${String(secs).padStart(2, '0')}`
  return `${secs}s`
}