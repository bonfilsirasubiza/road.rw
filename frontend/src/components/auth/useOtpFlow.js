import { useCallback, useEffect, useState } from 'react'
import api from '../../api/client'

const FLOWS = {
  email: {
    sendPath: '/auth/verify-email/send',
    verifyPath: '/auth/verify-email',
    sendBody: (target) => ({ email: target }),
    verifyBody: (target, code) => ({ email: target, code }),
  },
  phone: {
    sendPath: '/auth/verify-phone/send',
    verifyPath: '/auth/verify-phone',
    sendBody: (target) => ({ phone: target }),
    verifyBody: (target, code) => ({ phone: target, code }),
  },
}

export default function useOtpFlow({ channel }) {
  const cfg = FLOWS[channel]
  const [target, setTarget] = useState('')
  const [code, setCode] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [sending, setSending] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState('')
  const [lastSend, setLastSend] = useState(null)

  useEffect(() => {
    if (cooldown <= 0) return undefined
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000)
    return () => clearInterval(t)
  }, [cooldown])

  const send = useCallback(
    async (override) => {
      const value = (override ?? target ?? '').trim()
      setSending(true)
      setError('')
      try {
        const { data } = await api.post(cfg.sendPath, cfg.sendBody(value))
        setCode('')
        setCooldown(data.resendAfterSeconds || 0)
        setLastSend(data)
        return data
      } catch (err) {
        setError(err.message || 'Could not send the code. Please try again.')
        throw err
      } finally {
        setSending(false)
      }
    },
    [cfg, target]
  )

  const markSent = useCallback(
    (info) => {
      setLastSend({ sent: true, channel, ...(info || {}) })
    },
    [channel]
  )

  const verify = useCallback(async () => {
    setVerifying(true)
    setError('')
    try {
      const { data } = await api.post(cfg.verifyPath, cfg.verifyBody(target, code))
      return data
    } catch (err) {
      setError(err.message || 'That code did not work. Please try again.')
      throw err
    } finally {
      setVerifying(false)
    }
  }, [cfg, target, code])

  const reset = useCallback(() => {
    setTarget('')
    setCode('')
    setCooldown(0)
    setError('')
    setLastSend(null)
  }, [])

  return {
    target,
    setTarget,
    code,
    setCode,
    cooldown,
    sending,
    verifying,
    error,
    lastSend,
    send,
    markSent,
    verify,
    reset,
  }
}