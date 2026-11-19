import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2, MessageSquare } from 'lucide-react'
import api from '../api/client'
import '../components/messages/messages-premium.css'

export default function MessageThread() {
  const { id } = useParams()
  const [state, setState] = useState({ loading: true, connectionId: '', name: '', error: '' })

  useEffect(() => {
    let active = true
    const resolve = async () => {
      setState({ loading: true, connectionId: '', name: '', error: '' })
      try {
        const [summaryRes, connectionRes] = await Promise.all([
          api.get('/chat/summary'),
          api.get('/connection'),
        ])
        const summaries = Array.isArray(summaryRes.data?.summaries) ? summaryRes.data.summaries : []
        const connections = Array.isArray(connectionRes.data?.connections) ? connectionRes.data.connections : []
        const summary = summaries.find((item) => String(item.otherUserId) === id || String(item.connectionId) === id)
        const connection = connections.find((item) => String(item.connectionId) === id || String(item.otherUser?.id) === id)
        const connectionId = connection?.connectionId || summary?.connectionId || ''
        const other = connection?.otherUser
        const name = other?.displayName || other?.username || other?.name || (summary?.otherUserId ? `Member ${summary.otherUserId}` : '')
        if (!active) return
        if (!connectionId) {
          setState({ loading: false, connectionId: '', name, error: 'That conversation is not available.' })
          return
        }
        setState({ loading: false, connectionId, name, error: '' })
      } catch (err) {
        if (!active) return
        setState({ loading: false, connectionId: '', name: '', error: err?.message || 'Conversation could not load.' })
      }
    }
    resolve()
    return () => { active = false }
  }, [id])

  if (state.loading) {
    return (
      <div className="px-msg-surface px-cine-page px-cine-empty h-full" data-px-reveal role="status">
        <div className="px-cine-card px-cine-card--pad flex flex-col items-center gap-3">
          <Loader2 className="h-7 w-7 animate-spin text-[color:var(--c-crimson)]" aria-hidden="true" />
          <p className="px-cine-copy">Opening conversation…</p>
        </div>
      </div>
    )
  }

  if (state.error) {
    return (
      <div className="px-msg-surface px-cine-page px-cine-empty h-full" data-px-reveal>
        <div className="px-cine-card px-cine-card--pad w-full max-w-md text-center">
          <span className="rd-msg-blush mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-[color:var(--c-crimson)]">
            <MessageSquare className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="px-msg-heading mt-4 text-lg font-semibold">Conversation unavailable</h3>
          <p className="mt-1 text-sm text-slate-500">{state.error}</p>
          <Link to="/connection" className="mt-6 inline-flex items-center gap-2 rounded-full bg-[color:var(--c-crimson)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[color:var(--c-crimson-hover)]">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Open messages
          </Link>
        </div>
      </div>
    )
  }

  return <Navigate to={`/connection?connection=${encodeURIComponent(state.connectionId)}`} replace />
}
