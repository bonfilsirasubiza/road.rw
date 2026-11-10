import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Wallet as WalletIcon,
  ArrowDownLeft,
  ArrowUpRight,
  Smartphone,
  CreditCard,
  Building2,
  History,
  RefreshCw,
  ShieldCheck,
  Lock,
  Info,
  AlertTriangle,
  Loader2,
  Plus,
  Minus
} from 'lucide-react'
import api from '../api/client'
import Modal from '../components/Modal'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import { useAccess } from '../context/AccessContext'
import { useReducedMotion } from '../components/motion'

/**
 * Member wallet: balance, add money, withdraw, history.
 *
 * Three rules from the server are mirrored here so the UI never lies, but the
 * server remains the authority:
 *  - a deposit does not change the balance until the provider's signed webhook
 *    arrives, so the button says "waiting for your payment" rather than adding
 *    money locally,
 *  - a withdrawal is reserved immediately and only completes if the provider
 *    agrees, so it is shown as pending,
 *  - every request carries a client-generated idempotency key, so a double tap
 *    cannot create two withdrawals.
 */

const RWF = (value) => `${Number(value || 0).toLocaleString('en-US')} RWF`

const METHOD_LABEL = {
  MOBILE_MONEY: 'Mobile money',
  CARD: 'Card',
  BANK: 'Bank transfer'
}

const METHOD_ICON = {
  MOBILE_MONEY: Smartphone,
  CARD: CreditCard,
  BANK: Building2
}

const STATUS_STYLE = {
  COMPLETED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  FAILED: 'bg-rose-50 text-rose-700 ring-rose-200'
}

/** One key per attempt, so a retry of the *same* attempt cannot double-charge. */
function newIdempotencyKey(prefix) {
  const random =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  return `${prefix}_${random}`
}

function amountOptions(base) {
  return [base, base * 2, base * 5, base * 10].map((n) => n.toLocaleString('en-US'))
}

