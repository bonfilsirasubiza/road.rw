import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import { useToast } from '../context/ToastContext'
import { ArrowRight, CheckCircle2, Clock, Inbox, Loader2, MessageSquare, ShieldCheck, X } from 'lucide-react'
import { initialsFor, resolveMediaUrl } from '../config/images'
import { PremiumPageHero, PremiumVisualCollage } from '../components/portal-premium/PremiumUI'

const BODY_FONT = '"Plus Jakarta Sans", "DM Sans", ui-sans-serif, system-ui, sans-serif'
const DISPLAY_FONT = '"Playfair Display", Georgia, "Times New Roman", serif'

const INTRO_VISUALS = [
  '/assets/images/global-hearts-connection.png',
  '/assets/images/1517248135467-4c7edcad34c4.jpg',
  '/assets/images/roadnet-hero-bg.jpeg',
]

const PENDING_TONE = { pill: 'bg-[#FFF8EA] text-[#8A5A00] ring-[#F1DDB2]', dot: 'bg-[#C88B1D]' }
const LIVE_TONE = { pill: 'bg-[#ECF8F2] text-[#176B4C] ring-[#C8E7D7]', dot: 'bg-[#2E8B64]' }
const CLOSED_TONE = { pill: 'bg-[#F6F4F3] text-[#6E6663] ring-[#E7E0DD]', dot: 'bg-[#9C918D]' }

const STATUS_STYLE = {
  PENDING: PENDING_TONE,
  ACCEPTED: LIVE_TONE,
  ACTIVE: LIVE_TONE,
  DECLINED: CLOSED_TONE,
  EXPIRED: CLOSED_TONE,
  WITHDRAWN: CLOSED_TONE,
  CANCELLED: CLOSED_TONE,
  MAYBE_LATER: PENDING_TONE,
}

function stableAvatar(id) {
  const value = String(id ?? '')
  let hash = 0
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) >>> 0
  return `https://i.pravatar.cc/240?img=${(hash % 70) + 1}`
}

