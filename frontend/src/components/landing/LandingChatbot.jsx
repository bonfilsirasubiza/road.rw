import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Mail, Phone, RefreshCw, Send, X } from 'lucide-react'
import { askLandingChatbot, submitSupportMessage } from '../../api/landing'
import useLandingData from './useLandingData'
import { useDark } from './SectionShell'

/**
 * Floating support chatbot for the public landing page.
 *
 * Desktop: a floating button that opens a panel beside the scroll-to-top
 * control. Mobile: a full-width bottom sheet. Greets automatically, offers
 * quick replies from CMS-managed chatbot questions, answers typed questions
 * through /api/public/chatbot/answer, and falls back to the real configured
 * support contact instead of inventing replies.
 */

const HISTORY_KEY = 'rnet_chatbot_history'
const GREETING =
  'Hi! I can help with registration, booking, payments, communities and support. Pick a question below, or type your own.'
const FALLBACK =
  'I do not have a saved answer for that yet. Our support team can help directly â€” leave a message below and we will reply.'

function readHistory() {
  try {
    const raw = window.sessionStorage.getItem(HISTORY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (m) => m && typeof m.id === 'string' && typeof m.text === 'string' && (m.type === 'bot' || m.type === 'user'),
    )
  } catch {
    return []
  }
}

function contactFrom(settings) {
  const s = settings || {}
  return {
    email: s.support_email || null,
    phone: s.support_phone || null,
    whatsapp: s.whatsapp || null,
    hours: s.working_hours || null,
  }
}

