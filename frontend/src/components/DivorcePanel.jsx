import { useCallback, useEffect, useRef, useState } from 'react'
import { HeartOff, Check, X, Loader2, Clock, ShieldAlert } from 'lucide-react'
import { getDivorceState, initiateDivorce, cancelDivorce, acceptDivorce } from '../api/divorce'

/**
 * Ending a connection, by request.
 *
 * Opening a request changes nothing by itself: the connection stays active and
 * the same thread stays writable so both people can talk the decision through.
 * It ends only when the other person accepts it, or when the deadline passes
 * and the server accepts it on their behalf — and only the person who opened it
 * can withdraw it.
 */

function remaining(ms) {
  if (ms == null) return ''
  if (ms <= 0) return 'any moment now'
  const total = Math.floor(ms / 1000)
  const d = Math.floor(total / 86400)
  const h = Math.floor((total % 86400) / 3600)
  const m = Math.floor((total % 3600) / 60)
  if (d > 0) return `${d}d ${h}h left`
  if (h > 0) return `${h}h ${m}m left`
  return `${m}m left`
}

export default function DivorcePanel({ connectionId, otherUser, socket, onClosed, onToast }) {
  const [state, setState] = useState(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const announced = useRef(false)

  const load = useCallback(() => {
    if (!connectionId) return
    getDivorceState(connectionId)
      .then((res) => setState(res.data || null))
      // No answer means nothing is open, which is the normal case.
      .catch(() => setState(null))
  }, [connectionId])

  useEffect(() => {
    load()
  }, [load])

  // Live updates: the other person's decision reaches this thread over the same
  // socket the chat uses, so nobody has to refresh to learn it ended.
  useEffect(() => {
    if (!socket) return undefined
    const off = socket.onEvent?.((ev) => {
      if (!ev || ev.type !== 'divorce_state' || ev.connectionId !== connectionId) return
      if (ev.status === 'ACCEPTED' || ev.status === 'AUTO_ACCEPTED') {
        if (announced.current) return
        announced.current = true
        onToast?.(ev.status === 'AUTO_ACCEPTED'
          ? 'The request expired, so your connection has ended.'
          : 'Your connection has ended.')
        onClosed?.()
        return
      }
      load()
    })
    return () => (typeof off === 'function' ? off() : undefined)
  }, [socket, connectionId, load, onClosed, onToast])

  // The deadline only ever moves in one direction; tick so the countdown does
  // not sit still while the panel is open.
  useEffect(() => {
    if (!state?.request || state.request.status !== 'PENDING') return undefined
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [state?.request?.status])

  const act = async (fn, successMsg) => {
    setBusy(true)
    setError('')
    try {
      const res = await fn()
      if (successMsg) onToast?.(successMsg)
      load()
      // Accepting ends the connection outright; the thread leaves the list.
      if (res?.data?.connectionActive === false) {
        if (!announced.current) {
          announced.current = true
          onClosed?.()
        }
      }
    } catch (e) {
      setError(e.response?.data?.message || e.message || 'That did not work. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const request = state?.request || null
  const pending = !!request && request.status === 'PENDING'
  const ended = !!request && (request.status === 'ACCEPTED' || request.status === 'AUTO_ACCEPTED')
    || state?.connectionActive === false
  const iAmInitiator = !!request && request.requestedByMe === true
  const deadlineLeft = request?.deadlineAtEpochMs != null
    ? request.deadlineAtEpochMs - now
    : null

  // ── already ended: confirm it rather than showing a dead thread ────────────
  if (ended && state?.connectionActive === false) {
    return (
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
        <p className="text-sm font-semibold text-slate-800">This connection has ended</p>
        <p className="mt-0.5 text-xs text-slate-500">
          {request?.status === 'AUTO_ACCEPTED'
            ? 'The request expired without a reply, so it was accepted automatically.'
            : 'You are no longer connected.'}
        </p>
        <button
          onClick={() => onClosed?.()}
          className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          Back to connections
        </button>
      </div>
    )
  }

  // ── pending: the respondent decides, the initiator waits ───────────────────
  if (pending) {
    const countdown = deadlineLeft == null ? null : remaining(deadlineLeft)
    if (iAmInitiator) {
      return (
        <div className="border-b border-amber-100 bg-amber-50/60 px-4 py-3">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-900">
            <Clock className="h-3.5 w-3.5" />
            Waiting for {otherUser?.displayName || 'them'} to respond
          </p>
          <p className="mt-0.5 text-xs text-amber-800">
            Your chat stays open while they decide.
            {countdown && countdown !== 'any moment now'
              ? ` If there is no reply, the connection ends ${countdown.replace(' left', ' from now')}.`
              : ' If there is no reply, the connection ends shortly.'}
          </p>
          {error && <p className="mt-1.5 text-xs font-medium text-red-700">{error}</p>}
          <button
            onClick={() => act(() => cancelDivorce(request.id), 'Request withdrawn. Your connection continues.')}
            disabled={busy}
            className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-50 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
            Cancel request
          </button>
        </div>
      )
    }
    return (
      <div className="border-b border-red-100 bg-red-50/60 px-4 py-3">
        <p className="text-sm font-semibold text-red-800">
          {otherUser?.displayName || 'This person'} asked to end your connection
        </p>
        <p className="mt-0.5 text-xs text-red-700">
          Your chat stays open while you decide.
          {countdown && countdown !== 'any moment now'
            ? ` With no reply, it ends automatically in ${countdown.replace(' left', '')}.`
            : ' With no reply, it ends shortly.'}
        </p>
        {error && <p className="mt-1.5 text-xs font-medium text-red-700">{error}</p>}
        <div className="mt-2.5 flex flex-wrap gap-2">
          <button
            onClick={() => act(() => acceptDivorce(request.id), 'Connection ended.')}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
            Accept &amp; end connection
          </button>
          {deadlineLeft != null && (
            <span className="inline-flex items-center gap-1 self-center text-[11px] font-medium text-red-600">
              <Clock className="h-3 w-3" /> {countdown || '—'}
            </span>
          )}
        </div>
      </div>
    )
  }

  // ── nothing pending: offer the action ──────────────────────────────────────
  if (!open) {
    return (
      <div className="flex justify-end px-4 pt-2">
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-400 transition hover:bg-red-50 hover:text-red-600"
          title="Ask to end this connection"
        >
          <HeartOff className="h-3.5 w-3.5" /> Divorce
        </button>
      </div>
    )
  }

  return (
    <div className="border-b border-red-100 bg-white px-4 py-3">
      <p className="text-sm font-semibold text-slate-900">Ask to end this connection</p>
      <p className="mt-0.5 text-xs text-slate-500">
        {otherUser?.displayName || 'They'} can accept it, or it is accepted automatically if there is no
        reply within {state?.deadlineDays || 7} days. Your chat stays open until then.
      </p>
      {error && <p className="mt-1.5 text-xs font-medium text-red-700">{error}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          onClick={() => act(() => initiateDivorce(connectionId), 'Request sent.')}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <HeartOff className="h-3.5 w-3.5" />}
          Send request
        </button>
        <button
          onClick={() => { setOpen(false); setError('') }}
          className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Keep connection
        </button>
        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
          <ShieldAlert className="h-3 w-3" />
          Need out now? Safety &rarr; Block works immediately.
        </span>
      </div>
    </div>
  )
}
