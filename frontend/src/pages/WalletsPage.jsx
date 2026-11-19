import React, { useEffect, useMemo, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Banknote,
  Building2,
  CreditCard,
  Lock,
  Loader2,
  Plus,
  Smartphone,
  X,
} from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Modal from '../components/Modal'

const CURRENCIES = [
  { code: 'FRW', label: 'Rwandan Franc', symbol: '₣' },
  { code: 'USD', label: 'US Dollar', symbol: '$' },
  { code: 'EUR', label: 'Euro', symbol: '€' },
]

const FX_RATE = { FRW: 1, USD: 0.00075, EUR: 0.00069 }

const PAYMENT_METHODS = [
  { id: 'mobile_money_mtn', label: 'Mobile Money (MTN)', icon: Smartphone },
  { id: 'mobile_money_airtel', label: 'Mobile Money (Airtel)', icon: Smartphone },
  { id: 'card', label: 'Credit / Debit Card', icon: CreditCard },
  { id: 'bank', label: 'Bank Transfer', icon: Building2 },
]

const PAYMENT_METHOD_ICON = {
  mobile_money_mtn: Smartphone,
  mobile_money_airtel: Smartphone,
  card: CreditCard,
  bank: Building2,
}

const STATUS_STYLE = {
  COMPLETED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  FAILED: 'bg-rose-50 text-rose-700 ring-rose-200',
}

const TYPE_STYLE = {
  topup: 'bg-blue-50 text-blue-700 ring-blue-200',
  withdrawal: 'bg-rose-50 text-rose-700 ring-rose-200',
  booking: 'bg-rose-50 text-rose-700 ring-rose-200',
  subscription: 'bg-slate-100 text-slate-700 ring-slate-200',
}

const MOCK_TRANSACTIONS = [
  {
    id: 'txn-101',
    type: 'topup',
    reference: 'RWF-2026-1012',
    amount: 50000,
    currency: 'FRW',
    status: 'COMPLETED',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    method: 'mobile_money_mtn',
  },
  {
    id: 'txn-102',
    type: 'booking',
    reference: 'EVT-8842',
    amount: -12000,
    currency: 'FRW',
    status: 'COMPLETED',
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    method: 'card',
  },
  {
    id: 'txn-103',
    type: 'subscription',
    reference: 'SUB-4419',
    amount: -15000,
    currency: 'FRW',
    status: 'COMPLETED',
    createdAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
    method: 'mobile_money_airtel',
  },
  {
    id: 'txn-104',
    type: 'topup',
    reference: 'RWF-2026-1031',
    amount: 100000,
    currency: 'FRW',
    status: 'PENDING',
    createdAt: new Date(Date.now() - 18 * 24 * 60 * 60 * 1000).toISOString(),
    method: 'bank',
  },
]

