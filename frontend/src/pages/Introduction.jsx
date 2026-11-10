import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { ChevronRight, X, Heart, Share2, MessageSquare, Inbox, Clock, ShieldCheck, Loader2, CheckCircle2 } from 'lucide-react'

import { resolveMediaUrl } from '../config/images'
import { imageFor, memberAvatars } from '../utils/imageLibrary'

const STORAGE_KEY = 'road_introductions'

const STATUS_STYLE = {
  PENDING: 'bg-amber-100 text-amber-700 ring-amber-200',
  ACTIVE: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  EXPIRED: 'bg-slate-100 text-slate-600 ring-slate-200',
  WITHDRAWN: 'bg-slate-100 text-slate-500 ring-slate-200',
}

const MOCK_INTRODUCTIONS = {
  sent: [
    {
      id: 101,
      toUserId: 201,
      toName: 'Sarah K.',
      toUsername: 'sarah_k',
      toAvatar: null,
      status: 'PENDING',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      message: 'Would love to connect and explore Kigali together!',
    },
    {
      id: 102,
      toUserId: 202,
      toName: 'David M.',
      toUsername: 'david_m',
      toAvatar: null,
      status: 'ACTIVE',
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      message: 'Hi David, your profile caught my eye.',
    },
    {
      id: 103,
      toUserId: 203,
      toName: 'Aline R.',
      toUsername: 'aline_r',
      toAvatar: null,
      status: 'EXPIRED',
      createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
      message: 'Excited to meet you at the next event.',
    },
  ],
  received: [
    {
      id: 201,
      fromUserId: 301,
      fromName: 'Nii Michel',
      fromUsername: 'nii_michel',
      fromAvatar: null,
      status: 'PENDING',
      createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
      message: 'Hi there! Your profile looks great.',
    },
    {
      id: 202,
      fromUserId: 302,
      fromName: 'Kwame O.',
      fromUsername: 'kwame_o',
      fromAvatar: null,
      status: 'PENDING',
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      message: 'Would love to chat sometime.',
    },
    {
      id: 203,
      fromUserId: 303,
      fromName: 'Elena S.',
      fromUsername: 'elena_s',
      fromAvatar: null,
      status: 'ACTIVE',
      createdAt: new Date(Date.now() - 86400000 * 7).toISOString(),
      message: 'Thanks for accepting my intro!',
    },
  ],
}

