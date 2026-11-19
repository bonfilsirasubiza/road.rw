import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, Check, CreditCard, Loader2, Sparkles, X } from 'lucide-react'
import api from '../../api/client'
import { useAccess } from '../../context/AccessContext'
import { useAuth } from '../../context/AuthContext'
import { initialsFor, resolveMediaUrl } from '../../config/images'

const BODY_FONT = '"Plus Jakarta Sans", "DM Sans", ui-sans-serif, system-ui, sans-serif'

function stableAvatar(id) {
  const value = String(id ?? '')
  let hash = 0
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) >>> 0
  return `https://i.pravatar.cc/240?img=${(hash % 70) + 1}`
}

function newIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `hello_daily_${crypto.randomUUID()}`
  }
  return `hello_daily_${Date.now()}_${Math.random().toString(36).slice(2)}`
}

export default function HelloModal({ candidate, onClose, onPaid }) {
  const navigate = useNavigate()
  const { user } = useAuth() || {}
  const { refresh } = useAccess() || {}
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const [photoStep, setPhotoStep] = useState(0)
  const idemKey = useRef(null)
  const dailyRef = useRef(null)
  const cardRef = useRef(null)

  const name = candidate?.name || candidate?.displayName || 'this member'
  const rawPhoto = candidate?.photoUrl || candidate?.profileImage || ''
  const sources = rawPhoto ? [resolveMediaUrl(rawPhoto), stableAvatar(candidate?.id)] : [stableAvatar(candidate?.id)]
  const photo = sources[photoStep]
  const phone = user?.phoneNumber || user?.phone || ''

  useEffect(() => {
    if (!idemKey.current) idemKey.current = newIdempotencyKey()
    setPhotoStep(0)
    dailyRef.current?.focus()
    const onKey = (event) => {
      if (event.key === 'Escape' && status !== 'processing') onClose?.()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [candidate?.id, onClose, status])

  const payDaily = async () => {
    if (status === 'processing') return
    if (!phone) {
      setError('Add your phone number to your profile before buying a daily pass.')
      return
    }
    setStatus('processing')
    setError('')
    let paid = false
    try {
      await api.post('/portal/plans/purchase', {
        kind: 'daily',
        idempotencyKey: idemKey.current,
        phoneNumber: phone,
      })
      paid = true
      if (typeof refresh === 'function') await refresh().catch(() => null)
      await onPaid?.(candidate)
      setStatus('success')
    } catch (err) {
      setStatus('error')
      setError(
        paid
          ? err?.message || 'Daily pass purchased, but your hello could not be sent.'
          : err?.response?.data?.message || err?.message || 'Payment could not be completed.'
      )
    }
  }

  const goMonthly = () => {
    onClose?.()
    navigate('/subscription')
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
      style={{ background: 'rgba(10,10,10,0.58)', backdropFilter: 'blur(4px)' }}
      onMouseDown={(event) => {
        if (status !== 'processing' && !cardRef.current?.contains(event.target)) onClose?.()
      }}
    >
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="hello-modal-title"
        data-testid="hello-modal"
        className="w-full max-w-md overflow-hidden rounded-3xl border border-[#F2DDE0] bg-white shadow-2xl"
        style={{ fontFamily: BODY_FONT }}
      >
        <div className="flex items-start gap-3 border-b border-[#F5E5E7] px-5 py-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#FDECEE] text-sm font-bold text-[#B71C2C] ring-2 ring-white">
            {photo ? (
              <img
                src={photo}
                alt=""
                className="h-full w-full object-cover"
                onError={() => setPhotoStep((step) => step + 1)}
              />
            ) : (
              initialsFor(name)
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B71C2C]">A thoughtful first step</p>
            <h2 id="hello-modal-title" className="font-display truncate text-lg font-semibold text-[#111111]">
              Say hello to {name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={status === 'processing'}
            aria-label="Close"
            className="rounded-lg p-2 text-[#6B7280] transition hover:bg-[#FDECEE] disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {status === 'success' ? (
          <div className="px-5 py-8 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FDECEE] text-[#B71C2C]">
              <Check className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="font-display mt-3 text-lg font-semibold text-[#111111]">Your hello is on its way</p>
            <p className="mt-1 text-[13px] text-[#6B7280]">Daily access is active and your introduction was sent.</p>
            <button
              type="button"
              onClick={onClose}
              data-testid="hello-done"
              className="mt-5 rounded-full bg-[#E11D2E] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#B71C2C]"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="px-5 py-5">
            <div className="rounded-2xl bg-[#FFF7F8] p-4 ring-1 ring-[#FDECEE]">
              <Sparkles className="h-5 w-5 text-[#E11D2E]" aria-hidden="true" />
              <p className="font-display mt-2 text-[15px] font-semibold leading-snug text-[#111111]">
                One kind word can open a door you never expected.
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#6B7280]">
                Choose how you would like to continue. Every real connection starts with a small, brave hello.
              </p>
            </div>

            <div role="group" aria-label="How would you like to continue?" className="mt-4 grid gap-2.5">
              <button
                ref={dailyRef}
                type="button"
                data-testid="hello-daily"
                onClick={payDaily}
                disabled={status === 'processing'}
                className="flex items-center gap-3 rounded-2xl border border-[#F2DDE0] bg-white px-4 py-3 text-left transition hover:border-[#E11D2E] hover:bg-[#FFF7F8] disabled:cursor-wait disabled:opacity-60"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FDECEE] text-[#B71C2C]">
                  {status === 'processing' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CalendarDays className="h-4 w-4" aria-hidden="true" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-bold text-[#111111]">Daily</span>
                  <span className="block text-[11.5px] text-[#6B7280]">1,000 FRW · charged to {phone || 'your phone number'}</span>
                </span>
                <span className="font-display text-sm font-semibold text-[#B71C2C]">1,000 FRW</span>
              </button>

              <button
                type="button"
                data-testid="hello-monthly"
                onClick={goMonthly}
                disabled={status === 'processing'}
                className="flex items-center gap-3 rounded-2xl border border-[#F2DDE0] bg-white px-4 py-3 text-left transition hover:border-[#E11D2E] hover:bg-[#FFF7F8] disabled:cursor-wait disabled:opacity-60"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FDECEE] text-[#B71C2C]">
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-bold text-[#111111]">Monthly</span>
                  <span className="block text-[11.5px] text-[#6B7280]">See plans and choose the right one for you</span>
                </span>
                <span className="text-[11px] font-bold uppercase tracking-wide text-[#B71C2C]">Plans</span>
              </button>
            </div>

            {error && (
              <p data-testid="hello-error" className="mt-3 rounded-xl bg-[#FEF5F6] px-3 py-2 text-[12px] font-semibold text-[#B71C2C]">
                {error}
              </p>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
