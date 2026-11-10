import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Card, { Toggle, Select, LoadingSpinner, PageShell } from '../components/ui/index.jsx'
import Button from '../components/ui/Button'
import { Loader2, UserRound, ShieldLock, Bell, Shield, Save, CheckCircle2, MapPin, ChevronRight, Send, Inbox, MessageSquare, Clock, Flag, Plus, X } from 'lucide-react'
import { resolveMediaUrl } from '../config/images'

const STATUS_LABEL = {
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  DECLINED: 'Rejected',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  MAYBE_LATER: 'Maybe Later',
  EXPIRED: 'Expired'
}

const STATUS_BADGE = {
  PENDING: 'bg-amber-100 text-amber-700 ring-amber-200',
  ACCEPTED: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  DECLINED: 'bg-red-50 text-red-600 ring-red-200',
  REJECTED: 'bg-red-50 text-red-600 ring-red-200',
  CANCELLED: 'bg-slate-100 text-slate-500 ring-slate-200',
  MAYBE_LATER: 'bg-red-50 text-red-700 ring-red-200',
  EXPIRED: 'bg-slate-100 text-slate-500 ring-slate-200'
}

function fmtDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (isNaN(d.getTime())) return value.slice(0, 10)
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

function AvatarImg({ src, name, size = 'w-11 h-11' }) {
  const url = src ? resolveMediaUrl(src) : ''
  if (url) {
    return (
      <img src={url} alt={`${name || 'Profile'} photo`} loading="lazy" decoding="async" className={`h-full w-full object-cover ${size}`} />
    )
  }
  return (
    <div className={`flex h-full w-full items-center justify-center bg-slate-100 text-slate-300 ${size}`} role="img" aria-label={`${name || 'Profile'} photo not provided`}>
      <UserRound className="h-10 w-10" strokeWidth={1.6} aria-hidden="true" />
    </div>
  )
}

function ActionCell({ kind = 'event', item = {}, details = {}, setDetails, method, setMethod, promo, setPromo, subtotal, fee, total, quantity, guests, max, currency, daySlots, allSlots, days, date, setDate, slotsLoading, inlineError, wallet, chosenSlot, isFixedOccurrence, fixedSlot, payCurrency, setPayCurrency }) {
  // This is a stub to avoid unused import errors; actual logic is inline in MatchCard
  return null
}

function PaymentMethods({ method, setMethod }) {
  return null
}

function Row({ label, value }) {
  return null
}

function ConfirmationView({ result, item, note, mapLink, onClose, navigate, toast, charge }) {
  return null
}

export default function Matches() {
  return null
}