export default function Introduction() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [tab, setTab] = useState('sent')
  const [loading, setLoading] = useState(true)
  const [sent, setSent] = useState([])
  const [received, setReceived] = useState([])
  const [actionBusy, setActionBusy] = useState(null)
  const [activeIntroId, setActiveIntroId] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        setSent(parsed.sent || MOCK_INTRODUCTIONS.sent)
        setReceived(parsed.received || MOCK_INTRODUCTIONS.received)
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(MOCK_INTRODUCTIONS))
        setSent(MOCK_INTRODUCTIONS.sent)
        setReceived(MOCK_INTRODUCTIONS.received)
      }
    } catch {
      setSent(MOCK_INTRODUCTIONS.sent)
      setReceived(MOCK_INTRODUCTIONS.received)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const persist = (nextSent, nextReceived) => {
    setSent(nextSent)
    setReceived(nextReceived)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ sent: nextSent, received: nextReceived }))
    } catch { /* localStorage unavailable */ }
  }

  const acceptIntro = async (intro) => {
    setActionBusy(intro.id)
    await new Promise((r) => setTimeout(r, 600))
    const next = received.map((r) =>
      r.id === intro.id ? { ...r, status: 'ACTIVE' } : r
    )
    persist(null, next)
    setActiveIntroId(intro.id)
    toast.success(`You're now connected with ${intro.fromName}!`)
    setActionBusy(null)
  }

  const declineIntro = async (intro) => {
    setActionBusy(intro.id)
    await new Promise((r) => setTimeout(r, 400))
    const next = received.map((r) =>
      r.id === intro.id ? { ...r, status: 'EXPIRED' } : r
    )
    persist(null, next)
    toast.info(`Declined introduction from ${intro.fromName}`)
    setActionBusy(null)
  }

  const withdrawIntro = async (intro) => {
    if (!confirm(`Withdraw your introduction to ${intro.toName}?`)) return
    setActionBusy(intro.id)
    await new Promise((r) => setTimeout(r, 400))
    const next = sent.map((s) =>
      s.id === intro.id ? { ...s, status: 'WITHDRAWN' } : s
    )
    persist(next, null)
    toast.info('Introduction withdrawn')
    setActionBusy(null)
  }

  const items = tab === 'sent' ? sent : received
  const counts = { sent: sent.length, received: received.length }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600 mb-3" />
        <p className="text-sm text-slate-500">Loading introductions…</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 mb-1">Introductions</h1>
          <p className="text-slate-600">
            Manage your connection requests — send introductions and respond to ones you've received.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3 mb-8">
          {[
            { label: 'Sent', value: counts.sent, icon: MessageSquare, active: tab === 'sent' },
            { label: 'Received', value: counts.received, icon: Inbox, active: tab === 'received' },
          ].map((m) => (
            <button
              key={m.label}
              type="button"
              onClick={() => setTab(m.label.toLowerCase())}
              className={`flex items-center gap-3 rounded-xl p-4 border transition-all ${
                m.active
                  ? 'bg-brand-600 text-white border-transparent shadow-md'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              <m.icon className={`h-5 w-5 ${m.active ? 'text-white' : 'text-slate-400'}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{m.label}</p>
                <p className="text-xs font-bold text-right truncate">{m.value}</p>
              </div>
              <ChevronRight className={`h-4 w-4 ${m.active ? 'text-white' : 'text-slate-300'}`} />
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md p-6 sm:p-8">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400 mb-4">
                {tab === 'sent' ? <MessageSquare className="h-8 w-8" /> : <Inbox className="h-8 w-8" />}
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                {tab === 'sent' ? 'No introductions sent yet' : 'No received introductions'}
              </h3>
              <p className="text-sm text-slate-500 max-w-xs mx-auto">
                {tab === 'sent'
                  ? "Send an introduction to someone you're interested in connecting with."
                  : 'When someone sends you an introduction, it will appear here.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((intro) => {
                const isSent = tab === 'sent'
                const otherUser = isSent ? intro.toName : intro.fromName
                const otherUsername = isSent ? intro.toUsername : intro.fromUsername
                return (
                  <div
                    key={intro.id}
                    className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 hover:bg-slate-50 transition"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full overflow-hidden">
                      {(() => {
                        const avatar = isSent ? intro.toAvatar : intro.fromAvatar
                        const src = avatar ? resolveMediaUrl(avatar) : ''
                        if (src) {
                          return (
                            <img
                              src={src}
                              alt={otherUser}
                              className="h-full w-full object-cover"
                              onError={(e) => { e.currentTarget.style.display = 'none' }}
                            />
                          )
                        }
                        const fallbackAvatar = memberAvatars[otherUser.length % memberAvatars.length]
                        const fallbackImage = imageFor(fallbackAvatar, { w: 150, h: 150 }).src
                        return (
                          <img
                            src={fallbackImage}
                            alt={otherUser}
                            className="h-full w-full object-cover"
                          />
                        )
                      })()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-semibold text-slate-900 truncate">{otherUser}</p>
                          <p className="text-xs text-slate-500 truncate">
                            @{otherUsername} · {new Date(intro.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ring-1 ${
                            STATUS_STYLE[intro.status] || STATUS_STYLE.PENDING
                          }`}
                        >
                          {intro.status.charAt(0).toUpperCase() + intro.status.slice(1).toLowerCase()}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-600 line-clamp-2">{intro.message}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {intro.status === 'PENDING' && isSent && (
                        <button
                          type="button"
                          onClick={() => withdrawIntro(intro)}
                          disabled={actionBusy === intro.id}
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 transition disabled:opacity-50"
                          title="Withdraw request"
                        >
                          {actionBusy === intro.id ? (
                            <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                          ) : (
                            <X className="h-4 w-4" />
                          )}
                        </button>
                      )}
                      {intro.status === 'PENDING' && !isSent && (
                        <>
                          <button
                            type="button"
                            onClick={() => acceptIntro(intro)}
                            disabled={actionBusy === intro.id}
                            className={`flex h-9 w-9 items-center justify-center rounded-full px-3 transition ${
                              actionBusy === intro.id
                                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-500/30'
                            }`}
                            title="Accept introduction"
                          >
                            {actionBusy === intro.id ? (
                              <Loader2 className="h-4 w-4 animate-spin text-white" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => declineIntro(intro)}
                            disabled={actionBusy === intro.id}
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 transition disabled:opacity-50"
                            title="Decline introduction"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      )}
                      {intro.status === 'ACTIVE' && (
                        <a
                          href={`/messages/${isSent ? intro.toUserId : intro.fromUserId}`}
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg shadow-brand-600/30 hover:bg-brand-700 transition"
                          title="Send message"
                        >
                          <MessageSquare className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {activeIntroId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" onClick={() => setActiveIntroId(null)}>
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 text-slate-900 relative border border-slate-200/80 my-auto" onClick={(e) => e.stopPropagation()}>
              <div className="flex flex-col items-center text-center mb-6">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 mb-4">
                  <ShieldCheck className="h-8 w-8 text-emerald-600" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">Connected!</h2>
                <p className="mt-2 text-sm text-slate-600">
                  You can now send messages to this member. Direct messaging has been unlocked.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveIntroId(null)}
                className="w-full rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 transition"
              >
                Go to Messages
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
