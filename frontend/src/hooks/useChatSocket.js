import { useCallback, useEffect, useRef, useState } from 'react'

export default function useChatSocket() {
  const wsRef = useRef(null)
  const listenersRef = useRef(new Set())
  const [connected, setConnected] = useState(false)
  const [onlineUsers, setOnlineUsers] = useState({})

  const send = useCallback((obj) => {
    const ws = wsRef.current
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(obj))
      return true
    }
    return false
  }, [])

  useEffect(() => {
    const listeners = listenersRef.current
    let closed = false
    let retryTimer = null
    let tries = 0

    const connect = () => {
      if (closed) return
      const token = localStorage.getItem('roadnet_token') || ''
      const proto = window.location.protocol === 'https:' ? 'wss' : 'ws'
      const ws = new WebSocket(`${proto}://${window.location.host}/ws/chat?token=${encodeURIComponent(token)}`)
      wsRef.current = ws

      ws.onopen = () => {
        tries = 0
        setConnected(true)
      }

      ws.onmessage = (e) => {
        let ev
        try {
          ev = JSON.parse(e.data)
        } catch {
          return
        }
        if (!ev || !ev.type) return
        if (ev.type === 'presence') {
          setOnlineUsers((prev) => ({ ...prev, [ev.userId]: !!ev.online }))
        }
        listenersRef.current.forEach((fn) => {
          try {
            fn(ev)
          } catch {
            /* ignore listener errors */
          }
        })
      }

      ws.onclose = () => {
        setConnected(false)
        if (!closed) {
          tries += 1
          retryTimer = setTimeout(connect, Math.min(3000 * tries, 15000))
        }
      }

      ws.onerror = () => {
        try {
          ws.close()
        } catch {
          /* noop */
        }
      }
    }

    connect()
    return () => {
      closed = true
      clearTimeout(retryTimer)
      try {
        wsRef.current?.close()
      } catch {
        /* noop */
      }
      listeners.clear()
    }
  }, [])

  const onEvent = useCallback((fn) => {
    listenersRef.current.add(fn)
    return () => listenersRef.current.delete(fn)
  }, [])

  return { connected, onlineUsers, send, onEvent }
}