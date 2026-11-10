import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { Check, Loader2, Lock, Send, X } from 'lucide-react'
import api from '../../api/client'
import { resolveMediaUrl, initialsFor } from '../../config/images'
import { discoverCopy, fill } from '../../content/discoverCopy'

/**
 * 3.3 — focused "Say hello" composer. Chips seed a friendly first line, the
 * textarea holds the rest, and sending persists a real introduction through
 * `POST /introductions` so it appears under Sent/Received on the Introduction
 * page. Introductions require an active subscription, so a member without one
 * is told about it and pointed at the plans instead of losing their message.
 * Traps focus, closes on Escape or a backdrop click, and fits without scrolling.
 */
export default function SayHelloModal({ candidate, onClose, onSent }) {
  const copy = discoverCopy.sayHelloModal
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [checking, setChecking] = useState(true)
  const [subscribed, setSubscribed] = useState(false)
  const inputRef = useRef(null)
  const cardRef = useRef(null)

  const name = candidate?.name || candidate?.displayName || 'this member'
  const rawPhoto = candidate?.photoUrl || candidate?.profileImage
  const photo = rawPhoto ? resolveMediaUrl(rawPhoto) : ''

  useEffect(() => {
    inputRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    api.get('/subscription')
      .then((res) => {
        const paid = res.data?.plan && res.data.plan !== 'FREE'
        setSubscribed(Boolean(paid))
      })
      .catch(() => setSubscribed(false))
      .finally(() => setChecking(false))
  }, [])

  const send = async () => {
    if (!text.trim()) {
      setError(copy.emptyError)
      return
    }
    setError('')
    setSending(true)
    try {
      await api.post('/introductions', {
        recipientId: candidate?.id,
        message: text.trim(),
      })
      setSent(true)
      onSent?.(candidate, text.trim())
    } catch (err) {
      const status = err.response?.status
      if (status === 402) {
        setSubscribed(false)
        setError('Introductions need an active subscription.')
      } else {
        setError(err.response?.data?.message || err.message || 'That did not send. Try again.')
      }
    } finally {
      setSending(false)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      style={{ background: 'rgba(10,10,10,0.55)' }}
      onMouseDown={(e) => { if (!cardRef.current?.contains(e.target)) onClose?.() }}
    >
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="say-hello-title"
        data-testid="say-hello-modal"
        className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#FDECEE] text-sm font-bold text-[#B71C2C]">
            {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : initialsFor(name)}
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="say-hello-title" className="truncate text-base font-bold text-slate-900">
              {fill(copy.title, { name })}
            </h2>
            <p className="truncate text-[13px] text-slate-500">{copy.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {sent ? (
          <div data-testid="say-hello-success" className="px-5 py-8 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FDECEE] text-[#B71C2C]">
              <Check className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-3 text-base font-bold text-slate-900">{fill(copy.successTitle, { name })}</p>
            <p className="mt-1 text-[13px] text-slate-500">{copy.successBody}</p>
            <button
              type="button"
              onClick={() => { onClose?.(); navigate('/introduction?tab=sent') }}
              data-testid="say-hello-view-sent"
              className="mt-5 inline-flex items-center rounded-full bg-[#E11D2E] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#B71C2C]"
            >
              View in Introductions
            </button>
          </div>
        ) : checking ? (
          <div className="px-5 py-8 text-center text-[13px] text-slate-400">Checking your subscription…</div>
        ) : !subscribed ? (
          <div className="px-5 py-6">
            <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-100">
              <p className="flex items-start gap-2 text-sm text-slate-700">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D2E]" />
                Saying hello is part of an active subscription. Subscribe to send introductions and appear in others&apos; received list.
              </p>
            </div>
            {error && <p className="mt-2 text-[12px] font-semibold text-[#B71C2C]">{error}</p>}
            <button
              type="button"
              onClick={() => { onClose?.(); navigate('/subscription') }}
              className="mt-4 w-full rounded-full bg-[#E11D2E] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#B71C2C]"
            >
              View subscription plans
            </button>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 w-full rounded-full px-4 py-2 text-[13px] font-semibold text-slate-500 transition hover:bg-slate-100"
            >
              {copy.cancel}
            </button>
          </div>
        ) : (
          <div className="px-5 py-4">
            <div className="flex flex-wrap gap-1.5">
              {copy.chips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  data-testid="say-hello-chip"
                  onClick={() => setText(fill(chip, { name }))}
                  className="rounded-full bg-slate-100 px-3 py-1 text-[12px] font-semibold text-slate-600 transition hover:bg-slate-200"
                >
                  {fill(chip, { name })}
                </button>
              ))}
            </div>

            <textarea
              ref={inputRef}
              data-testid="say-hello-input"
              value={text}
              onChange={(e) => { setText(e.target.value); if (error) setError('') }}
              placeholder={copy.placeholder}
              maxLength={300}
              rows={4}
              className="mt-3 w-full resize-none rounded-2xl border border-slate-200 p-3 text-sm text-slate-800 outline-none focus:border-[#E11D2E] focus:ring-2 focus:ring-[#FDECEE]"
            />
            {error && <p className="mt-1 text-[12px] font-semibold text-[#B71C2C]">{error}</p>}

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-4 py-2 text-[13px] font-semibold text-slate-500 transition hover:bg-slate-100"
              >
                {copy.cancel}
              </button>
              <button
                type="button"
                data-testid="say-hello-send"
                onClick={send}
                disabled={sending}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E11D2E] px-5 py-2 text-[13px] font-semibold text-white transition hover:bg-[#B71C2C] disabled:opacity-60"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
                {copy.send}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
