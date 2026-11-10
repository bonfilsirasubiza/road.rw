import { useEffect, useMemo, useRef, useState } from 'react'
import { Wallet, PlusCircle, CheckCircle2, Smartphone, CreditCard, Landmark, Loader2 } from 'lucide-react'
import PaymentService, { MIN_AMOUNT } from '../../services/paymentService'
import { rewardsActions } from '../../store/rewardsStore'
import { fill, rewardsCopy } from '../../content/rewardsCopy'

const ICONS = { phone: Smartphone, card: CreditCard, bank: Landmark }

/**
 * Inline top-up / withdraw panel.
 *
 * Deliberately NOT a dialog: it expands in place under the trigger, moves focus
 * into the amount field, closes on Escape, and returns focus to whatever was
 * focused before it opened. The mutation runs through the shared rewards store,
 * so the balance shown here and on My Profile stay in step with no reload.
 */
export default function MoneyPanel({ open, mode = 'withdraw', balance = 0, onClose, onDone, onToast }) {
  const copy = mode === 'withdraw' ? rewardsCopy.withdraw : rewardsCopy.topUp
  const methods = useMemo(() => PaymentService.getMethods(), [])
  const inputRef = useRef(null)
  const returnFocusRef = useRef(null)
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('mobile_money')
  const [step, setStep] = useState('form')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    returnFocusRef.current = document.activeElement
    setAmount('')
    setMethod('mobile_money')
    setStep('form')
    setError('')
    setSubmitting(false)
    const id = window.setTimeout(() => inputRef.current?.focus(), 0)
    return () => {
      window.clearTimeout(id)
      const node = returnFocusRef.current
      if (node && typeof node.focus === 'function') node.focus()
    }
  }, [open, mode])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape' && !submitting) {
        e.preventDefault()
        onClose?.()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, submitting, onClose])

  if (!open) return null

  const numeric = Number(amount) || 0
  const preview = PaymentService.getFeePreview({ amount: numeric, method, mode })

  const continueToReview = () => {
    const err = PaymentService.validate({ amount: numeric, method, availableBalance: balance, mode })
    if (err) {
      setError(err)
      return
    }
    setError('')
    setStep('review')
  }

  const submit = async () => {
    if (submitting) return
    setSubmitting(true)
    setError('')
    try {
      const action = mode === 'withdraw' ? rewardsActions.withdraw : rewardsActions.topUp
      const result = await action({ amount: numeric, method })
      setStep('success')
      onToast?.(mode === 'withdraw' ? copy.successWithdraw : copy.successTopUp)
      onDone?.({ amount: numeric, method, mode, ...result })
    } catch (e) {
      setError(e?.message || copy.error)
      setStep('form')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      data-testid="money-panel"
      data-mode={mode}
      role="region"
      aria-label={copy.title}
      className="mt-4 rounded-2xl border border-line bg-white p-4 sm:p-5"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
          {mode === 'withdraw' ? <Wallet className="h-5 w-5" aria-hidden="true" /> : <PlusCircle className="h-5 w-5" aria-hidden="true" />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-extrabold tracking-tight text-heading">{copy.title}</h3>
          <p className="text-xs text-slate-500">{copy.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label={rewardsCopy.close}
          data-testid="money-close"
          className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
        >
          ×
        </button>
      </div>

      {step === 'success' ? (
        <div className="py-6 text-center">
          <CheckCircle2 className="mx-auto h-11 w-11 text-brand-600" aria-hidden="true" />
          <p className="mt-3 text-sm font-bold text-heading" data-testid="money-success">{copy.successTitle}</p>
          <p className="mt-1 text-xs text-slate-500">{mode === 'withdraw' ? copy.successWithdraw : copy.successTopUp}</p>
          <button
            type="button"
            onClick={onClose}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-brand-500 px-5 text-sm font-bold text-white hover:bg-brand-700"
          >
            {rewardsCopy.done}
          </button>
        </div>
      ) : step === 'review' ? (
        <div className="mt-4">
          <dl className="space-y-2 text-sm">
            <div className="flex items-center justify-between"><dt className="text-slate-500">{rewardsCopy.amount}</dt><dd className="font-bold text-heading">{numeric.toLocaleString('en-US')} RWF</dd></div>
            <div className="flex items-center justify-between"><dt className="text-slate-500">{rewardsCopy.method}</dt><dd className="font-semibold text-slate-800">{methods.find((m) => m.id === method)?.label}</dd></div>
            <div className="flex items-center justify-between"><dt className="text-slate-500">{rewardsCopy.fee}</dt><dd className="font-semibold text-slate-800">{preview.fee.toLocaleString('en-US')} RWF</dd></div>
            <div className="flex items-center justify-between border-t border-line pt-2"><dt className="font-semibold text-slate-700">{rewardsCopy.total}</dt><dd className="font-extrabold text-heading">{preview.total.toLocaleString('en-US')} RWF</dd></div>
          </dl>
          {error && <p data-testid="money-error" className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700">{error}</p>}
          <div className="mt-5 flex gap-2">
            <button type="button" onClick={() => setStep('form')} disabled={submitting} className="min-h-11 flex-1 rounded-full border border-line px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50">{rewardsCopy.edit}</button>
            <button
              type="button"
              onClick={submit}
              disabled={submitting}
              data-testid="money-confirm"
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}{copy.confirm}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <label className="block text-xs font-semibold text-slate-500" htmlFor={`money-amount-${mode}`}>{rewardsCopy.amount}</label>
          <div className="mt-1.5 flex items-center rounded-2xl border border-line px-3 focus-within:border-brand-500">
            <input
              id={`money-amount-${mode}`}
              ref={inputRef}
              type="number"
              inputMode="numeric"
              value={amount}
              onChange={(e) => { setAmount(e.target.value); setError('') }}
              placeholder={String(MIN_AMOUNT)}
              data-testid="money-amount"
              className="min-w-0 flex-1 bg-transparent py-3 text-lg font-bold text-heading outline-none"
            />
            <span className="text-sm font-semibold text-slate-400">RWF</span>
          </div>
          {mode === 'withdraw' && <p className="mt-1 text-xs text-slate-400">{fill(rewardsCopy.available, { n: balance.toLocaleString('en-US') })}</p>}

          <div className="mt-4 flex flex-wrap gap-2">
            {[MIN_AMOUNT, MIN_AMOUNT * 5, MIN_AMOUNT * 10].map((q) => (
              <button key={q} type="button" onClick={() => { setAmount(String(q)); setError('') }} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-brand-500 hover:text-brand-700">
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
                  className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition ${active ? 'border-brand-500 bg-brand-50' : 'border-line hover:bg-slate-50'}`}
                >
                  <Icon className={`h-5 w-5 ${active ? 'text-brand-700' : 'text-slate-400'}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-heading">{m.label}</span>
                    <span className="block text-xs text-slate-400">{m.hint}</span>
                  </span>
                </button>
              )
            })}
          </div>

          <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2.5 text-sm">
            <span className="text-slate-500">{rewardsCopy.fee}</span>
            <span data-testid="money-fee" className="font-bold text-heading">{preview.fee.toLocaleString('en-US')} RWF</span>
          </div>

          {error && <p data-testid="money-error" className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700">{error}</p>}

          <button
            type="button"
            onClick={continueToReview}
            data-testid="money-continue"
            className="mt-5 flex min-h-11 w-full items-center justify-center rounded-full bg-brand-500 px-5 text-sm font-bold text-white hover:bg-brand-700"
          >
            {copy.cta}
          </button>
        </div>
      )}
    </div>
  )
}
