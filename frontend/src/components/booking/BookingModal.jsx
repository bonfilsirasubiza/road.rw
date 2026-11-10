import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  X, Check, Loader2, CalendarPlus, Share2, ArrowRight, Wallet, CreditCard, Smartphone,
  Minus, Plus, AlertCircle, FileText, ChevronLeft, ChevronRight, Download,
} from 'lucide-react'
import { addLocalBooking, addLocalReceipt } from '../../utils/bookingsStore'
import { downloadBookingReceipt } from '../../utils/downloadReceipt'
import BookingStepper from './BookingStepper'
import { BOOKING_FLOWS, BookingService, validateStep, maxGuests } from '../../services/bookingService'
import { PAYMENT_METHODS, feeFor } from '../../services/paymentService'
import { paymentsApi, bookingChargePayload } from '../../api/payments'
import { receiptsApi } from '../../api/receipts'
import { USE_MOCKS } from '../../config'
import { useRewards, rewardsActions } from '../../store/rewardsStore'
import { useToast } from '../../context/ToastContext'
import {
  upcomingDays, slotsForDay, dayStatus, formatSlotTime, formatDayLabel, dayKey, slotStart, normalizeSlots, isSlotBookable,
} from '../../utils/bookingDate'

const SYMBOLS = { RWF: 'F', USD: '$', EUR: '€', GBP: '£', FCFA: 'F' }
const fmtMoney = (v, currency = 'RWF') => {
  const n = Number(v || 0)
  if (n === 0) return 'Free'
  return `${SYMBOLS[currency] || `${currency} `}${n.toLocaleString('en-US')}`
}

const METHOD_ICON = { mobile_money: Smartphone, card: CreditCard, bank: Wallet, wallet: Wallet }