export default function Wallet() {
  const toast = useToast()
  const { user, refreshUser } = useAuth()
  const { refresh: refreshAccess } = useAccess()
  const reducedMotion = useReducedMotion()

  const [balance, setBalance] = useState(null)
  const [rows, setRows] = useState([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [loading, setLoading] = useState(true)
  const [reloadNonce, setReloadNonce] = useState(0)

  const [depositOpen, setDepositOpen] = useState(false)
  const [withdrawOpen, setWithdrawOpen] = useState(false)

  const available = Number(balance?.balance || 0)
  const minWithdraw = Number(balance?.minWithdraw || 0)
  const methods = balance?.methods?.length ? balance.methods : ['MOBILE_MONEY']
  const emailVerified = balance?.emailVerified ?? user?.emailVerified ?? false

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [balanceRes, listRes] = await Promise.all([
        api.get('/wallet/balance'),
        api.get('/wallet/transactions', { params: { page, size: 20 } })
      ])
      setBalance(balanceRes.data)
      const data = listRes.data || {}
      setRows(data.content || [])
      setTotalPages(data.totalPages ?? 0)
    } catch (err) {
      // A verification failure should send them to the banner, not a dead end.
      if (err.code === 'EMAIL_NOT_VERIFIED') {
        toast.error('Verify your email to use the wallet.')
        return
      }
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }, [page, toast])

  useEffect(() => {
    load()
  }, [load, reloadNonce])

  const activity = useMemo(
    () =>
      rows.map((row) => ({
        ...row,
        signed: row.type === 'deposit' ? Number(row.amount) : -Number(row.amount)
      })),
    [rows]
  )

  if (loading && !balance) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <RefreshCw className={reducedMotion ? 'h-6 w-6 text-slate-400' : 'h-6 w-6 animate-spin text-slate-400'} />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-10 bg-white min-h-screen">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Wallet</h1>
          <p className="mt-1 text-sm text-slate-500">
            Pay for plans and rewards, and cash out when you are done.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setReloadNonce((n) => n + 1)
          }}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
          >
          <RefreshCw size={15} /> Refresh
        </button>
      </header>

      {!emailVerified && (
        <div className="mt-6 flex items-start gap-3 rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" />
          <p className="text-sm text-amber-900">
            Verify your email before adding money or withdrawing. It keeps your money tied to{' '}
            <span className="font-medium">you</span>, not to a phone number someone else can claim.
          </p>
        </div>
      )}

      <section className="mt-6 overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-rose-600 p-6 text-white shadow-lg sm:p-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-white/90">Available balance</p>
            <p className="mt-2 text-4xl font-extrabold sm:text-5xl">{RWF(available)}</p>
            <p className="mt-2 text-xs text-white/80">
              Minimum withdrawal {RWF(minWithdraw)} · {balance?.provider === 'sandbox' ? 'Sandbox payments' : 'Secure payments'}
            </p>
          </div>
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
            <WalletIcon size={28} className="text-white" />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setDepositOpen(true)}
            disabled={!emailVerified}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-primary transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-60 shadow-lg"
          >
            <ArrowDownLeft size={16} /> Top Up
          </button>
          <button
            type="button"
            onClick={() => setWithdrawOpen(true)}
            disabled={!emailVerified}
            className="inline-flex items-center gap-2 rounded-xl bg-white/20 px-5 py-2.5 text-sm font-semibold text-white ring-1 ring-inset ring-white/40 transition hover:bg-white/30 disabled:cursor-not-allowed disabled:opacity-60 backdrop-blur"
          >
            <ArrowUpRight size={16} /> Withdraw
          </button>
        </div>
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <History size={18} className="text-primary" /> Transaction History
          </h2>
        </div>

        {activity.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
              <History className="h-6 w-6 text-slate-400" />
            </div>
            <p className="mt-3 text-sm font-medium text-slate-900">No transactions yet</p>
            <p className="mt-1 text-sm text-slate-500">Add money to get started</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white border border-slate-200 shadow-sm">
            {activity.map((row) => {
              const Icon = METHOD_ICON[row.method] || WalletIcon
              return (
                <li key={row.id} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50 transition">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${row.type === 'deposit' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                    {row.type === 'deposit' ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {row.type === 'deposit' ? 'Money added' : 'Withdrawal'}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {METHOD_LABEL[row.method] || row.method || '—'}
                      {row.phone ? ` · ${row.phone}` : ''} ·{' '}
                      {new Date(row.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-sm font-semibold ${
                        row.signed >= 0 ? 'text-emerald-700' : 'text-slate-900'
                      }`}
                    >
                      {row.signed >= 0 ? '+' : '-'} {RWF(Math.abs(row.signed))}
                    </p>
                    <span
                      className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ${
                        STATUS_STYLE[row.status] || 'bg-slate-50 text-slate-600 ring-slate-200'
                      }`}
                    >
                      {row.status === 'PENDING' ? 'Pending' : row.status === 'COMPLETED' ? 'Completed' : 'Failed'}
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="rounded-lg px-3 py-1.5 font-medium text-slate-600 transition hover:bg-ink-600 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-slate-500">
              Page {page + 1} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={page + 1 >= totalPages}
              className="rounded-lg px-3 py-1.5 font-medium text-slate-600 transition hover:bg-ink-600 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </section>

      <MoneyDialog
        open={depositOpen}
        mode="deposit"
        methods={methods}
        minWithdraw={minWithdraw}
        quickAmounts={amountOptions(5000)}
        balance={available}
        onClose={() => setDepositOpen(false)}
        onDone={async () => {
          setDepositOpen(false)
          setReloadNonce((n) => n + 1)
          refreshAccess()
        }}
      />

      <MoneyDialog
        open={withdrawOpen}
        mode="withdraw"
        methods={methods}
        minWithdraw={minWithdraw}
        quickAmounts={amountOptions(minWithdraw || 1000)}
        balance={available}
        onClose={() => setWithdrawOpen(false)}
        onDone={async () => {
          setWithdrawOpen(false)
          setReloadNonce((n) => n + 1)
          refreshUser()
          refreshAccess()
        }}
      />
    </div>
  )
}

/**
 * One dialog for both directions.
 *
 * The idempotency key is created when the dialog opens and reused for every
 * submit attempt inside it, so a failed-then-retried submission cannot produce a
 * second collection or a second reservation. Opening the dialog again is a new
 * intent and gets a new key.
 */
function MoneyDialog({ open, mode, methods, minWithdraw, quickAmounts, balance, onClose, onDone }) {
  const toast = useToast()
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState(methods[0] || 'MOBILE_MONEY')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)
  const [instructions, setInstructions] = useState(null)
  const [idempotencyKey, setIdempotencyKey] = useState(() => newIdempotencyKey(mode))

  useEffect(() => {
    if (!open) return
    setAmount('')
    setMethod(methods[0] || 'MOBILE_MONEY')
    setPhone('')
    setBusy(false)
    setInstructions(null)
    setIdempotencyKey(newIdempotencyKey(mode))
  }, [open, mode, methods])

  const isWithdraw = mode === 'withdraw'
  const parsed = Number(amount)
  const needsPhone = method === 'MOBILE_MONEY'

  const amountError =
    !amount
      ? null
      : !Number.isFinite(parsed) || parsed <= 0
        ? 'Enter an amount greater than zero'
        : isWithdraw && parsed < minWithdraw
          ? `The minimum withdrawal is ${RWF(minWithdraw)}`
          : isWithdraw && parsed > balance
            ? `You only have ${RWF(balance)} available`
            : null

  const phoneError =
    needsPhone && phone && phone.replace(/[^0-9]/g, '').length < 9
      ? 'Enter the full mobile money number, including the country code'
      : null

  const canSubmit = Boolean(amount) && !amountError && !phoneError && (!needsPhone || phone) && !busy

  async function submit(event) {
    event.preventDefault()
    if (!canSubmit) return
    setBusy(true)
    try {
      const res = await api.post(`/wallet/${isWithdraw ? 'withdraw' : 'deposit'}`, {
        amount: parsed,
        method,
        phone: needsPhone ? phone : undefined,
        idempotencyKey
      })
      const data = res.data || {}
      if (isWithdraw) {
        toast.success(
          data.status === 'COMPLETED'
            ? 'Withdrawal sent to your mobile money.'
            : 'Withdrawal reserved. It will complete shortly.'
        )
        onDone()
      } else {
        setInstructions(data.instructions || 'Complete the payment on your phone.')
        toast.success('Payment started. Your balance updates once it is confirmed.')
      }
    } catch (err) {
      toast.error(err.message)
      if (err.code === 'EMAIL_NOT_VERIFIED') onDone()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isWithdraw ? 'Withdraw money' : 'Add money'}
      description={
        isWithdraw
          ? `You have ${RWF(balance)} available. The minimum is ${RWF(minWithdraw)}.`
          : 'Pay with mobile money or card. Your balance updates once the payment is confirmed.'
      }
      footer={
        <>
          <button
            type="button"
            onClick={onDone}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-ink-600 hover:text-slate-900"
          >
            {instructions ? 'Close' : 'Cancel'}
          </button>
          {!instructions && (
            <button
              type="submit"
              form="money-dialog-form"
              disabled={!canSubmit}
              className="btn-primary"
            >
              {busy ? 'Working…' : isWithdraw ? 'Withdraw' : 'Continue to payment'}
            </button>
          )}
        </>
      }
    >
      {instructions ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl bg-brand-50 p-4 ring-1 ring-brand-200">
            <ShieldCheck size={18} className="mt-0.5 shrink-0 text-brand-600" />
            <p className="text-sm text-slate-700">{instructions}</p>
          </div>
          <p className="flex items-start gap-2 text-xs text-slate-500">
            <Info size={14} className="mt-0.5 shrink-0" />
            Your balance changes only after your provider confirms the payment. Refresh this page in a
            moment to see it.
          </p>
        </div>
      ) : (
        <form id="money-dialog-form" onSubmit={submit} className="space-y-5">
          <div>
            <label htmlFor="money-amount" className="text-sm font-medium text-slate-700">
              Amount (RWF)
            </label>
            <input
              id="money-amount"
              type="number"
              inputMode="numeric"
              min="0"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-lg font-semibold text-slate-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
              placeholder="0"
              autoFocus
            />
            {amountError && <p className="mt-1.5 text-xs text-rose-600">{amountError}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              {quickAmounts.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setAmount(String(value))}
                  className="rounded-lg bg-ink-600 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-ink-500"
                >
                  {value}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-sm font-medium text-slate-700">
              {isWithdraw ? 'Send to' : 'Pay with'}
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {methods.map((option) => {
                const Icon = METHOD_ICON[option] || WalletIcon
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setMethod(option)}
                    className={[
                      'flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition',
                      method === option
                        ? 'bg-brand-600 text-white'
                        : 'bg-ink-600 text-slate-600 ring-1 ring-line hover:bg-ink-500'
                    ].join(' ')}
                  >
                    <Icon size={16} />
                    {METHOD_LABEL[option] || option}
                  </button>
                )
              })}
            </div>
          </div>

          {needsPhone && (
            <div>
              <label htmlFor="money-phone" className="text-sm font-medium text-slate-700">
                Mobile money number
              </label>
              <input
                id="money-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-slate-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
                placeholder="+250 788 000 000"
              />
              {phoneError ? (
                <p className="mt-1.5 text-xs text-rose-600">{phoneError}</p>
              ) : (
                <p className="mt-1.5 text-xs text-slate-500">
                  {isWithdraw
                    ? 'The money is sent to this number, so use one you control.'
                    : 'You will get a prompt on this phone to approve the payment.'}
                </p>
              )}
            </div>
          )}

          <p className="flex items-start gap-2 text-xs text-slate-500">
            <Lock size={14} className="mt-0.5 shrink-0" />
            {isWithdraw
              ? 'Submitting twice will not withdraw twice — each attempt carries a one-time key.'
              : 'Your balance is credited only after your provider confirms the payment.'}
          </p>
        </form>
      )}
    </Modal>
  )
}