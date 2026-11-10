import { useEffect, useState } from 'react'
import { earningsApi } from '../../api/earnings'
import { useProviderTheme, PageHeader, ErrorBar, NoticeBar, EmptyState } from '../../components/provider/ProviderUI'
import { Wallet, Banknote, TrendingUp, Landmark, ArrowDownToLine, Hourglass } from 'lucide-react'

const STATUS_TONE = {
  PENDING: 'amber',
  PAID: 'green',
  FAILED: 'red',
  CANCELLED: 'neutral'
}

export default function MyEarnings() {
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const t = useProviderTheme()

  const load = () => earningsApi.summary().then(({ data }) => setSummary(data)).catch((err) => setError(err.response?.data?.message || 'Failed to load earnings'))

  useEffect(() => {
    load()
  }, [])

  const requestPayout = async () => {
    setBusy(true); setError(null); setNotice(null)
    try {
      await earningsApi.requestPayout()
      setNotice(`Withdrawal requested for ${summary.currency} ${summary.availableBalance}.`)
      load()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to request payout')
    } finally {
      setBusy(false)
    }
  }

  if (!summary)
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
        <p className={t.sub}>Loading earnings...</p>
      </div>
    )

  return (
    <div className="space-y-6">
      <PageHeader
        Icon={Wallet}
        eyebrow="Provider"
        title="Earnings"
        sub="Your earnings, fees, and payout history."
        actions={
          <button
            onClick={requestPayout}
            disabled={busy || summary.availableBalance <= 0}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50 ${t.primary}`}
          >
            <ArrowDownToLine className="h-4 w-4" />
            {busy ? 'Requesting…' : `Withdraw ${summary.currency} ${summary.availableBalance}`}
          </button>
        }
      />

      <ErrorBar message={error} />
      <NoticeBar message={notice} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Available balance" value={`${summary.currency} ${summary.availableBalance}`} Icon={ArrowDownToLine} accent="text-emerald-400" />
        <Stat label="Total gross" value={`${summary.currency} ${summary.totalGross}`} Icon={TrendingUp} accent="text-primary-light" />
        <Stat label="Platform fees" value={`${summary.currency} ${summary.totalFees}`} Icon={Landmark} accent="text-amber-400" />
        <Stat label="Paid out" value={`${summary.currency} ${summary.totalPaidOut}`} Icon={Banknote} accent="text-red-400" />
      </div>

      <div className="space-y-2">
        <h3 className={`flex items-center gap-2 font-semibold ${t.text}`}>
          <Wallet className="h-4 w-4 text-primary-light" /> Payout request history
        </h3>
        {summary.payouts.length === 0 && (
          <EmptyState icon={Hourglass} title="No payouts yet" sub="Completed bookings generate earnings." />
        )}
        {summary.payouts.map((p) => (
          <div key={p.id} className={`flex items-center justify-between rounded-xl px-4 py-3 ${t.card}`}>
            <div>
              <div className={`text-sm font-medium ${t.text}`}>{p.currency} {p.amount}</div>
              <div className={`text-xs ${t.muted}`}>Requested {new Date(p.requestedAt).toLocaleString()}</div>
            </div>
            <Badge status={p.status} />
          </div>
        ))}
      </div>
    </div>
  )
}

function Stat({ label, value, Icon, accent }) {
  const t = useProviderTheme()
  return (
    <div className={`rounded-2xl p-4 ${t.card}`}>
      <div className="flex items-center justify-between">
        <p className={`text-xs font-medium ${t.sub}`}>{label}</p>
        <Icon className={`h-4.5 w-4.5 ${accent}`} />
      </div>
      <div className={`mt-1 text-2xl font-bold tracking-tight ${t.text}`}>{value}</div>
    </div>
  )
}

function Badge({ status }) {
  const t = useProviderTheme()
  const tone = STATUS_TONE[status] || 'neutral'
  const map = {
    amber: t.d ? 'bg-amber-500/15 text-amber-400 ring-amber-400/30' : 'bg-amber-50 text-amber-700 ring-amber-200',
    green: t.d ? 'bg-emerald-500/15 text-emerald-400 ring-emerald-400/30' : 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    red: t.d ? 'bg-red-500/15 text-red-400 ring-red-400/30' : 'bg-red-50 text-red-700 ring-red-200',
    neutral: t.d ? 'bg-slate-500/15 text-slate-300 ring-slate-400/30' : 'bg-slate-100 text-slate-600 ring-slate-200',
  }
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${map[tone]}`}>{status}</span>
}