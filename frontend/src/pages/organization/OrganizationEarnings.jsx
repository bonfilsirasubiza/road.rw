import { useEffect, useState } from 'react'
import { organizationApi } from '../../api/organization'
import { useProviderTheme, PageHeader, ErrorBar, EmptyState } from '../../components/provider/ProviderUI'
import { Wallet, TrendingUp, Landmark, BadgeCheck, UserRound } from 'lucide-react'

export default function OrganizationEarnings() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const t = useProviderTheme()

  const load = () =>
    organizationApi
      .orgEarnings()
      .then(({ data }) => setData(data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load earnings'))
      .finally(() => setLoading(false))

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (loading)
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
        <p className={t.sub}>Loading earnings...</p>
      </div>
    )

  if (error) return <ErrorBar message={error} />

  const totals = [
    { label: 'Total gross', value: data?.totalGross, Icon: TrendingUp, accent: 'text-primary-light' },
    { label: 'Platform fees', value: data?.totalFees, Icon: Landmark, accent: 'text-amber-400' },
    { label: 'Net (roster)', value: data?.totalNet, Icon: Wallet, accent: 'text-emerald-400' }
  ]

  return (
    <div className="space-y-6">
      <PageHeader Icon={Wallet} eyebrow="Agency" title="Earnings" sub={`Revenue across every managed profile (${data?.currency || 'USD'}).`} />

      <div className="grid grid-cols-3 gap-3">
        {totals.map((tx) => (
          <div key={tx.label} className={`rounded-2xl p-4 ${t.card}`}>
            <div className="flex items-center justify-between">
              <p className={`text-xs font-medium ${t.sub}`}>{tx.label}</p>
              <tx.Icon className={`h-4.5 w-4.5 ${tx.accent}`} />
            </div>
            <div className={`mt-1 text-2xl font-bold tracking-tight ${t.text}`}>{Number(tx.value ?? 0).toFixed(2)}</div>
          </div>
        ))}
      </div>

      <div className={`overflow-hidden rounded-2xl ${t.card}`}>
        <div className={`grid grid-cols-12 gap-2 border-b px-4 py-2 text-xs font-semibold uppercase tracking-wide ${t.border} ${t.muted}`}>
          <div className="col-span-4">Profile</div>
          <div className="col-span-2">Completed</div>
          <div className="col-span-2">Gross</div>
          <div className="col-span-2">Fees</div>
          <div className="col-span-2">Net</div>
        </div>
        {(data?.perProfile || []).length === 0 ? (
          <div className="p-4">
            <EmptyState icon={BadgeCheck} title="No earnings yet" sub="Completed bookings will populate earnings here." />
          </div>
        ) : (
          data.perProfile.map((p) => (
            <div key={p.profileId} className={`grid grid-cols-12 gap-2 px-4 py-3 text-sm ${t.border} border-b ${t.d ? 'bg-white/[0.03]' : 'bg-white'}`}>
              <div className="col-span-4 flex items-center gap-2 font-medium">
                <UserRound className={`h-4 w-4 text-primary-light`} /> {p.profileName}
              </div>
              <div className={`col-span-2 ${t.sub}`}>{p.completedBookings}</div>
              <div className={`col-span-2 ${t.sub}`}>{Number(p.gross ?? 0).toFixed(2)}</div>
              <div className={`col-span-2 ${t.sub}`}>{Number(p.fees ?? 0).toFixed(2)}</div>
              <div className="col-span-2 font-semibold text-emerald-500">{Number(p.net ?? 0).toFixed(2)}</div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}