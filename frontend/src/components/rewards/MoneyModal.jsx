import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Wallet, PlusCircle, Loader2, CheckCircle2, Smartphone, CreditCard, Landmark } from 'lucide-react'
import PaymentService, { MIN_AMOUNT } from '../../services/paymentService'
import { fill, rewardsCopy } from '../../content/rewardsCopy'

const ICONS = { phone: Smartphone, card: CreditCard, bank: Landmark }

/**
 * Withdraw / Top-up money dialog.
 *
 * Three steps: form → review → success. Amount validation, a live fee preview
 * and a method picker all come from PaymentService, and the submit button locks
 * while a request is in flight so a double click can never send two payments.
 */
export default function MoneyModal({ open, mode = 'withdraw', balance = 0, onClose, onDone, onToast }) {
  const copy = mode === 'withdraw' ? rewardsCopy.withdraw : rewardsCopy.topUp
  const methods = useMemo(() => PaymentService.getMethods(), [])
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('mobile_money')
  const [step, setStep] = useState('form')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    setAmount('')
    setMethod('mobile_money')
    setStep('form')
    setError('')
    setSubmitting(false)
  }, [open, mode])

  if (!open) return null

  const numeric = Number(amount) || 0
  const preview = PaymentService.getFeePreview({ amount: numeric, method, mode })

  const continueToReview = () => {
    const err = PaymentService.validate({ amount: numeric, method, availableBalance: balance, mode })
    if (err) { setError(err); return }
    setError('')
    setStep('review')
  }

  const submit = async () => {
    if (submitting) return
    setSubmitting(true)
    setError('')
    try {
      const payload = { amount: numeric, method }
      if (mode === 'withdraw') await PaymentService.withdraw(payload)
      else await PaymentService.topUp(payload)
      setStep('success')
      onToast?.(mode === 'withdraw' ? copy.successWithdraw : copy.successTopUp)
      onDone?.({ amount: numeric, method, mode })
    } catch (e) {
      setError(e?.message || copy.error)
      setStep('form')
    } finally {
      setSubmitting(false)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-end justify-center bg-black/45 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
      data-testid="money-modal"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !submitting) onClose?.() }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-t-3xl bg-[#FFFFFF] shadow-2xl ring-1 ring-black/5 sm:rounded-3xl">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FDECEE] text-[#B71C2C]">
            {mode === 'withdraw' ? <Wallet className="h-5 w-5" /> : <PlusCircle className="h-5 w-5" />}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">{copy.title}</h2>
            <p className="text-xs text-slate-500">{copy.subtitle}</p>
          </div>
          <button type="button" onClick={onClose} disabled={submitting} aria-label="Close" data-testid="money-close" className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === 'success' ? (
          <div className="px-5 py-8 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#B71C2C]" />
            <p className="mt-3 text-sm font-bold text-slate-900" data-testid="money-success">{copy.successTitle}</p>
            <p className="mt-1 text-xs text-slate-500">{mode === 'withdraw' ? copy.successWithdraw : copy.successTopUp}</p>
            <button type="button" onClick={onClose} className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-[#E11D2E] px-5 text-sm font-bold text-white hover:bg-[#B71C2C]">
              {rewardsCopy.done}
            </button>
          </div>
        ) : step === 'review' ? (
          <div className="px-5 py-5">
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between"><dt className="text-slate-500">{rewardsCopy.amount}</dt><dd className="font-bold text-slate-900">{numeric.toLocaleString('en-US')} RWF</dd></div>
              <div className="flex items-center justify-between"><dt className="text-slate-500">{rewardsCopy.method}</dt><dd className="font-semibold text-slate-800">{methods.find((m) => m.id === method)?.label}</dd></div>
              <div className="flex items-center justify-between"><dt className="text-slate-500">{rewardsCopy.fee}</dt><dd className="font-semibold text-slate-800">{preview.fee.toLocaleString('en-US')} RWF</dd></div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-2"><dt className="font-semibold text-slate-700">{rewardsCopy.total}</dt><dd className="font-extrabold text-slate-900">{preview.total.toLocaleString('en-US')} RWF</dd></div>
            </dl>
            {error && <p data-testid="money-error" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">{error}</p>}
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setStep('form')} disabled={submitting} className="min-h-11 flex-1 rounded-full border border-slate-200 px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50">{rewardsCopy.edit}</button>
              <button type="button" onClick={submit} disabled={submitting} data-testid="money-confirm" className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#E11D2E] px-4 text-sm font-bold text-white hover:bg-[#B71C2C] disabled:opacity-60">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}{copy.confirm}
              </button>
            </div>
          </div>
        ) : (
          <div className="px-5 py-5">
            <label className="block text-xs font-semibold text-slate-500" htmlFor="money-amount">{rewardsCopy.amount}</label>
            <div className="mt-1.5 flex items-center rounded-2xl border border-slate-200 px-3 focus-within:border-[#E11D2E]">
              <input
                id="money-amount"
                type="number"
                inputMode="numeric"
                value={amount}
                onChange={(e) => { setAmount(e.target.value); setError('') }}
                placeholder={String(MIN_AMOUNT)}
                data-testid="money-amount"
                className="min-w-0 flex-1 bg-transparent py-3 text-lg font-bold text-slate-900 outline-none"
              />
              <span className="text-sm font-semibold text-slate-400">RWF</span>
            </div>
            {mode === 'withdraw' && <p className="mt-1 text-xs text-slate-400">{fill(rewardsCopy.available, { n: balance.toLocaleString('en-US') })}</p>}

            <div className="mt-4 flex flex-wrap gap-2">
              {[MIN_AMOUNT, MIN_AMOUNT * 5, MIN_AMOUNT * 10].map((q) => (
                <button key={q} type="button" onClick={() => { setAmount(String(q)); setError('') }} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-[#E11D2E] hover:text-[#B71C2C]">
                  {q.toLocaleString('en-US')}
                </button>
              ))}
            </div>

            <p className="mt-5 text-xs font-semibold text-slate-500">{rewardsCopy.method}</p>
            <div className="mt-2 space-y-2">
              {methods.map((m) => {
                const Icon = ICONS[m.icon] || Wallet
                const active = method === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    aria-pressed={active}
                    data-testid={`money-method-${m.id}`}
                    className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition ${active ? 'border-[#E11D2E] bg-[#FDECEE]' : 'border-slate-200 hover:bg-slate-50'}`}
                  >
                    <Icon className={`h-5 w-5 ${active ? 'text-[#B71C2C]' : 'text-slate-400'}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-slate-900">{m.label}</span>
                      <span className="block text-xs text-slate-400">{m.hint}</span>
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2.5 text-sm">
              <span className="text-slate-500">{rewardsCopy.fee}</span>
              <span data-testid="money-fee" className="font-bold text-slate-900">{preview.fee.toLocaleString('en-US')} RWF</span>
            </div>

            {error && <p data-testid="money-error" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">{error}</p>}

            <button type="button" onClick={continueToReview} data-testid="money-continue" className="mt-5 flex min-h-11 w-full items-center justify-center rounded-full bg-[#E11D2E] px-5 text-sm font-bold text-white hover:bg-[#B71C2C]">
              {copy.cta}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
