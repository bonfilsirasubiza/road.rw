import { useState } from 'react'
import { Users, Check, Loader2 } from 'lucide-react'
import BookingStepper from '../booking/BookingStepper'
import api from '../../api/client'
import { categoryLabel } from '../../lib/format'
import { payableFor } from './EventCard'

const STEPS = [
  { key: 'details', label: 'Details' },
  { key: 'confirm', label: 'Confirm' },
  { key: 'done', label: 'Done' },
]

const fmtDate = (iso) => {
  if (!iso) return 'Date TBA'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Date TBA'
  return d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
    + ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}
const fmtMoney = (v) => Number(v || 0).toLocaleString('en-US')

/** Event booking, reusing the shared Activities checkout stepper. */
export default function EventBooking({ event }) {
  const e = event || {}
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [ticket, setTicket] = useState(null)

  const price = payableFor(e)
  const spotsLeft = Math.max(0, Number(e.capacity || 0) - Number(e.bookedCount || 0))

  const submit = async () => {
    setBusy(true)
    setError(null)
    try {
      const res = await api.post(`/rewards/events/${e.id}/book`, { useWallet: true })
      setTicket(res.data || {})
      setStep(2)
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div data-testid="event-booking">
      <BookingStepper
        testId="event-checkout"
        steps={STEPS}
        current={step}
        onBack={() => { setError(null); setStep((s) => Math.max(0, s - 1)) }}
        onNext={() => { if (step === 1) { submit(); return } setError(null); setStep((s) => s + 1) }}
        nextDisabled={step === 0 && spotsLeft === 0}
        nextLabel={step === 1 ? (price > 0 ? `Pay ₣${fmtMoney(price)}` : 'Confirm booking') : 'Continue'}
        busy={busy}
      >
        {step === 0 && (
          <div data-testid="event-step-details" className="space-y-2 rounded-2xl bg-slate-50 p-4 text-sm ring-1 ring-slate-100">
            <p className="flex items-center justify-between text-slate-600"><span>Event</span><span className="font-semibold text-slate-900">{e.title}</span></p>
            <p className="flex items-center justify-between text-slate-600"><span>Type</span><span className="font-semibold text-slate-900">{categoryLabel(e.category)}</span></p>
            <p className="flex items-center justify-between text-slate-600"><span>When</span><span className="font-semibold text-slate-900">{fmtDate(e.startsAt)}</span></p>
            <p className="flex items-center justify-between text-slate-600"><span>Where</span><span className="font-semibold text-slate-900">{[e.venue, e.city].filter(Boolean).join(' · ')}</span></p>
            <p className="flex items-center justify-between text-slate-600"><span>Spots left</span><span className="font-semibold text-slate-900"><Users className="mr-1 inline h-3.5 w-3.5" />{spotsLeft}</span></p>
          </div>
        )}

        {step === 1 && (
          <div data-testid="event-step-confirm" className="space-y-2 rounded-2xl bg-slate-50 p-4 text-sm ring-1 ring-slate-100">
            <p className="text-sm font-bold text-slate-800">Review &amp; confirm</p>
            <p className="flex items-center justify-between text-slate-600"><span>Event</span><span className="font-semibold text-slate-900">{e.title}</span></p>
            <p className="flex items-center justify-between text-slate-600"><span>Where</span><span className="font-semibold text-slate-900">{[e.venue, e.city].filter(Boolean).join(' · ')}</span></p>
            <p className="flex items-center justify-between text-slate-600"><span>Points on check-in</span><span className="font-semibold text-slate-900">+{e.pointsAward || 20}</span></p>
            <div className="flex items-center justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
              <span>Total</span><span data-testid="event-total">{price > 0 ? `₣${fmtMoney(price)}` : 'Free'}</span>
            </div>
            <p className="text-[11px] text-slate-400">Charged to your Road Wallet.</p>
          </div>
        )}

        {step === 2 && (
          <div data-testid="event-step-done" className="rounded-2xl bg-emerald-50 p-6 text-center ring-1 ring-emerald-200">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-emerald-600 ring-1 ring-emerald-200">
              <Check className="h-7 w-7" />
            </div>
            <h3 className="mt-3 text-lg font-extrabold text-slate-900">You are booked!</h3>
            <p className="mt-1 text-sm text-slate-500">{e.title} · {e.venue}</p>
            <div className="mt-4 rounded-2xl bg-slate-900 p-4">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Entry QR</div>
              <div className="mt-2 font-mono text-lg font-extrabold tracking-widest text-white">
                {ticket?.bookingQr || 'ROAD-EVENT'}
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-400">Show this at the venue to check in and earn your points.</p>
          </div>
        )}
      </BookingStepper>

      {error && (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-red-200" role="alert">
          {error}
        </div>
      )}
      {busy && (
        <div className="mt-3 flex items-center justify-center gap-2 text-xs font-semibold text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Reserving your spot…
        </div>
      )}
    </div>
  )
}