export default function LandingChatbot({ open: openProp }) {
  const d = useDark()
  const { cms, settings } = useLandingData()

  const [open, setOpen] = useState(openProp !== false)
  const [mobile, setMobile] = useState(typeof window !== 'undefined' && window.innerWidth < 768)
  const [messages, setMessages] = useState(readHistory)
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [error, setError] = useState(null)
  const [contact, setContact] = useState(() => contactFrom(settings))
  const [quick, setQuick] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [leaveError, setLeaveError] = useState(null)
  const [leaveOk, setLeaveOk] = useState(null)

  const idRef = useRef(Date.now())
  const greetedRef = useRef(messages.length > 0)
  const messagesRef = useRef(null)
  const inputRef = useRef(null)

  const nextId = () => {
    idRef.current += 1
    return `${idRef.current}`
  }

  const append = useCallback((msg) => setMessages((ms) => [...ms, msg]), [])
  const bot = useCallback((text) => ({ type: 'bot', text, id: nextId() }), [])
  const usr = useCallback((text) => ({ type: 'user', text, id: nextId() }), [])

  /* ------------------------------------------------------------ environment */
  useEffect(() => {
    const onResize = () => setMobile(window.innerWidth < 768)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    if (openProp === undefined) return
    setOpen(openProp)
  }, [openProp])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Lock the page behind the modal while it is open.
  useEffect(() => {
    if (!open) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  // Keep the transcript for the tab so closing/reopening does not lose context.
  useEffect(() => {
    try {
      window.sessionStorage.setItem(HISTORY_KEY, JSON.stringify(messages))
    } catch {
      /* storage blocked â€” transcript stays in memory only */
    }
  }, [messages])

  // Auto-scroll on new content.
  useEffect(() => {
    try {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight
    } catch {
      /* noop */
    }
  }, [messages, typing, error])

  // Greet once, only after we know history is empty.
  useEffect(() => {
    if (greetedRef.current) return
    greetedRef.current = true
    if (messages.length === 0) append(bot(GREETING))
  }, [append, bot, messages.length])

  // Focus the composer when the panel opens on a desktop layout.
  useEffect(() => {
    if (!open || mobile) return
    const t = window.setTimeout(() => inputRef.current?.focus(), 250)
    return () => window.clearTimeout(t)
  }, [open, mobile])

  /* --------------------------------------------------------------- config */
  const cmsQuick = useMemo(() => {
    const list = cms?.chatbotQuestions || []
    return list
      .map((q) => (typeof q === 'string' ? q : q?.question))
      .filter((q) => typeof q === 'string' && q.trim())
      .slice(0, 6)
  }, [cms])

  useEffect(() => {
    if (cmsQuick.length) setQuick(cmsQuick)
  }, [cmsQuick])

  useEffect(() => {
    setContact((prev) => ({ ...prev, ...contactFrom(settings) }))
  }, [settings])

  /* ---------------------------------------------------------------- asking */
  const ask = useCallback(
    (question) => {
      const q = String(question || '').trim()
      if (!q || typing) return
      setError(null)
      setLeaveError(null)
      setLeaveOk(null)
      append(usr(q))
      setInput('')
      setTyping(true)
      askLandingChatbot({ question: q })
        .then((data) => {
          const payload = data || {}
          setTyping(false)
          if (Array.isArray(payload.quickReplies)) {
            const next = payload.quickReplies.filter((r) => typeof r === 'string' && r.trim()).slice(0, 6)
            if (next.length) setQuick(next)
          }
          if (payload.contact) {
            setContact((prev) => ({
              ...prev,
              email: payload.contact.email || prev.email,
              phone: payload.contact.phone || prev.phone,
              whatsapp: payload.contact.whatsapp || prev.whatsapp,
              hours: payload.contact.workingHours || prev.hours,
            }))
          }
          append(bot(payload.answer || FALLBACK))
        })
        .catch((err) => {
          setTyping(false)
          const status = err?.response?.status || err?.status
          if (status === 429) {
            setError('Too many questions â€” please wait a moment, then try again.')
          } else {
            setError('That did not go through. Please try again, or leave a message below.')
          }
        })
    },
    [append, bot, usr, typing],
  )

  const handleSend = (e) => {
    e.preventDefault()
    ask(input)
  }

  const restart = () => {
    setMessages([{ type: 'bot', text: GREETING, id: nextId() }])
    setError(null)
    setLeaveError(null)
    setLeaveOk(null)
    setInput('')
    try {
      window.sessionStorage.removeItem(HISTORY_KEY)
    } catch {
      /* noop */
    }
  }

  /* --------------------------------------------------------- leave a msg */
  const leaveMessage = (e) => {
    e.preventDefault()
    const form = e.target
    const fd = new FormData(form)
    const body = {
      name: String(fd.get('name') || '').trim(),
      email: String(fd.get('email') || '').trim() || undefined,
      message: String(fd.get('message') || '').trim(),
    }
    if (!body.name || !body.message) {
      setLeaveError('Please add your name and a message.')
      return
    }
    setSubmitting(true)
    setLeaveError(null)
    setLeaveOk(null)
    submitSupportMessage(body)
      .then(() => {
        setSubmitting(false)
        setLeaveOk('Thank you â€” your message is with our team.')
        form.reset()
        append(bot('Your message has been sent. Our team will get back to you soon.'))
      })
      .catch((err) => {
        setSubmitting(false)
        const status = err?.response?.status || err?.status
        setLeaveError(
          status === 429
            ? 'Too many messages â€” please try again later.'
            : 'Could not send that message. Please try again.',
        )
      })
  }

  /* ------------------------------------------------------------- rendering */
  const bubble = (msg) => {
    const own = msg.type === 'user'
    return (
      <div key={msg.id} className={`flex gap-3 mb-2 ${own ? 'justify-end' : 'justify-start'}`}>
        <div
          className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm leading-relaxed shadow-sm ${
            own
              ? 'bg-slate-900 text-white'
              : d
                ? 'bg-white/10 text-slate-200 border border-white/10'
                : 'bg-slate-100 text-slate-900 border border-slate-200'
          }`}
        >
          {msg.text}
        </div>
      </div>
    )
  }

  const inputKlass = `flex w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600 ${
    d
      ? 'bg-night-900 border-white/20 text-white placeholder-slate-500 focus:border-brand-600'
      : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'
  }`

  const hasContact = Boolean(contact.email || contact.phone || contact.whatsapp)

  const panel = (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="ROAD.rw support"
      className={`relative z-50 shadow-2xl rounded-2xl border flex flex-col transition-all duration-300 w-[calc(100vw-2rem)] max-w-sm h-[min(85vh,560px)] ${
        d ? 'bg-night-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
      }`}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <span className="text-sm font-semibold">ROAD.rw support</span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close chat"
          className="rounded-full p-1 hover:bg-white/10 dark:hover:bg-white/5"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div ref={messagesRef} className="min-h-0 flex-1 overflow-y-auto p-4 space-y-2" aria-live="polite">
        {messages.map(bubble)}
        {typing && (
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce" />
              <div className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce" style={{ animationDelay: '0.2s' }} />
              <div className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce" style={{ animationDelay: '0.4s' }} />
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">Thinkingâ€¦</span>
          </div>
        )}
        {error && <div className="text-xs text-slate-600" role="alert">{error}</div>}
      </div>

      <div className="border-t p-3">
        <form onSubmit={handleSend} className="flex gap-2">
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Ask the ROAD.rw assistant a question"
            placeholder="Type a questionâ€¦"
            maxLength={500}
            className={inputKlass}
          />
          <button
            type="submit"
            aria-label="Send question"
            disabled={typing || !input.trim()}
            className="rounded-lg px-3 py-2 text-sm font-semibold transition disabled:opacity-50 disabled:pointer-events-none"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>

        {quick.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {quick.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => ask(q)}
                disabled={typing}
                className="rounded-full border px-2.5 py-1 text-xs font-medium transition hover:bg-slate-50 disabled:opacity-50 dark:hover:bg-white/5"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {hasContact && (
          <div className={`mt-3 rounded-lg border px-3 py-2 text-xs ${d ? 'border-white/10' : 'border-slate-200'}`}>
            <p className="font-semibold">Need a person?</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              {contact.email && (
                <a href={`mailto:${contact.email}`} className="inline-flex items-center gap-1 underline">
                  <Mail className="h-3 w-3" /> {contact.email}
                </a>
              )}
              {contact.phone && (
                <a href={`tel:${contact.phone}`} className="inline-flex items-center gap-1 underline">
                  <Phone className="h-3 w-3" /> {contact.phone}
                </a>
              )}
            </div>
            {contact.hours && <p className="mt-1 text-slate-500 dark:text-slate-400">{contact.hours}</p>}
          </div>
        )}

        <div className="mt-3 pt-3 border-t">
          <p className="text-xs text-slate-500 dark:text-slate-400">Prefer to write to us?</p>
          <form onSubmit={leaveMessage} className="mt-2 space-y-2">
            <input name="name" placeholder="Your name" required minLength={2} maxLength={150} className="w-full rounded-lg border px-2 py-1.5 text-xs" />
            <input name="email" type="email" placeholder="Email (optional)" maxLength={150} className="w-full rounded-lg border px-2 py-1.5 text-xs" />
            <textarea name="message" rows={2} placeholder="Your question" required maxLength={1000} className="w-full rounded-lg border px-2 py-1.5 text-xs" />
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? 'Sendingâ€¦' : 'Leave a message'}
            </button>
          </form>
          {leaveOk && <p className="mt-2 text-xs text-[#15803d]">{leaveOk}</p>}
          {leaveError && <p className="mt-2 text-xs text-slate-600" role="alert">{leaveError}</p>}
        </div>

        <div className="mt-2">
          <button
            type="button"
            onClick={restart}
            className="text-xs flex items-center gap-1 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-white underline"
          >
            <RefreshCw className="h-3 w-3" /> Restart
          </button>
        </div>
      </div>
    </section>
  )

  return (
    <>
      {open &&
        createPortal(
          <div className="fixed inset-0 z-[999] flex items-end justify-center p-4 pb-20 sm:items-center sm:pb-4">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              tabIndex={-1}
              className="absolute inset-0 cursor-default bg-slate-900/60 backdrop-blur-sm"
            />
            {panel}
          </div>,
          document.body,
        )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close support chat' : 'Open support chat'}
        aria-expanded={open}
        className={`fixed inline-flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg shadow-slate-900/25 ring-1 ring-white transition-all duration-300 hover:scale-105 hover:bg-slate-800 ${
          mobile ? 'bottom-6 left-6 z-40' : 'bottom-6 right-16 z-40 sm:bottom-8 md:right-20'
        } ${open ? 'pointer-events-none opacity-0' : ''}`}
      >
        <span className="sr-only">Support chat</span>
        <Phone className="h-5 w-5" />
      </button>
    </>
  )
}
