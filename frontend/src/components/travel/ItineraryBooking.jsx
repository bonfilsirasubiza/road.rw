import { useState } from 'react'
import { Check, Users } from 'lucide-react'
import BookingStepper from '../booking/BookingStepper'
import api from '../../api/client'

const STEPS = [
  { key: 'details', label: 'Details' },
  { key: 'confirm', label: 'Confirm' },
  { key: 'done', label: 'Done' },
]

const fmtMoney = (v) => Number(v || 0).toLocaleString('en-US')

/** Itinerary booking, reusing the shared Activities booking stepper. */
export default function ItineraryBooking({ itinerary }) {
  const t = itinerary || {}
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [booking, setBooking] = useState(null)

  const price = Number(t.budget || 0)

  const submit = async () => {
    setBusy(true)
    setError(null)
    try {
      const res = await api.post(`/travel/itineraries/${t.id}/book`, { useWallet: true })
      setBooking(res.data || {})
      setStep(2)
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div data-testid="itinerary-booking">
      <BookingStepper
        testId="itinerary-checkout"
        steps={STEPS}
        current={step}
        onBack={() => { setError(null); setStep((s) => Math.max(0, s - 1)) }}
        onNext={() => { if (step === 1) { submit(); return } setError(null); setStep((s) => s + 1) }}
        nextLabel={step === 1 ? (price > 0 ? `Pay ₣${fmtMoney(price)}` : 'Confirm booking') : 'Continue'}
        busy={busy}
      >
        {step === 0 && (
          <div data-testid="itinerary-step-details" className="space-y-2 rounded-2xl bg-slate-50 p-4 text-sm ring-1 ring-slate-100">
            <p className="flex items-center justify-between text-slate-600"><span>Itinerary</span><span className="font-semibold text-slate-900">{t.title}</span></p>
            <p className="flex items-center justify-between text-slate-600"><span>Length</span><span className="font-semibold text-slate-900">{t.days} days · {t.pace}</span></p>
            <p className="flex items-center justify-between text-slate-600"><span>Best for</span><span className="font-semibold capitalize text-slate-900">{t.travelers}</span></p>
            <p className="flex items-center justify-between text-slate-600"><span>From</span><span className="font-semibold text-slate-900"><Users className="mr-1 inline h-3.5 w-3.5" />₣{fmtMoney(price)} / person</span></p>
          </div>
        )}

        {step === 1 && (
          <div data-testid="itinerary-step-confirm" className="space-y-2 rounded-2xl bg-slate-50 p-4 text-sm ring-1 ring-slate-100">
            <p className="text-sm font-bold text-slate-800">Review &amp; confirm</p>
            <p className="flex items-center justify-between text-slate-600"><span>Itinerary</span><span className="font-semibold text-slate-900">{t.title}</span></p>
            <p className="flex items-center justify-between text-slate-600"><span>Pace</span><span className="font-semibold text-slate-900">{t.pace}</span></p>
            <div className="flex items-center justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
              <span>Total</span><span data-testid="itinerary-total">{price > 0 ? `₣${fmtMoney(price)}` : 'Free'}</span>
            </div>
            <p className="text-[11px] text-slate-400">Charged to your Road Wallet. Fully refundable up to 48h before.</p>
          </div>
        )}

        {step === 2 && (
          <div data-testid="itinerary-step-done" className="rounded-2xl bg-emerald-50 p-6 text-center ring-1 ring-emerald-200">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-emerald-600 ring-1 ring-emerald-200">
              <Check className="h-7 w-7" />
            </div>
            <h3 className="mt-3 text-lg font-extrabold text-slate-900">Trip reserved!</h3>
            <p className="mt-1 text-sm text-slate-500">{t.title} · {t.days} days</p>
            <div className="mt-4 rounded-2xl bg-slate-900 p-4">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Booking ref</div>
              <div className="mt-2 font-mono text-lg font-extrabold tracking-widest text-white">
                {booking?.reference || 'ROAD-TRIP'}
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-400">Your itinerary is saved to your Passport. Have a great trip.</p>
          </div>
        )}
      </BookingStepper>

      {error && (
        <div className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-red-200" role="alert">
          {error}
        </div>
      )}
    </div>
  )
}