function statusLabel(value) {
  return String(value || 'PENDING')
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function dateLabel(value) {
  if (!value) return 'Date private'
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return 'Date private'
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function IntroAvatar({ id, src, name }) {
  const [step, setStep] = useState(0)
  const sources = src ? [resolveMediaUrl(src), stableAvatar(id)] : [stableAvatar(id)]
  const image = sources[step]

  useEffect(() => { setStep(0) }, [id, src])

  return (
    <span
      className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#FFF7F8] ring-1 ring-inset ring-[#F2E4E7]"
    >
      {image ? (
        <img
          src={image}
          alt={name}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setStep((current) => current + 1)}
        />
      ) : (
        <span
          aria-label={name}
          className="flex h-full w-full items-center justify-center text-[13px] font-bold tracking-wide text-[#B8002F]"
        >
          {initialsFor(name)}
        </span>
      )}
    </span>
  )
}

function IntroEmptyState({ tab, onFindPeople }) {
  const isSent = tab === 'sent'
  return (
    <div
      className="px-cine-empty px-6 py-12"
      style={{ borderStyle: 'solid', borderColor: '#F0DDE2' }}
      data-px-reveal
    >
      <span className="relative mb-2 flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-[0_20px_45px_-24px_rgba(184,0,47,0.65)] ring-1 ring-[#F3DDE2]">
        <span className="absolute inset-2 rounded-full bg-[#FFF3F5]" aria-hidden="true" />
        <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[#E11D2E] text-white shadow-[0_12px_24px_-12px_rgba(225,29,46,0.85)]">
          {isSent
            ? <MessageSquare size={20} strokeWidth={1.9} aria-hidden="true" />
            : <Inbox size={20} strokeWidth={1.9} aria-hidden="true" />}
        </span>
      </span>
      <h3 className="font-normal">
        {isSent ? 'No introductions sent yet' : 'No received introductions'}
      </h3>
      <p>
        {isSent
          ? "Send an introduction to someone you're interested in connecting with."
          : 'When someone sends you an introduction, it will appear here.'}
      </p>
      {isSent && (
        <button
          type="button"
          onClick={onFindPeople}
          className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-full bg-[#E11D2E] px-5 text-[13px] font-bold text-white shadow-[0_14px_28px_-16px_rgba(225,29,46,0.9)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#B8002F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2 motion-reduce:transform-none motion-reduce:animate-none"
        >
          Find people
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export default function Introduction() {
  const navigate = useNavigate()
  const toast = useToast()
  const [tab, setTab] = useState('sent')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sent, setSent] = useState([])
  const [received, setReceived] = useState([])
  const [actionBusy, setActionBusy] = useState(null)
  const [activeIntroId, setActiveIntroId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [sentRes, receivedRes] = await Promise.all([
        api.get('/introductions/sent'),
        api.get('/introductions/received'),
      ])
      setSent(Array.isArray(sentRes.data) ? sentRes.data : [])
      setReceived(Array.isArray(receivedRes.data) ? receivedRes.data : [])
    } catch (err) {
      setError(err?.message || 'Introductions could not load.')
      toast?.error(err?.message || 'Introductions could not load.')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => { load() }, [load])

  const acceptIntro = async (intro) => {
    setActionBusy(intro.id)
    try {
      const { data } = await api.post(`/introductions/${intro.id}/accept`)
      const updated = data || { ...intro, status: 'ACCEPTED' }
      setReceived((rows) => rows.map((row) => (row.id === intro.id ? updated : row)))
      setActiveIntroId(updated.id || intro.id)
      toast?.success(`You're now connected with ${intro.recipientName || intro.senderName || 'this member'}.`)
    } catch (err) {
      toast?.error(err?.message || 'Could not accept that introduction.')
    } finally {
      setActionBusy(null)
    }
  }

  const declineIntro = async (intro) => {
    setActionBusy(intro.id)
    try {
      const { data } = await api.post(`/introductions/${intro.id}/decline`)
      setReceived((rows) => rows.map((row) => (row.id === intro.id ? data || { ...row, status: 'DECLINED' } : row)))
      toast?.info('Introduction declined')
    } catch (err) {
      toast?.error(err?.message || 'Could not decline that introduction.')
    } finally {
      setActionBusy(null)
    }
  }

  const withdrawIntro = async (intro) => {
    setActionBusy(intro.id)
    try {
      await api.post(`/introductions/${intro.id}/cancel`)
      setSent((rows) => rows.map((row) => (row.id === intro.id ? { ...row, status: 'WITHDRAWN' } : row)))
      toast?.info('Introduction withdrawn')
    } catch (err) {
      toast?.error(err?.message || 'Could not withdraw that introduction.')
    } finally {
      setActionBusy(null)
    }
  }

  const items = tab === 'sent' ? sent : received
  const counts = { sent: sent.length, received: received.length }
  const activeIntro = useMemo(
    () => [...sent, ...received].find((intro) => intro.id === activeIntroId),
    [sent, received, activeIntroId]
  )
  const activeTargetId = activeIntro
    ? (sent.some((intro) => intro.id === activeIntro.id) ? activeIntro.recipientId : activeIntro.senderId)
    : null

  if (loading) {
    return (
      <div className="px-cine-page" data-px-reveal role="status" style={{ fontFamily: BODY_FONT }}>
        <div className="px-cine-card px-cine-card--pad mx-auto flex w-full max-w-md flex-col items-center gap-3 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF1F3] text-[#E11D2E] ring-1 ring-[#F3D6DD]">
            <Loader2
              className="animate-[spin_900ms_ease-in-out_1] motion-reduce:animate-none"
              size={22}
              strokeWidth={2}
              aria-hidden="true"
            />
          </span>
          <p
            className="px-cine-copy"
            style={{ fontFamily: DISPLAY_FONT, fontSize: 18, marginTop: 0 }}
          >
            Loading introductions…
          </p>
        </div>
      </div>
    )
  }

  const tabs = [
    { key: 'sent', label: 'Sent', note: 'Outgoing', count: counts.sent, Icon: MessageSquare },
    { key: 'received', label: 'Received', note: 'Incoming', count: counts.received, Icon: Inbox },
  ]

  return (
    <div className="px-cine-page" data-px-reveal style={{ fontFamily: BODY_FONT }}>
      <style>{'.px-portal .px-hero.px-intro-hero::before { animation: none !important; }'}</style>

      <PremiumPageHero
        className="px-intro-hero"
        eyebrow="Connections"
        title={<>The art of the <em>hello</em>.</>}
        description="Manage your connection requests — send introductions and respond to the ones you've received. Every great story starts with a first word."
        chips={[
          { label: `${counts.sent} sent`, icon: <MessageSquare size={13} aria-hidden="true" />, accent: true },
          { label: `${counts.received} received`, icon: <Inbox size={13} aria-hidden="true" /> },
        ]}
        actions={[{ label: 'Find people', to: '/discover', primary: true }]}
        visual={<PremiumVisualCollage images={INTRO_VISUALS} />}
      >
        <span
          className="px-cine-floating-mark"
          style={{ top: 22, right: 24, animation: 'none' }}
          aria-hidden="true"
        >
          <ShieldCheck size={18} />
        </span>
      </PremiumPageHero>

      {error && (
        <div
          className="relative flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-[20px] border border-[#F1D6DC] bg-white px-5 py-4 shadow-[0_16px_36px_-28px_rgba(184,0,47,0.6)]"
          role="alert"
          data-px-reveal
        >
          <span className="absolute inset-y-0 left-0 w-1 bg-[#E11D2E]" aria-hidden="true" />
          <p className="m-0 text-[13px] font-medium text-[#5A4F4D]">{error}</p>
          <button
            type="button"
            onClick={load}
            className="rounded-full border border-[#E9C6CF] bg-white px-4 py-2 text-[12px] font-bold text-[#B8002F] transition duration-200 hover:-translate-y-0.5 hover:bg-[#FFF1F3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2 motion-reduce:transform-none"
          >
            Try again
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" data-px-reveal>
        {tabs.map(({ key, label, note, count, Icon }) => {
          const active = tab === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              aria-pressed={active}
              className={`group flex items-center gap-4 rounded-[22px] border px-5 py-4 text-left transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2 motion-reduce:transition-none ${
                active
                  ? 'border-[#F1CDD5] bg-white shadow-[0_18px_40px_-28px_rgba(184,0,47,0.55)]'
                  : 'border-[#EEE8E5] bg-white/80 hover:border-[#E3D8D6] hover:bg-white'
              }`}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-colors duration-300 motion-reduce:transition-none ${
                  active
                    ? 'bg-[#E11D2E] text-white shadow-[0_10px_22px_-12px_rgba(225,29,46,0.8)]'
                    : 'bg-[#FFF1F3] text-[#B8002F] group-hover:bg-[#FFE7EC]'
                }`}
              >
                <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#9C918D]">
                  {note}
                </span>
                <span className="mt-0.5 block truncate text-[15px] font-semibold text-[#1A1515]">
                  {label}
                </span>
              </span>
              <span className="flex flex-col items-end gap-1.5">
                <span
                  className={`text-2xl font-semibold leading-none ${active ? 'text-[#B8002F]' : 'text-[#1A1515]'}`}
                  style={{ fontFamily: DISPLAY_FONT }}
                >
                  {count}
                </span>
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 motion-reduce:transition-none ${
                    active ? 'bg-[#E11D2E]' : 'bg-[#E3D8D6]'
                  }`}
                  aria-hidden="true"
                />
              </span>
            </button>
          )
        })}
      </div>

      <div className="px-cine-card px-cine-card--pad" data-px-reveal>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#B8002F]">
              <span className="h-px w-5 bg-[#E11D2E]" aria-hidden="true" />
              {tab === 'sent' ? 'Outgoing' : 'Incoming'}
            </span>
            <h2 className="mt-1.5 text-[22px] font-semibold text-[#171313]">
              {tab === 'sent' ? 'Sent introductions' : 'Received introductions'}
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed text-[#796F6C]">
              {tab === 'sent'
                ? 'Requests you have opened with other members.'
                : 'Requests waiting for your response.'}
            </p>
          </div>
          <span className="rounded-full border border-[#F0E7E5] bg-[#FFFCFB] px-3 py-1.5 text-[11px] font-bold text-[#6B625F]">
            {items.length} {items.length === 1 ? 'request' : 'requests'}
          </span>
        </div>

        {items.length === 0 ? (
          <IntroEmptyState tab={tab} onFindPeople={() => navigate('/discover')} />
        ) : (
          <div className="px-cine-list">
            {items.map((intro) => {
              const isSent = tab === 'sent'
              const otherId = isSent ? intro.recipientId : intro.senderId
              const otherUser = isSent ? intro.recipientName : intro.senderName
              const otherImage = isSent ? intro.recipientProfileImage : intro.senderProfileImage
              const otherName = otherUser || (otherId ? `Member ${otherId}` : 'Member')
              const status = String(intro.status || 'PENDING')
              const tone = STATUS_STYLE[status] || PENDING_TONE
              const busy = actionBusy === intro.id
              return (
                <div
                  key={intro.id}
                  className="px-cine-list-item flex-col sm:flex-row"
                  style={{ backgroundColor: '#fff', borderColor: '#EFE9E7' }}
                >
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full shadow-[0_12px_26px_-16px_rgba(17,17,17,0.45)] ring-2 ring-white sm:h-[54px] sm:w-[54px]">
                    <IntroAvatar id={otherId} src={otherImage} name={otherName} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                      <div className="min-w-0">
                        <p
                          className="truncate text-[16px] font-semibold leading-tight text-[#171313]"
                          style={{ fontFamily: DISPLAY_FONT }}
                        >
                          {otherName}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-[#8A807D]">
                          <span>{otherId ? `#${otherId}` : 'Member'}</span>
                          <span className="h-1 w-1 rounded-full bg-[#D9CFCB]" aria-hidden="true" />
                          <span>{dateLabel(intro.createdAt)}</span>
                          {intro.daysRemaining != null && status === 'PENDING' ? (
                            <>
                              <span className="h-1 w-1 rounded-full bg-[#D9CFCB]" aria-hidden="true" />
                              <span className="font-semibold text-[#9A6700]">{intro.daysRemaining}d left</span>
                            </>
                          ) : null}
                        </p>
                      </div>
                      <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] ring-1 ${tone.pill}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} aria-hidden="true" />
                        {statusLabel(status)}
                      </span>
                    </div>
                    {intro.message && (
                      <p className="mt-3 line-clamp-2 border-l-2 border-[#F1D9DE] pl-3 text-[13px] leading-relaxed text-[#5E5654]">
                        {intro.message}
                      </p>
                    )}
                    {status === 'PENDING' && (
                      <p
                        className={`mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold ${isSent ? 'text-[#8A807D]' : 'text-[#B8002F]'}`}
                        role="img"
                        aria-label={isSent ? 'Waiting for a response' : 'Response needed'}
                      >
                        <Clock size={12} strokeWidth={2} aria-hidden="true" />
                        {isSent ? 'Awaiting a response' : 'Your response is needed'}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2 pt-1 sm:pt-0">
                    {status === 'PENDING' && isSent && (
                      <button
                        type="button"
                        onClick={() => withdrawIntro(intro)}
                        disabled={busy}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#E8DFDD] bg-white px-3 text-[12px] font-bold text-[#5E5654] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E9C6CF] hover:bg-[#FFF7F8] hover:text-[#B8002F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transform-none"
                        title="Withdraw request"
                        aria-label="Withdraw request"
                      >
                        {busy
                          ? <Loader2 className="animate-[spin_800ms_ease-in-out_1] motion-reduce:animate-none" size={14} aria-hidden="true" />
                          : <X size={14} aria-hidden="true" />}
                        <span className="hidden md:inline">Withdraw</span>
                      </button>
                    )}
                    {status === 'PENDING' && !isSent && (
                      <>
                        <button
                          type="button"
                          onClick={() => acceptIntro(intro)}
                          disabled={busy}
                          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3 text-[12px] font-bold text-white transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2 motion-reduce:transform-none ${
                            busy
                              ? 'cursor-not-allowed bg-[#EFE9E7] text-[#A89E9B]'
                              : 'bg-[#E11D2E] shadow-[0_12px_24px_-14px_rgba(225,29,46,0.9)] hover:-translate-y-0.5 hover:bg-[#B8002F]'
                          }`}
                          title="Accept introduction"
                          aria-label="Accept introduction"
                        >
                          {busy
                            ? <Loader2 className="animate-[spin_800ms_ease-in-out_1] motion-reduce:animate-none" size={14} aria-hidden="true" />
                            : <CheckCircle2 size={14} aria-hidden="true" />}
                          <span className="hidden md:inline">Accept</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => declineIntro(intro)}
                          disabled={busy}
                          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#E8DFDD] bg-white px-3 text-[12px] font-bold text-[#5E5654] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E9C6CF] hover:bg-[#FFF7F8] hover:text-[#B8002F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transform-none"
                          title="Decline introduction"
                          aria-label="Decline introduction"
                        >
                          <X size={14} aria-hidden="true" />
                          <span className="hidden md:inline">Decline</span>
                        </button>
                      </>
                    )}
                    {(status === 'ACCEPTED' || status === 'ACTIVE' || intro.connectionId) && (
                      <button
                        type="button"
                        onClick={() => navigate(`/messages/${otherId}`)}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#E11D2E] px-3 text-[12px] font-bold text-white shadow-[0_12px_24px_-14px_rgba(225,29,46,0.9)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B8002F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2 motion-reduce:transform-none"
                        title="Send message"
                        aria-label="Send message"
                      >
                        <MessageSquare size={14} aria-hidden="true" />
                        <span className="hidden md:inline">Message</span>
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {activeIntro && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171012]/55 p-4 backdrop-blur-[3px] animate-[px-hero-fade_240ms_ease-out_1] motion-reduce:animate-none"
          onClick={() => setActiveIntroId(null)}
        >
          <div
            className="relative my-auto w-full max-w-[420px] rounded-[28px] border border-[#EFE7E5] bg-white px-7 py-8 text-[#171313] shadow-[0_44px_90px_-44px_rgba(17,17,17,0.6)] animate-[px-hero-rise_320ms_ease-out_1] motion-reduce:animate-none"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="intro-connected-title"
          >
            <button
              type="button"
              onClick={() => setActiveIntroId(null)}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-[#8A807D] transition-colors duration-200 hover:bg-[#F7F2F1] hover:text-[#171313] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E]"
              title="Close"
              aria-label="Close"
            >
              <X size={16} aria-hidden="true" />
            </button>
            <div className="mb-6 flex flex-col items-center text-center">
              <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#ECF8F2] text-[#146B4A] ring-1 ring-[#C8E7D7] shadow-[0_18px_36px_-22px_rgba(20,107,74,0.55)]">
                <ShieldCheck size={28} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span className="mb-2 h-0.5 w-10 rounded-full bg-[#E11D2E]" aria-hidden="true" />
              <h2 id="intro-connected-title" className="mt-0" style={{ fontFamily: DISPLAY_FONT, fontSize: 28, fontWeight: 600 }}>
                Connected!
              </h2>
              <p className="mx-auto mt-2 max-w-[30ch] text-[13px] leading-relaxed text-[#6E6563]">
                You can now send messages to this member. Direct messaging has been unlocked.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveIntroId(null)
                if (activeTargetId) navigate(`/messages/${activeTargetId}`)
              }}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#E11D2E] px-5 text-[13px] font-bold text-white shadow-[0_16px_32px_-18px_rgba(225,29,46,0.95)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#B8002F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2 motion-reduce:transform-none"
            >
              Go to Messages
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
