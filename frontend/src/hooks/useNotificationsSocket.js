import { useEffect, useRef } from 'react'

function post(type, detail) {
  window.dispatchEvent(new CustomEvent(type, { detail }))
}

/**
 * Keeps a single authenticated socket open for the whole session.
 *
 * The backend pushes notifications, road-manager events, and chat activity over
 * this same socket, so a dropped connection means the member sees nothing until
 * the retry lands. Two things follow from that:
 *   - the reconnect backoff stays short and caps low instead of the usual
 *     15-30s climb, so a brief network blip is invisible rather than a long
 *     stretch of silence;
 *   - a heartbeat detects half-open connections, which produce no `close`
 *     event and would otherwise leave the socket silently dead until the tab is
 *     reloaded.
 */
export default function useNotificationsSocket() {
  const wsRef = useRef(null)

  useEffect(() => {
    let closed = false
    let retryTimer = null
    let heartbeat = null
    let tries = 0

    const stopHeartbeat = () => {
      if (heartbeat) {
        clearInterval(heartbeat)
        heartbeat = null
      }
    }

    const startHeartbeat = (ws) => {
      stopHeartbeat()
      heartbeat = setInterval(() => {
        // `pong` never arrives while the link is broken, but a send on a dead
        // socket surfaces as a `close`, which triggers the reconnect below.
        if (ws.readyState === WebSocket.OPEN) {
          try {
            ws.send(JSON.stringify({ type: 'ping' }))
          } catch {
            /* noop */
          }
        }
      }, 25000)
    }

    const connect = () => {
      if (closed) return
      const token = localStorage.getItem('roadnet_token') || ''
      const proto = window.location.protocol === 'https:' ? 'wss' : 'ws'
      const ws = new WebSocket(`${proto}://${window.location.host}/ws/chat?token=${encodeURIComponent(token)}`)
      wsRef.current = ws

      ws.onopen = () => {
        tries = 0
        startHeartbeat(ws)
        try {
          ws.send(JSON.stringify({ type: 'ping' }))
        } catch {
          /* noop */
        }
      }

      ws.onmessage = (e) => {
        let ev
        try {
          ev = JSON.parse(e.data)
        } catch {
          return
        }
        if (!ev || !ev.type) return
        if (ev.type === 'notification') {
          post('roadnet:notification', ev)
        } else if (ev.type === 'road-manager') {
          post('roadnet:road-manager', ev)
        } else if (ev.type === 'message' || ev.type === 'message_ack') {
          post('roadnet:chat-activity', ev)
        } else if (ev.type === 'badges') {
          // Reputation/wealth levels recomputed server-side after a wallet,
          // card, booking or subscription transaction.
          post('roadnet:badges', ev)
        }
      }

      ws.onclose = () => {
        stopHeartbeat()
        if (!closed) {
          tries += 1
          retryTimer = setTimeout(connect, Math.min(500 * 2 ** (tries - 1), 4000))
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
      stopHeartbeat()
      try {
        wsRef.current?.close()
      } catch {
        /* noop */
      }
    }
  }, [])
}