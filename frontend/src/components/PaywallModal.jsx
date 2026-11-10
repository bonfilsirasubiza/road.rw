import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Calendar, CreditCard, Loader2, CheckCircle2, Sparkles } from 'lucide-react'
import Modal from './Modal'
import api from '../api/client'
import { useAccess } from '../context/AccessContext'
import { formatMoney } from '../utils/money'

/**
 * PaywallModal — the single, reusable paywall for every module that gates a
 * feature behind money or a subscription (spec §9).
 *
 * It universally exposes the same two billing choices:
 *   • Daily   — a 1-day pass for 1,000 FRW, charged once.
 *   • Monthly — the recurring plan, charged at the tier the server advertises.
 *
 * Design notes:
 *  - Re-uses the shared `Modal` shell and `paymentsApi`, so the paywall speaks
 *    the same intent/confirm protocol as the rest of the platform instead of a
 *    private checkout.
 *  - The client sends `baseAmountMinor` (whole RWF) and never a converted total:
 *    the server prices the charge and locks the rate onto the intent.
 *  - An idempotency key is minted once per choice-selection and held across
 *    retries, so a double-click or a network retry can never create two charges
 *    (spec §0.3).
 *  - After success it calls `refresh()` from AccessContext, which re-reads
 *    `GET /me/access` so the newly-unlocked controls open without a reload.
 *
 * The modal is fully controlled (`open` / `onClose`) so any module can mount it:
 *
 *   <PaywallModal
 *     open={paywallOpen}
 *     onClose={() => setPaywallOpen(false)}
 *     feature="chat_unlimited"
 *     onSuccess={refreshQuota}
 *   />
 */

// Daily is fixed by spec; monthly is the recurring plan price. Both are sent to
// the server as whole-franc `baseAmountMinor` values (RWF has 0 minor units).
export const DAILY_PRICE_RWF = 1000
export const DEFAULT_MONTHLY_PRICE_RWF = 15000

const BILLING = {
  daily: {
    key: 'daily',
    label: 'Daily pass',
    cadence: '1 day',
    icon: Calendar,
    priceRwf: DAILY_PRICE_RWF,
    blurb: 'Full access for 24 hours. Charged once, no renewal.',
  },
  monthly: {
    key: 'monthly',
    label: 'Monthly',
    cadence: 'per month',
    icon: CreditCard,
    priceRwf: DEFAULT_MONTHLY_PRICE_RWF,
    blurb: 'Continuous access, billed every month. Cancel any time.',
  },
  platinum: {
    key: 'platinum',
    label: 'Platinum',
    cadence: 'per year',
    icon: Sparkles,
    priceRwf: 90000,
    blurb: 'Road Manager and the highest access tier, billed yearly.',
  },
}

function newIdempotencyKey() {
  // A stable-per-attempt key. `crypto.randomUUID` is available in every modern
  // browser; the timestamp fallback keeps tests and older runtimes working.
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `paywall_${crypto.randomUUID()}`
  }
  return `paywall_${Date.now()}_${Math.random().toString(36).slice(2)}`
}

