import { useMemo, useState } from 'react'
import { Gift, Loader2, CheckCircle2, Search, RefreshCw } from 'lucide-react'
import SmartImage from '../ui/SmartImage'
import { getImage } from '../../config/images'
import { rewardsActions, useRewards, isPending } from '../../store/rewardsStore'
import { useToast } from '../../context/ToastContext'
import { fill, rewardsCopy } from '../../content/rewardsCopy'

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

/**
 * "Spend your points" catalogue. Reads the shared rewards store so a redemption
 * updates the points shown in the header and on My Profile at the same time.
 * Filters by category chip and free-text search; redeeming confirms inline
 * (no dialog), because a redemption is reversible and low-stakes.
 */
export default function RewardCatalogue() {
  const rewards = useRewards()
  const toast = useToast()
  const catalogue = rewards.catalogue || []
  const points = Number(rewards.points) || 0

  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [target, setTarget] = useState(null)
  const [error, setError] = useState('')

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(catalogue.map((r) => r.category).filter(Boolean)))],
    [catalogue],
  )

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return catalogue
      .filter((r) => category === 'All' || r.category === category)
      .filter((r) => !q || `${r.title} ${r.description || ''} ${r.category || ''}`.toLowerCase().includes(q))
  }, [catalogue, category, query])

  const costOf = (r) => Number(r.cost ?? r.points ?? 0)
  const canAfford = (r) => points >= costOf(r)
  const shortfall = (r) => Math.max(0, costOf(r) - points)
  const busy = target ? isPending(`redeem:${target.id}`) : false

  const confirm = async () => {
    if (!target) return
    const key = `redeem:${target.id}`
    setError('')
    try {
      await rewardsActions.redeem({ rewardId: target.id }, key)
      toast.success(rewardsCopy.spend.success)
      setTarget(null)
    } catch (e) {
      setError(e?.message || 'We could not redeem that reward.')
    }
  }

  return (
    <section data-testid="reward-catalogue" className="px-cine-card px-cine-card--pad" data-px-reveal>
      <div className="px-cine-head">
        <div>
          <h2 className="flex items-center gap-2 px-cine-title">
            <Gift className="h-5 w-5 text-rose-600" aria-hidden="true" /> {rewardsCopy.spend.title}
          </h2>
          <p className="px-cine-copy">{rewardsCopy.spend.subtitle}</p>
        </div>
        <span className="px-cine-badge">
          {points.toLocaleString('en-US')} pts
        </span>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="px-cine-tabs" role="group" aria-label="Reward categories">
          {categories.map((c) => {
            const active = category === c
            return (
              <button
                key={c}
                type="button"
                data-testid={`catalogue-filter-${slug(c)}`}
                aria-pressed={active}
                onClick={() => setCategory(c)}
              >
                {c === 'All' ? rewardsCopy.spend.all : c}
              </button>
            )
          })}
        </div>
        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={rewardsCopy.spend.searchPlaceholder}
            aria-label={rewardsCopy.spend.searchPlaceholder}
            data-testid="catalogue-search"
            className="w-full rounded-full border border-line py-2.5 pl-10 pr-3 text-sm outline-none focus:border-brand-500"
          />
        </div>
      </div>

      {target && (
        <div data-testid="reward-confirm-panel" role="region" aria-label={rewardsCopy.spend.confirmTitle} className="px-cine-list-item mt-4 flex-wrap">
          <Gift className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-heading">{rewardsCopy.spend.confirmTitle}</p>
            <p className="text-xs text-slate-600">
              {target.title} · {fill(rewardsCopy.spend.confirmBody, { n: costOf(target).toLocaleString('en-US') })}
            </p>
            {error && <p data-testid="reward-error" className="mt-1 text-xs font-semibold text-brand-700">{error}</p>}
          </div>
          <button type="button" onClick={() => { setTarget(null); setError('') }} disabled={busy} className="min-h-9 rounded-full border border-line bg-white px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50">
            {rewardsCopy.spend.cancel}
          </button>
          <button type="button" onClick={confirm} disabled={busy} data-testid="reward-confirm" className="inline-flex min-h-9 items-center gap-2 rounded-full bg-brand-500 px-4 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="h-4 w-4" aria-hidden="true" />} {rewardsCopy.spend.confirm}
          </button>
        </div>
      )}

      {catalogue.length === 0 ? (
        <div className="px-cine-empty mt-5"><p>{rewardsCopy.spend.empty}</p></div>
      ) : visible.length === 0 ? (
        <div className="px-cine-empty mt-5"><p>{rewardsCopy.spend.empty}</p></div>
      ) : (
        <div className="px-cine-grid px-cine-grid--wide mt-5">
          {visible.map((reward) => {
            const img = getImage(`${reward.title} ${reward.category || ''}`, { w: 480, h: 320 })
            const afford = canAfford(reward)
            return (
              <article key={reward.id} data-testid="reward-card" className="px-cine-card flex flex-col">
                <div className="px-cine-media">
                  <SmartImage src={img.src} fallbackSrc={img.fallbackSrc} alt={reward.title} w={480} h={320} className="h-full w-full" />
                </div>
                <div className="flex flex-1 flex-col p-3.5">
                  <h3 className="text-sm font-bold text-heading">{reward.title}</h3>
                  <p className="mt-0.5 line-clamp-2 flex-1 text-xs text-slate-500">{reward.description}</p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-brand-700">{costOf(reward).toLocaleString('en-US')} pts</span>
                    {afford ? (
                      <button
                        type="button"
                        data-testid="reward-redeem"
                        onClick={() => { setTarget(reward); setError('') }}
                        className="inline-flex min-h-9 items-center rounded-full bg-brand-500 px-4 text-xs font-bold text-white hover:bg-brand-700"
                      >
                        {rewardsCopy.spend.redeem}
                      </button>
                    ) : (
                      <span data-testid="reward-insufficient" className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-500">
                        {fill(rewardsCopy.spend.insufficient, { n: shortfall(reward).toLocaleString('en-US') })}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {visible.length === 0 && query && (
        <button type="button" onClick={() => { setQuery(''); setCategory('All') }} className="mx-auto mt-4 flex items-center gap-2 rounded-full border border-line px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Reset filters
        </button>
      )}
    </section>
  )
}