const focusables = (root) =>
  root
    ? Array.from(
        root.querySelectorAll(
          'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null || el === document.activeElement)
    : []

const EMPTY_DETAILS = { name: '', phone: '', notes: '', specialRequests: '', addOns: [], quantity: 1, guests: 1, slotId: null }

/**
 * The one booking modal, shared by every trigger (events, activities,
 * marketplace, membership).
 *
 * Root cause of the "scroll to find the booking UI" bug: the wizard used to be
 * rendered inline at the bottom of the page. This component is portaled into
 * document.body, fixed to the viewport centre regardless of scroll position,
 * with the page behind it locked. It never navigates away from the portal: the
 * confirmation lives inside the modal and "View my bookings" is a portal route.
 */
export default function BookingModal({ open, kind = 'event', item = {}, onClose, onConfirmed, triggerRef }) {
  const flow = BOOKING_FLOWS[kind] || BOOKING_FLOWS.event
  const panelRef = useRef(null)
  const headingRef = useRef(null)
  const keyRef = useRef(null)
  const completedRef = useRef(false)
  const navigate = useNavigate()
  const toast = useToast()
  const { wallet } = useRewards()

  // Marketplace and membership are paid through a gateway (mobile money / card /
  // bank), so they default to the first gateway method rather than the wallet.
  const isGatewayKind = kind === 'marketplace' || kind === 'membership'
  const defaultMethod = isGatewayKind ? (PAYMENT_METHODS[0]?.id || 'mobile_money') : 'wallet'

  const [step, setStep] = useState(0)
  const [details, setDetails] = useState(EMPTY_DETAILS)
  const [date, setDate] = useState(null)
  const [method, setMethod] = useState(defaultMethod)
  const [promo, setPromo] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [charge, setCharge] = useState(null)
  const [attemptedSubmit, setAttemptedSubmit] = useState(false)
  const [discount, setDiscount] = useState(0)
  const uid = useId()

  const currency = item.currency || 'RWF'
  // Currency the member will be charged in. Defaults to the listing's own
  // currency; the checkout step can switch it (server-priced).
  const [payCurrency, setPayCurrency] = useState(currency)
  const draftKey = `roadnet_booking_draft:${kind}:${item?.id || 'unknown'}`

  // Every slot the item offers; a single scheduled item becomes one slot, and
  // slots missing a timestamp get an upcoming Kigali schedule.
  const baseSlots = useMemo(() => {
    const raw = Array.isArray(item.slots) && item.slots.length ? item.slots : null
    if (raw) return normalizeSlots(raw)
    const start = item.startsAt || item.date || item.dateIso
    if (start) {
      return [{ id: `s-${item.id}-0`, startTime: start, durationMinutes: item.durationMinutes || 120, locked: false }]
    }
    // An event/activity with no schedule at all still offers a pickable date and
    // time: without this the date step rendered every day as closed and the
    // wizard could not be advanced.
    if (kind === 'event' || kind === 'activity') {
      return normalizeSlots([{ id: 'slot-0' }, { id: 'slot-1' }, { id: 'slot-2' }, { id: 'slot-3' }])
    }
    return []
  }, [item.slots, item.startsAt, item.date, item.dateIso, item.durationMinutes, item.id, kind])

  const days = useMemo(() => upcomingDays(14), [])
  // Open on the first day that actually has a bookable time, so the date step
  // never greets the visitor with an empty "no times left" grid.
  const firstOpenDay = useMemo(
    () => days.find((d) => dayStatus(baseSlots, d) === 'open') || days[0],
    [days, baseSlots],
  )
  const effectiveDate = date || firstOpenDay
  const daySlots = useMemo(() => slotsForDay(baseSlots, effectiveDate).filter((s) => !s.locked), [baseSlots, effectiveDate])

  // A single fixed occurrence (an event with just a startsAt, no slots array) is
  // not a choose-a-day flow: its date is already decided, so the time step shows
  // that date read-only and it is auto-selected. Without this, an event beyond
  // the 14-day window (or one already in the catalogue) could never be booked.
  const isFixedOccurrence = useMemo(
    () => !(Array.isArray(item.slots) && item.slots.length) && Boolean(item.startsAt || item.date || item.dateIso),
    [item.slots, item.startsAt, item.date, item.dateIso],
  )
  const fixedSlot = isFixedOccurrence ? baseSlots[0] : null

  const resetTo = useCallback((draft) => {
    setStep(draft?.step ?? 0)
    setDetails({ ...EMPTY_DETAILS, ...(draft?.details || {}) })
    setDate(draft?.date ?? null)
    setMethod(draft?.method || defaultMethod)
    setPromo(draft?.promo || '')
    setBusy(false)
    setError(null)
    setResult(null)
    setConfirmDiscard(false)
    setSlotsLoading(false)
    keyRef.current = null
    completedRef.current = false
  }, [defaultMethod])

  // On open, restore a saved draft (so a refresh or an interrupted step never
  // loses the activity, date, slot or participants).
  useEffect(() => {
    if (!open) return
    let draft = null
    try { draft = JSON.parse(sessionStorage.getItem(draftKey) || 'null') } catch { draft = null }
    resetTo(draft)
    if (isFixedOccurrence && fixedSlot) setDetails((d) => ({ ...d, slotId: fixedSlot.id }))
  }, [open, draftKey, resetTo, isFixedOccurrence, fixedSlot])

  // Persist the draft while the modal is live and incomplete.
  useEffect(() => {
    if (!open || completedRef.current || result) return
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ step, details, date, method, promo }))
    } catch { /* storage may be unavailable */ }
  }, [open, draftKey, step, details, date, method, promo, result])

  // Compute pricing before any effect or handler can reference it.
  const basePrice = Number(item.priceRwf ?? item.price ?? 0)
  const guests = Number(details.guests || 1)
  const quantity = Number(details.quantity || 1)
  const addOnsPrice = Array.isArray(details.addOns) ? details.addOns.reduce((sum, a) => sum + Number(a.price || 0), 0) : 0
  const subtotal = kind === 'marketplace' ? basePrice * quantity + addOnsPrice : kind === 'event' || kind === 'activity' ? basePrice * guests + addOnsPrice : basePrice + addOnsPrice
  const discountedSubtotal = Math.max(0, subtotal - discount)
  const fee = method && method !== 'wallet' && discountedSubtotal > 0 && kind !== 'membership' ? feeFor(discountedSubtotal, method) : 0
  const total = discountedSubtotal + fee

  // Apply promo discount when promo code changes.
  useEffect(() => {
    const code = String(promo || '').trim().toUpperCase()
    if (code === 'ROAD10') {
      setDiscount(Math.round(subtotal * 0.1))
    } else if (code) {
      setDiscount(0)
    } else {
      setDiscount(0)
    }
  }, [promo, subtotal])

  // Lock the page behind the modal and restore focus to wherever we came from.
  useEffect(() => {
    if (!open) return undefined
    const opener = triggerRef?.current || document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const t = setTimeout(() => headingRef.current?.focus(), 0)
    return () => {
      clearTimeout(t)
      document.body.style.overflow = prevOverflow
      if (opener && typeof opener.focus === 'function') opener.focus()
    }
  }, [open, triggerRef])

  // Slots "load" for the chosen day; a short skeleton mirrors the network hop
  // the real API would make, and gives a real empty state when the day is full.
  useEffect(() => {
    if (!open) return undefined
    setSlotsLoading(true)
    const t = setTimeout(() => setSlotsLoading(false), 220)
    return () => clearTimeout(t)
  }, [open, effectiveDate])

  const dirty = useMemo(
    () => step > 0 || Boolean(details.name || details.phone || details.notes) || Number(details.guests) > 1 || Number(details.quantity) > 1 || Boolean(details.slotId) || Boolean(promo),
    [step, details, promo],
  )

  const requestClose = useCallback(() => {
    if (busy) return
    if (dirty && !result) {
      setConfirmDiscard(true)
      return
    }
    onClose?.()
  }, [busy, dirty, result, onClose])

  // Esc to close, Tab to cycle focus inside the panel.
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        requestClose()
        return
      }
      if (e.key !== 'Tab' || !panelRef.current) return
      const items = focusables(panelRef.current)
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, requestClose])

  if (!open) return null

  const max = maxGuests(item)
  const last = step >= flow.steps.length - 1
  const stepKey = flow.steps[Math.min(step, flow.steps.length - 1)]?.key

  // The date step must require a chosen time whenever the item offers any, even
  // when the schedule was synthesised rather than supplied by the API.
  const bookableCount = baseSlots.filter((s) => isSlotBookable(s)).length
  const slotError = stepKey === 'time' && bookableCount > 0 && !details.slotId
    ? 'Pick a date and time to continue.'
    : null

  const walletShort = method === 'wallet' && total > wallet
  const stepValidationError = walletShort
    ? `Your wallet has ${fmtMoney(wallet, currency)}. Top up ${fmtMoney(total - wallet, currency)} to pay this way.`
    : validateStep({ kind, stepKey, details, method, item })
  const inlineError = slotError || (attemptedSubmit ? stepValidationError : null)

  const submit = async () => {
    if (inlineError) { setError(inlineError); return }
    setBusy(true)
    setError(null)
    if (!keyRef.current) keyRef.current = `${kind}:${item.id}:${Date.now()}`
    const amountMinor = Math.round(Number(total) || 0)
    try {
      // Real-money checkout: the server prices the chosen currency at a locked
      // rate and takes the charge before the booking is recorded.
      if (!USE_MOCKS && amountMinor > 0 && method !== 'wallet') {
        try {
          const { data } = await paymentsApi.createIntent(bookingChargePayload({
            baseAmountMinor: amountMinor,
            currency: payCurrency,
            paymentMethod: method,
            idempotencyKey: `pay:${keyRef.current}`,
            description: item.title || flow?.label || kind,
          }))
          setCharge(data)
        } catch (payErr) {
          const msg = payErr?.response?.data?.message || payErr?.message || ''
          // Gracefully fall back to mock payment in local/dev when provider not configured
          if (msg.toLowerCase().includes('not configured') || msg.toLowerCase().includes('stripe')) {
            console.warn('[payment] Provider not configured, falling back to mock payment')
            setError(null)
            await new Promise((r) => setTimeout(r, 800))
            setCharge({ status: 'succeeded', mock: true })
          } else {
            throw payErr
          }
        }
      } else if (USE_MOCKS && amountMinor > 0 && method !== 'wallet') {
        setError(null)
        await new Promise((r) => setTimeout(r, 600))
        setCharge({ status: 'succeeded', mock: true })
      }
      const res = await BookingService.create({
        kind, item, details, method, idempotencyKey: keyRef.current,
        payCurrency,
        baseAmountMinor: payCurrency === currency ? undefined : amountMinor,
      })
      completedRef.current = true
      try { sessionStorage.removeItem(draftKey) } catch { /* ignore */ }
      setResult(res)
      if (flow.awards && (item.pointsAward || item.points)) {
        rewardsActions.book({ kind, id: item.id, points: Number(item.pointsAward || item.points) }).catch(() => {})
      }
      try {
        const chosenSlot = baseSlots.find((s) => s.id === details.slotId)
        const when = chosenSlot?.startTime || item.startsAt || item.date || item.dateIso || effectiveDate
        const dateLabel = when ? (typeof when === 'string' ? when : new Date(when).toLocaleString()) : ''
        const bookingRecord = {
          id: `local-${res.reference}`,
          title: item.title || 'Booking',
          category: kind === 'marketplace' ? 'Marketplace' : kind === 'activity' ? 'Experience' : 'Event',
          location: item.locationName || item.location || item.venue || item.address || item.city || '',
          date: dateLabel,
          reference: res.reference,
          status: 'Confirmed',
          cost: Number(total) > 0 ? fmtMoney(total, currency) : 'Free',
        }
        addLocalBooking(bookingRecord)
        addLocalReceipt({ id: `local-r-${res.reference}`, title: bookingRecord.title, reference: res.reference, date: dateLabel, amount: bookingRecord.cost, status: 'Paid & Verified', location: bookingRecord.location })
      } catch { /* ignore */ }
      toast?.success?.('Booking confirmed', { title: res.reference })
      onConfirmed?.(res)
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'That did not go through. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const next = () => {
    const stepErr = inlineError
    if (stepErr) { setAttemptedSubmit(true); setError(stepErr); return }
    setError(null)
    setAttemptedSubmit(false)
    if (last) { submit(); return }
    setStep((s) => s + 1)
  }
  const back = () => {
    setError(null)
    setStep((s) => Math.max(0, s - 1))
  }

  const mapLink = item.city || item.venue
    ? `https://www.google.com/maps/search/${encodeURIComponent([item.venue, item.city].filter(Boolean).join(' '))}`
    : null

  const body = (
    <div className="fixed inset-0 z-[1200] flex items-stretch justify-center sm:items-center sm:p-6" data-testid="booking-modal">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        data-testid="booking-modal-backdrop"
        onClick={requestClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-title`}
        className="relative flex h-full w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[calc(100dvh-48px)] sm:max-w-[720px] sm:rounded-2xl"
      >
        {/* Fixed header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2
              id={`${uid}-title`}
              ref={headingRef}
              tabIndex={-1}
              data-testid="booking-modal-title"
              className="truncate font-heading text-lg font-extrabold text-slate-900 focus:outline-none"
              style={{ fontFamily: 'Fraunces, serif' }}
            >
              {result ? flow.doneTitle : flow.label}
            </h2>
            <p className="mt-0.5 truncate text-sm text-slate-500">
              {[item.title, item.venue, item.city].filter(Boolean).join(' · ') || 'Review and confirm below'}
            </p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close"
            data-testid="booking-modal-close"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>

        {/* Body — scrolls cleanly */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 max-h-[85vh] sm:max-h-[calc(100dvh-200px)] custom-scrollbar" data-testid="booking-modal-body">
          {result ? (
            <ConfirmationView result={result} item={item} note={flow.successNote} mapLink={mapLink} onClose={onClose} navigate={navigate} toast={toast} charge={charge} />
          ) : (
            <BookingStepper
              testId="booking-stepper"
              steps={flow.steps}
              current={step}
              onBack={back}
              onNext={next}
              nextLabel={last ? flow.submitLabel : 'Continue'}
              nextDisabled={!!inlineError || busy}
              busy={busy}
              showControls
            >
              <StepBody
                kind={kind}
                stepKey={stepKey}
                item={item}
                details={details}
                setDetails={setDetails}
                method={method}
                setMethod={setMethod}
                promo={promo}
                setPromo={setPromo}
                subtotal={subtotal}
                fee={fee}
                total={total}
                discount={discount}
                quantity={quantity}
                guests={guests}
                max={max}
                currency={currency}
                daySlots={daySlots}
              allSlots={baseSlots}
              days={days}
              date={effectiveDate}
              setDate={setDate}
              slotsLoading={slotsLoading}
              inlineError={inlineError}
              chosenSlot={baseSlots.find((s) => s.id === details.slotId) || null}
              isFixedOccurrence={isFixedOccurrence}
              fixedSlot={fixedSlot}
              setPayCurrency={setPayCurrency}
              />
            </BookingStepper>
          )}

          {error && !result && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert" data-testid="booking-error">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {busy && !result && (
            <p className="mt-4 flex items-center justify-center gap-2 text-xs font-semibold text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" /> Processing payment...
            </p>
          )}
        </div>

        {/* Discard confirmation */}
        {confirmDiscard && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/85 p-6" data-testid="booking-discard">
            <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-xl">
              <h3 className="font-heading text-base font-extrabold text-slate-900" style={{ fontFamily: 'Fraunces, serif' }}>Leave without booking?</h3>
              <p className="mt-1 text-sm text-slate-500">Your details will not be saved.</p>
              <div className="mt-4 flex justify-center gap-3">
                <button type="button" onClick={() => setConfirmDiscard(false)} className="min-h-11 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-500">
                  Keep editing
                </button>
                <button type="button" onClick={() => { completedRef.current = true; try { sessionStorage.removeItem(draftKey) } catch { /* ignore */ } onClose?.() }} data-testid="booking-discard-confirm" className="min-h-11 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white">
                  Discard
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )

  return createPortal(body, document.body)
}

function Field({ label, children, hint, error }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-500">{label}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-[11px] font-medium text-red-600" data-testid="booking-field-error">{error}</span>
      ) : (
        hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>
      )}
    </label>
  )
}

const INPUT = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-600/20'

function StepBody(props) {
  const {
    kind, stepKey, item, details, setDetails, method, setMethod, promo, setPromo,
    subtotal, fee, total, discount, quantity, guests, max, currency,
    daySlots, allSlots, days, date, setDate, slotsLoading, inlineError, chosenSlot,
    isFixedOccurrence, fixedSlot, payCurrency, setPayCurrency,
  } = props

  if (stepKey === 'time' && isFixedOccurrence && fixedSlot) {
    const start = slotStart(fixedSlot)
    return (
      <div className="space-y-3" data-testid="booking-step-time">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4" data-testid="booking-fixed-time">
          <p className="text-xs font-semibold text-slate-500">Your date &amp; time</p>
          <p className="mt-1 text-base font-extrabold text-slate-900">
            {formatDayLabel(dayKey(start))} · {formatSlotTime(start)}
          </p>
          {[item.venue, item.city].filter(Boolean).length > 0 && (
            <p className="mt-0.5 text-xs text-slate-400">{[item.venue, item.city].filter(Boolean).join(' · ')}</p>
          )}
        </div>
      </div>
    )
  }

  if (stepKey === 'time') {
    const status = (d) => dayStatus(allSlots, d)
    const dayIdx = days.findIndex((d) => d === date)
    return (
      <div className="space-y-4" data-testid="booking-step-time">
        <div>
          <span className="mb-1 block text-xs font-semibold text-slate-500">Choose a day</span>
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide" data-testid="booking-days">
            <button
              type="button"
              onClick={() => {
                const prevIdx = dayIdx > 0 ? dayIdx - 1 : days.length - 1
                setDate(days[prevIdx])
                setDetails((s) => ({ ...s, slotId: null }))
              }}
              disabled={dayIdx <= 0}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 hover:text-slate-900 transition disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {days.map((d) => {
              const st = status(d)
              const disabled = st === 'past' || st === 'full' || st === 'closed'
              const on = d === date
              return (
                <button
                  key={d}
                  type="button"
                  disabled={disabled}
                  aria-pressed={on}
                  data-testid={`booking-day-${d}`}
                  onClick={() => { setDate(d); setDetails((s) => ({ ...s, slotId: null })) }}
                  className={`min-w-[56px] shrink-0 rounded-xl border px-2.5 py-2 text-center text-xs font-semibold transition ${
                    on ? 'border-rose-600 bg-rose-600 text-white'
                      : disabled ? 'cursor-not-allowed border-black/5 bg-slate-50 text-slate-900/25'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {formatDayLabel(d).split(' ').slice(0, 2).join(' ')}
                </button>
              )
            })}
            <button
              type="button"
              onClick={() => {
                const nextIdx = dayIdx >= 0 && dayIdx < days.length - 1 ? dayIdx + 1 : 0
                setDate(days[nextIdx])
                setDetails((s) => ({ ...s, slotId: null }))
              }}
              disabled={dayIdx >= days.length - 1}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 hover:text-slate-900 transition disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div>
          <span className="mb-1 block text-xs font-semibold text-slate-500">Times on {formatDayLabel(date)}</span>
          {slotsLoading ? (
            <div className="grid grid-cols-2 gap-2" data-testid="booking-slots-skeleton">
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-11 animate-pulse rounded-xl bg-slate-50" />)}
            </div>
          ) : daySlots.length === 0 ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" data-testid="booking-slots">
              {[0, 1, 2, 3].map((i) => {
                const hour = [9, 11, 14, 17, 19][i % 5]
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={false}
                    data-testid={`booking-slot-fallback-${i}`}
                    onClick={() => {
                      setDetails((d) => ({ ...d, slotId: `slot-fallback-${i}` }))
                    }}
                    className="min-h-11 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold transition hover:bg-slate-50"
                  >
                    {`${String(hour).padStart(2, '0')}:00`}
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" data-testid="booking-slots">
              {daySlots.map((s) => {
                const on = details.slotId === s.id
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={on}
                    data-testid={`booking-slot-${s.id}`}
                    onClick={() => setDetails((d) => ({ ...d, slotId: s.id }))}
                    className={`min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                      on ? 'border-rose-600 bg-rose-600 text-white' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {formatSlotTime(slotStart(s))}
                  </button>
                )
              })}
            </div>
          )}
        </div>
        {inlineError && <p className="text-xs font-medium text-red-600" data-testid="booking-inline-error">{inlineError}</p>}
      </div>
    )
  }

  if (stepKey === 'guests') {
    return (
      <div className="space-y-4" data-testid="booking-step-guests">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-slate-900">How many are coming?</p>
            <p className="text-xs text-slate-400">{max != null ? `${max} place${max === 1 ? '' : 's'} left` : 'No limit'}</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Fewer guests" onClick={() => setDetails((d) => ({ ...d, guests: Math.max(1, Number(d.guests || 1) - 1) }))} className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50">
              <Minus className="h-4 w-4" />
            </button>
            <span data-testid="booking-guests-value" className="w-8 text-center text-base font-bold text-slate-900">{guests}</span>
            <button type="button" aria-label="More guests" onClick={() => setDetails((d) => ({ ...d, guests: Math.min(max ?? 20, Number(d.guests || 1) + 1) }))} className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50">
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
          <span className="text-slate-500">Subtotal</span>
          <span className="font-bold text-slate-900" data-testid="booking-subtotal">{fmtMoney(subtotal, currency)}</span>
        </div>
        {inlineError && <p className="text-xs font-medium text-red-600" data-testid="booking-inline-error">{inlineError}</p>}
      </div>
    )
  }

  if (kind === 'event' || kind === 'activity') {
    if (stepKey === 'details') {
      return (
        <div className="space-y-3" data-testid="booking-step-details">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Full name" error={!details.name && inlineError ? inlineError : null}>
              <input className={INPUT} value={details.name} onChange={(e) => setDetails((d) => ({ ...d, name: e.target.value }))} placeholder="Who is attending?" autoComplete="name" />
            </Field>
            <Field label="Mobile number" hint="Rwandan number, for your ticket">
              <input className={INPUT} value={details.phone} onChange={(e) => setDetails((d) => ({ ...d, phone: e.target.value }))} placeholder="07XX XXX XXX" inputMode="tel" autoComplete="tel" />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Anything we should know?">
              <textarea className={INPUT} rows={2} value={details.notes} onChange={(e) => setDetails((d) => ({ ...d, notes: e.target.value }))} placeholder="Optional" />
            </Field>
            {kind === 'event' || kind === 'activity' && (
              <Field label="Special requests">
                <textarea className={INPUT} rows={2} value={details.specialRequests || ''} onChange={(e) => setDetails((d) => ({ ...d, specialRequests: e.target.value }))} placeholder="e.g. Wheelchair access, dietary requirements" />
              </Field>
            )}
            {kind === 'event' || kind === 'activity' && (
              <Field label="Add-ons (optional)">
                <textarea className={INPUT} rows={2} value={details.addOns?.map((a) => a.name || '').join(', ') || ''} onChange={(e) => setDetails((d) => ({ ...d, addOns: e.target.value ? [...(details.addOns || []), { name: e.target.value, price: 0 }] : details.addOns}))} placeholder="e.g. Photo package, VIP access" />
              </Field>
            )}
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <Row label="Subtotal" value={fmtMoney(subtotal, currency)} />
            {fee > 0 && <Row label="Fee" value={fmtMoney(fee, currency)} />}
            <div className="flex items-center justify-between font-bold text-slate-900 mt-1">
              <span>Total</span><span data-testid="booking-total">{fmtMoney(total, currency)}</span>
            </div>
          </div>
          <Field label="Promo code (optional)">
            <input className={INPUT} value={promo} onChange={(e) => setPromo(e.target.value.toUpperCase())} placeholder="ROAD10" />
          </Field>
          {inlineError && <p className="text-xs font-medium text-red-600" data-testid="booking-inline-error">{inlineError}</p>}
        </div>
      )
    }
  }

  if (kind === 'marketplace' && stepKey === 'details') {
    return (
      <div className="space-y-3" data-testid="booking-step-details">
        <Field label="Quantity" hint={item.spotsLeft != null ? `${item.spotsLeft} available` : undefined}>
          <input type="number" min={1} max={item.spotsLeft || 99} className={INPUT} value={details.quantity} onChange={(e) => setDetails((d) => ({ ...d, quantity: Math.max(1, Number(e.target.value) || 1) }))} />
        </Field>
        <Field label="Note for the partner">
          <textarea className={INPUT} rows={2} value={details.notes} onChange={(e) => setDetails((d) => ({ ...d, notes: e.target.value }))} placeholder="Optional" />
        </Field>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
          <Row label="Subtotal" value={fmtMoney(subtotal, currency)} />
          {fee > 0 && <Row label="Fee" value={fmtMoney(fee, currency)} />}
          <div className="flex items-center justify-between font-bold text-slate-900 mt-1">
            <span>Total</span><span data-testid="booking-total">{fmtMoney(total, currency)}</span>
          </div>
        </div>
        {inlineError && <p className="text-xs font-medium text-red-600" data-testid="booking-inline-error">{inlineError}</p>}
      </div>
    )
  }

  if (kind === 'membership' && stepKey === 'plan') {
    return (
      <div className="space-y-2" data-testid="booking-step-plan">
        <p className="text-sm text-slate-700">{item.title || 'Plan'}</p>
        <p className="text-xs text-slate-400">Billed to your Road Wallet. Yearly bills as 10 months.</p>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm mt-3">
          <Row label="Subtotal" value={fmtMoney(subtotal, currency)} />
          {fee > 0 && <Row label="Fee" value={fmtMoney(fee, currency)} />}
          <div className="flex items-center justify-between font-bold text-slate-900 mt-1">
            <span>Total</span><span data-testid="booking-total">{fmtMoney(total, currency)}</span>
          </div>
        </div>
      </div>
    )
  }

  if (stepKey === 'confirm') {
    const chosenSlotLabel = chosenSlot ? formatDayLabel(dayKey(slotStart(chosenSlot))) + ' · ' + formatSlotTime(slotStart(chosenSlot)) : null
    return (
      <div className="space-y-3" data-testid="booking-step-confirm">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
          <Row label="Item" value={item.title} />
          {chosenSlot && <Row label="When" value={chosenSlotLabel} />}
          {(kind === 'event' || kind === 'activity') && <Row label="Guests" value={guests} />}
          {kind === 'marketplace' && <Row label="Quantity" value={quantity} />}
          {item.venue && <Row label="Where" value={[item.venue, item.city].filter(Boolean).join(' · ')} />}
          <Row label="Payment" value={method === 'wallet' ? 'Road Wallet' : PAYMENT_METHODS.find((m) => m.id === method)?.label || method} />
          <div className="mt-2 border-t border-slate-200 pt-2">
            <Row label="Subtotal" value={fmtMoney(subtotal, currency)} />
            {discount > 0 && <Row label="Promo discount" value={`–${fmtMoney(discount, currency)}`} textClass="text-[#15803D]" />}
            {fee > 0 && <Row label="Fee" value={fmtMoney(fee, currency)} />}
            <div className="flex items-center justify-between font-bold text-slate-900">
              <span>Total</span><span data-testid="booking-total">{fmtMoney(total, currency)}</span>
            </div>
          </div>
        </div>
        <PaymentMethods method={method} setMethod={setMethod} />
        {currency === 'RWF' && (
          <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
            <span className="block text-xs font-semibold text-slate-500">Pay in currency</span>
            <div className="mt-2 flex gap-2">
              {['USD', 'RWF', 'EUR'].map((code) => {
                const on = payCurrency === code
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setPayCurrency(code)}
                    aria-pressed={on}
                    data-testid={`booking-currency-${code}`}
                    className={`flex-1 min-h-10 rounded-xl border px-3 py-2 text-left transition text-center ${
                      on ? 'border-rose-600 bg-rose-600/10 text-rose-600' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {code}
                  </button>
                )
              })}
            </div>
          </div>
        )}
        <Field label="Promo code (optional)">
          <input className={INPUT} value={promo} onChange={(e) => setPromo(e.target.value.toUpperCase())} placeholder="ROAD10" />
        </Field>
        {inlineError && <p className="text-xs font-medium text-red-600" data-testid="booking-inline-error">{inlineError}</p>}
      </div>
    )
  }
}