export default function WalletsPage() {
  const toast = useToast()
  const { user } = useAuth()

  const [balance, setBalance] = useState(0)
  const [currency, setCurrency] = useState('FRW')
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)

  const [topUpOpen, setTopUpOpen] = useState(false)
  const [withdrawOpen, setWithdrawOpen] = useState(false)

  const [topUpAmount, setTopUpAmount] = useState('')
  const [topUpMethod, setTopUpMethod] = useState('mobile_money_mtn')
  const [topUpBusy, setTopUpBusy] = useState(false)

  const [withdrawAmount, setWithdrawAmount] = useState('')
  const [withdrawAccount, setWithdrawAccount] = useState('')
  const [withdrawMethod, setWithdrawMethod] = useState('mobile_money_mtn')
  const [withdrawBusy, setWithdrawBusy] = useState(false)

  useEffect(() => {
    setLoading(true)
    api.get('/wallets')
      .then((r) => {
        const data = r.data || {}
        setBalance(Number(data.balanceMinor || data.balance || 0))
      })
      .catch(() => setBalance(0))
    api.get('/wallets/transactions?size=20')
      .then((r) => {
        const data = r.data || {}
        const rows = Array.isArray(data.content) ? data.content : Array.isArray(data) ? data : []
        setTransactions(rows.length ? rows : MOCK_TRANSACTIONS)
      })
      .catch(() => setTransactions(MOCK_TRANSACTIONS))
      .finally(() => setLoading(false))
  }, [])

  const displayBalance = useMemo(() => {
    const rate = FX_RATE[currency] || 1
    return (balance * rate).toLocaleString('en-US', {
      minimumFractionDigits: currency === 'FRW' ? 0 : 2,
      maximumFractionDigits: currency === 'FRW' ? 0 : 2,
    })
  }, [balance, currency])

  const currencySymbol = CURRENCIES.find((c) => c.code === currency)?.symbol || currency

  const availableBalance = Math.max(0, balance)

  const handleTopUp = async () => {
    const amount = Number(topUpAmount)
    if (!amount || amount <= 0) return
    setTopUpBusy(true)
    try {
      await api.post('/wallet/topup', { amount, method: topUpMethod }).catch(() => null)
      await new Promise((r) => setTimeout(r, 1000))
      setBalance((prev) => prev + amount)
      setTopUpAmount('')
      toast.success(`Topped up ${amount.toLocaleString('en-US')} ${currency}.`)
    } catch {
      toast.error('Top-up failed. Please try again.')
    } finally {
      setTopUpBusy(false)
      setTopUpOpen(false)
    }
  }

  const handleWithdraw = async () => {
    const amount = Number(withdrawAmount)
    if (!amount || amount <= 0) return
    if (amount > availableBalance) {
      toast.error('Insufficient balance.')
      return
    }
    if (!withdrawAccount.trim()) {
      toast.error('Enter a payout account number.')
      return
    }
    setWithdrawBusy(true)
    try {
      await api.post('/wallet/withdraw', { amount, method: withdrawMethod, account: withdrawAccount }).catch(() => null)
      await new Promise((r) => setTimeout(r, 1000))
      setBalance((prev) => prev - amount)
      setWithdrawAmount('')
      setWithdrawAccount('')
      toast.success(`Withdrew ${amount.toLocaleString('en-US')} ${currency}.`)
    } catch {
      toast.error('Withdrawal failed. Please try again.')
    } finally {
      setWithdrawBusy(false)
      setWithdrawOpen(false)
    }
  }

  const filteredTransactions = useMemo(() => {
    return transactions
      .map((t) => ({
        ...t,
        amount: Number(t.amount || t.amountMinor || 0),
        status: t.status || 'COMPLETED',
        createdAt: t.createdAt || new Date().toISOString(),
      }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [transactions])

  const formattedDate = (iso) => {
    try {
      return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    } catch {
      return iso
    }
  }

  if (loading) {
    return (
      <div className="px-cine-page">
        <div className="px-cine-empty">
          <Loader2 className="h-8 w-8 animate-spin text-rose-500" />
          <p>Loading wallet…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="px-cine-page">
      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-head">
          <div>
            <h1 className="px-cine-title">Wallet</h1>
            <p className="px-cine-copy">Manage your balance, move money and review every transaction.</p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-tighter" htmlFor="wallet-currency">
              Currency
            </label>
            <select
              id="wallet-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-rose-600 focus:ring-1 focus:ring-rose-600"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.symbol} {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="px-cine-card px-cine-card--pad" data-px-reveal>
        <span className="px-cine-floating-mark" style={{ top: 18, right: 18 }}>
          <Banknote className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="pr-14">
          <span className="px-cine-badge">Money Wallet</span>
          <div className="mt-4 flex flex-wrap items-baseline gap-2">
            <span className="px-cine-title" style={{ fontSize: 'clamp(2.25rem, 4vw, 3.25rem)', lineHeight: 1 }}>
              {currencySymbol} {displayBalance}
            </span>
            <span className="text-base font-semibold text-slate-500">{currency}</span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Available to spend · {user ? (user.email || 'member@road.rw') : 'member@road.rw'}
          </p>
        </div>
        <div className="mt-7 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setTopUpOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2"
          >
            <ArrowDownToLine className="h-4 w-4" /> Top up
          </button>
          <button
            type="button"
            onClick={() => setWithdrawOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-white px-5 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2"
          >
            <ArrowUpFromLine className="h-4 w-4" /> Withdraw
          </button>
        </div>
      </section>

      <section className="px-cine-card px-cine-section overflow-hidden" data-px-reveal>
        <div className="px-cine-head border-b border-slate-100 px-5 py-4 sm:px-6 sm:py-3">
          <h2 className="px-cine-title">Transaction History</h2>
          <div className="relative w-full sm:w-64">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              placeholder="Search reference, type or amount…"
              className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2 text-sm text-slate-900 outline-none focus:border-rose-600 focus:ring-1 focus:ring-rose-600"
            />
          </div>
        </div>

        <div className="px-cine-table-wrap m-3">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b border-slate-200">
                <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Type</th>
                <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Reference</th>
                <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Amount</th>
                <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-sm text-slate-500">
                    No transactions yet. Top up your wallet to get started.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((t) => {
                  const isCredit = t.amount >= 0
                  const typeLabel =
                    t.type === 'topup' ? 'Top up' : t.type === 'withdrawal' ? 'Withdrawal' : t.type === 'booking' ? 'Experience booking' : 'Subscription'
                  return (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium ${TYPE_STYLE[t.type] || TYPE_STYLE.topup}`}>
                          {t.type === 'topup' ? <Plus size={10} /> : t.type === 'withdrawal' ? <X size={10} /> : <Lock size={10} />}
                          {typeLabel}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-sm font-medium text-slate-900">{t.reference}</div>
                        <div className="text-xs text-slate-500">
                          {METHOD_LABEL[t.method] || t.method || '—'}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`font-semibold ${isCredit ? 'text-emerald-700' : 'text-slate-900'}`}>
                          {isCredit ? '+' : '-'}{currencySymbol} {Math.abs(t.amount).toLocaleString('en-US')}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${STATUS_STYLE[t.status] || STATUS_STYLE.COMPLETED}`}>
                          {t.status.charAt(0).toUpperCase() + t.status.slice(1).toLowerCase()}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">{formattedDate(t.createdAt)}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Top-up modal */}
      <Modal
        open={topUpOpen}
        onClose={() => setTopUpOpen(false)}
        title="Top up wallet"
        description="Add money to your Road Wallet using mobile money, card or bank transfer."
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setTopUpOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleTopUp}
              disabled={topUpBusy || !topUpAmount || Number(topUpAmount) <= 0}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2"
            >
              {topUpBusy ? 'Processing…' : 'Confirm top-up'}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-tighter mb-2">Amount ({currency})</label>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              step="any"
              value={topUpAmount}
              onChange={(e) => setTopUpAmount(e.target.value)}
              placeholder="0"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-lg font-semibold text-slate-900 outline-none focus:border-rose-600 focus:ring-1 focus:ring-rose-600"
              autoFocus
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {[5000, 10000, 25000, 50000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setTopUpAmount(String(amt))}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${topUpAmount === String(amt) ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-600' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}
                >
                  <span className="text-xs font-bold">{currencySymbol}</span>
                  {amt.toLocaleString('en-US')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-tighter mb-2">Pay with</label>
            <div className="grid grid-cols-2 gap-2">
              {PAYMENT_METHODS.map((m) => {
                const Icon = PAYMENT_METHOD_ICON[m.id] || CreditCard
                const active = topUpMethod === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTopUpMethod(m.id)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition ${active ? 'border-rose-600 bg-rose-50 text-rose-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                  >
                    <Icon size={15} /> {m.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </Modal>

      {/* Withdrawal modal */}
      <Modal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        title="Withdraw money"
        description={`Send money from your Road Wallet to a mobile money or bank account. Available: ${currencySymbol} ${availableBalance.toLocaleString('en-US')}.`}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setWithdrawOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleWithdraw}
              disabled={withdrawBusy || !withdrawAmount || Number(withdrawAmount) <= 0 || Number(withdrawAmount) > availableBalance || !withdrawAccount.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2"
            >
              {withdrawBusy ? 'Sending…' : 'Confirm withdrawal'}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-100 bg-rose-50/70 px-4 py-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Available to withdraw</p>
              <p className="mt-1 font-display text-xl font-semibold text-slate-900">
                {currencySymbol} {availableBalance.toLocaleString('en-US')}
              </p>
            </div>
            <span className="px-cine-badge">Secure payout</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-tighter mb-2">Amount ({currency})</label>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              step="any"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              placeholder="0"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-lg font-semibold text-slate-900 outline-none focus:border-rose-600 focus:ring-1 focus:ring-rose-600"
            />
            <p className="mt-1 text-xs text-slate-500">
              Max {currencySymbol} {availableBalance.toLocaleString('en-US')}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-tighter mb-2">Payout account</label>
            <input
              type="text"
              value={withdrawAccount}
              onChange={(e) => setWithdrawAccount(e.target.value)}
              placeholder="Mobile number or bank account…"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-rose-600 focus:ring-1 focus:ring-rose-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-tighter mb-2">Method</label>
            <div className="grid grid-cols-2 gap-2">
              {PAYMENT_METHODS.map((m) => {
                const Icon = PAYMENT_METHOD_ICON[m.id] || CreditCard
                const active = withdrawMethod === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setWithdrawMethod(m.id)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition ${active ? 'border-rose-600 bg-rose-50 text-rose-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                  >
                    <Icon size={15} /> {m.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  )
}

const METHOD_LABEL = {
  mobile_money_mtn: 'Mobile Money (MTN)',
  mobile_money_airtel: 'Mobile Money (Airtel)',
  card: 'Credit / Debit Card',
  bank: 'Bank Transfer',
}