export default function PaywallModal({
  open,
  onClose,
  feature = null,
  monthlyPriceRwf = DEFAULT_MONTHLY_PRICE_RWF,
  includePlatinum = false,
  defaultChoice = 'daily',
  onSuccess,
}) {
  const { refresh } = useAccess() || {}
  const [choice, setChoice] = useState(defaultChoice)
  const [status, setStatus] = useState('idle') // idle | processing | success | error
  const [error, setError] = useState('')
  // Minted once per selection so retries of the same intent reuse it.
  const idemKey = useRef(null)

  const options = useMemo(() => {
    const all = {
      ...BILLING,
      monthly: { ...BILLING.monthly, priceRwf: Number(monthlyPriceRwf) || DEFAULT_MONTHLY_PRICE_RWF },
    }
    const keys = includePlatinum ? ['daily', 'monthly', 'platinum'] : ['daily', 'monthly']
    return keys.reduce((acc, key) => ({ ...acc, [key]: all[key] }), {})
  }, [monthlyPriceRwf, includePlatinum])

  const optionKeys = Object.keys(options)

  // Reset when the modal opens or the selection changes, and mint a fresh
  // idempotency key for the new logical charge.
  useEffect(() => {
    if (!open) return
    setStatus('idle')
    setError('')
    idemKey.current = newIdempotencyKey()
  }, [open, choice])

  useEffect(() => {
    if (!open) return
    setChoice(options[defaultChoice] ? defaultChoice : 'daily')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultChoice])

  const selected = options[choice]
  const locked = status === 'processing'

  const choose = useCallback((next) => {
    if (locked) return
    setChoice(next)
  }, [locked])

  const pay = useCallback(async () => {
    if (locked) return
    setStatus('processing')
    setError('')
    try {
      if (!idemKey.current) idemKey.current = newIdempotencyKey()
      await api.post('/portal/plans/purchase', {
        kind: choice,
        idempotencyKey: idemKey.current,
      })
      setStatus('success')
      // Re-read the authoritative access matrix so unlocked controls open now.
      // Guarded: `refresh` may be absent (no provider) or return a non-promise.
      try {
        const result = refresh?.()
        if (result && typeof result.catch === 'function') result.catch(() => {})
      } catch {
        /* a failed refresh must never block the success state */
      }
      onSuccess?.({ billing: choice, priceRwf: selected.priceRwf })
    } catch (e) {
      setStatus('error')
      setError(e?.response?.data?.message || e?.message || 'Payment could not be completed.')
    }
  }, [locked, selected, choice, refresh, onSuccess])

  if (!open) return null

  const title = feature ? `Unlock ${feature.replace(/_/g, ' ')}` : 'Unlock full access'

  return (
    <Modal
      open={open}
      onClose={locked ? undefined : onClose}
      size="md"
      title={title}
      description={`Choose how you'd like to pay. ${includePlatinum ? 'Three' : 'Two'} simple options — cancel any time.`}
      hideClose={locked}
    >
      {status === 'success' ? (
        <div className="px-1 py-6 text-center" data-testid="paywall-success">
          <CheckCircle2 className="mx-auto h-12 w-12 text-brand-600" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-900">You're all set</p>
          <p className="mt-1 text-xs text-slate-500">
            Your {selected.label.toLowerCase()} is active. Enjoy full access.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="btn-primary mt-5 inline-flex items-center gap-2"
            data-testid="paywall-done"
          >
            <Sparkles size={15} /> Done
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div role="radiogroup" aria-label="Billing period" className={`grid gap-3 ${includePlatinum ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
            {optionKeys.map((key) => {
              const opt = options[key]
              const Icon = opt.icon
              const active = choice === key
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={locked}
                  onClick={() => choose(key)}
                  data-testid={`paywall-option-${key}`}
                  className={[
                    'rounded-xl p-4 text-left ring-1 transition',
                    active
                      ? 'bg-brand-600 text-white ring-brand-600'
                      : 'bg-surface text-slate-700 ring-line hover:ring-brand-300',
                  ].join(' ')}
                >
                  <span className="flex items-center gap-2">
                    <Icon size={16} className={active ? 'text-white' : 'text-brand-600'} aria-hidden="true" />
                    <span className="text-xs uppercase tracking-wide opacity-80">{opt.cadence}</span>
                  </span>
                  <span className={active ? 'mt-1 block text-lg font-extrabold text-white' : 'mt-1 block text-lg font-extrabold text-slate-900'}>
                    {formatMoney(opt.priceRwf)}
                  </span>
                  <span className={active ? 'mt-0.5 block text-xs text-white/85' : 'mt-0.5 block text-xs text-slate-500'}>
                    {opt.blurb}
                  </span>
                </button>
              )
            })}
          </div>

          {error && (
            <p data-testid="paywall-error" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={pay}
            disabled={locked}
            data-testid="paywall-cta"
            className="btn-primary flex min-h-11 w-full items-center justify-center gap-2"
          >
            {locked && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {locked
              ? 'Processing…'
              : `Pay ${formatMoney(selected.priceRwf)} — ${selected.label.toLowerCase()}`}
          </button>

          <p className="text-center text-[11px] text-slate-400">
            Paid from your wallet. You can manage or cancel this from your subscription any time.
          </p>
        </div>
      )}
    </Modal>
  )
}