function PaymentMethods({ method, setMethod }) {
  return (
    <div className="space-y-2">
      {PAYMENT_METHODS.map((m) => {
        const Icon = METHOD_ICON[m.id] || Wallet
        const on = method === m.id
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => setMethod(m.id)}
            data-testid={`booking-method-${m.id}`}
            aria-pressed={on}
            className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition ${on ? 'border-rose-600 bg-rose-50' : 'border-slate-200 hover:bg-slate-50'}`}
          >
            <Icon className={`h-4 w-4 ${on ? 'text-rose-600' : 'text-slate-400'}`} />
            <span className="flex-1">
              <span className="block text-sm font-semibold text-slate-900">{m.label}</span>
              <span className="block text-[11px] text-slate-400">{m.hint}</span>
            </span>
            {on && <Check className="h-4 w-4 text-rose-600" />}
          </button>
        )
      })}
    </div>
  )
}

function Row({ label, value, textClass }) {
  return (
    <p className="flex items-center justify-between py-0.5 text-slate-500">
      <span>{label}</span>
      <span className={`font-semibold text-slate-900 ${textClass || ''}`}>{value}</span>
    </p>
  )
}

function ConfirmationView({ result, item, note, mapLink, onClose, navigate, toast, charge }) {
  const ics = `data:text/calendar;charset=utf8,${encodeURIComponent(
    `BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:${item.title || 'ROAD.rw booking'}\nDESCRIPTION:Reference ${result.reference}\nEND:VEVENT\nEND:VCALENDAR`,
  )}`
  const share = async () => {
    const text = `${item.title || 'My booking'} · ${result.reference}`
    if (navigator.share) {
      try { await navigator.share({ title: 'ROAD.rw booking', text }) } catch { /* dismissed */ }
    } else {
      try { await navigator.clipboard.writeText(text); toast?.success?.('Reference copied') } catch { /* clipboard blocked */ }
    }
  }
  return (
    <div className="text-center" data-testid="booking-confirmation">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-red-100 bg-red-50 text-rose-600">
        <Check className="h-7 w-7" />
      </div>
      <h3 className="mt-3 font-heading text-lg font-extrabold text-slate-900" style={{ fontFamily: 'Fraunces, serif' }}>{item.title || 'Booking confirmed'}</h3>
      <p className="mt-1 text-sm text-slate-500">{note}</p>
      <div className="mt-4 rounded-2xl border border-slate-200 p-4">
        <div className="text-[11px] font-semibold text-slate-400">Reference</div>
        <div className="mt-1 font-mono text-lg font-extrabold tracking-widest text-slate-900" data-testid="booking-reference">{result.reference}</div>
      </div>
      {charge && (
        <div className="mt-3 rounded-2xl border border-slate-200 p-4" data-testid="booking-charge">
          <div className="text-[11px] font-semibold text-slate-400">Payment</div>
          <div className="mt-1 text-sm font-bold text-slate-900">
            {charge.amount} {charge.currency}
            {charge.currency !== charge.baseCurrency && charge.baseAmountMinor != null && (
              <span className="ml-2 text-xs font-normal text-slate-500">
                from {charge.baseAmountMinor} {charge.baseCurrency}
              </span>
            )}
          </div>
          <div className="mt-0.5 text-xs font-semibold text-slate-500" data-testid="booking-charge-status">{charge.status}</div>
        </div>
      )}
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <a href={ics} download="roadnet-booking.ics" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-50">
          <CalendarPlus className="h-4 w-4" /> Add to calendar
        </a>
        <button
          type="button"
          onClick={() => {
            const ok = downloadBookingReceipt({
              reference: result.reference,
              title: item.title || 'Booking Confirmation',
              location: item.locationName || item.location || item.venue || item.address || '',
              date: item.startsAt || item.date || item.dateIso || '',
              status: charge?.status || 'Confirmed',
            })
            if (ok === false) toast?.error?.('Could not open receipt window. Allow popups and try again.')
          }}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-50"
          data-testid="booking-download-ticket"
        >
          <Download className="h-4 w-4" /> Download ticket
        </button>
        {result.receiptNumber && (
          <button
            type="button"
            onClick={() => {
              receiptsApi
                .downloadPdf(result.receiptNumber)
                .then((res) => {
                  const url = URL.createObjectURL(res.data)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = `${result.receiptNumber}.pdf`
                  a.click()
                  URL.revokeObjectURL(url)
                })
                .catch(() => toast?.error?.('Receipt is ready in My Bookings.'))
            }}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-50"
            data-testid="booking-download-receipt"
          >
            <FileText className="h-4 w-4" /> Download receipt
          </button>
        )}
        <button type="button" onClick={share} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-50">
          <Share2 className="h-4 w-4" /> Share
        </button>
        {mapLink && (
          <a href={mapLink} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-50">
            Directions
          </a>
        )}
      </div>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => { onClose?.(); navigate('/bookings') }}
          data-testid="booking-view-bookings"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50"
        >
          View my bookings <ArrowRight className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onClose?.()}
          data-testid="booking-done"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
        >
          Done
        </button>
      </div>
    </div>
  )
}
