import { useMemo, useState } from 'react'
import { Search, ArrowUpRight, ArrowDownLeft, Coins, Gift, Download, ChevronDown } from 'lucide-react'
import { rewardsCopy } from '../../content/rewardsCopy'

const TABS = [
  { key: 'sent', label: rewardsCopy.history.tabs.sent, icon: ArrowUpRight },
  { key: 'received', label: rewardsCopy.history.tabs.received, icon: ArrowDownLeft },
  { key: 'earned', label: rewardsCopy.history.tabs.earned, icon: Coins },
  { key: 'redeemed', label: rewardsCopy.history.tabs.redeemed, icon: Gift },
]

const PAGE = 8

/** Best-effort direction for a history row: explicit field wins, else value sign. */
function directionOf(item) {
  if (item.direction) return String(item.direction).toLowerCase()
  if (item.type) return String(item.type).toLowerCase()
  return (Number(item.value ?? item.amount) || 0) < 0 ? 'redeemed' : 'earned'
}

/** Accepts both the API shape and the store ledger shape. */
function normalize(item) {
  return {
    id: item.id,
    label: item.label ?? item.title ?? '—',
    reason: item.reason ?? item.detail ?? '',
    value: Number(item.value ?? item.amount ?? 0),
    direction: directionOf(item),
    createdAt: item.createdAt ?? item.timestamp,
  }
}

const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'

const dayKey = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : '')

/** Filterable, searchable point history with a date range, paging and CSV export. */
export default function PointHistory({ history = [] }) {
  const [tab, setTab] = useState('earned')
  const [query, setQuery] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [limit, setLimit] = useState(PAGE)

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return history
      .map(normalize)
      .filter((h) => h.direction === tab)
      .filter((h) => !q || `${h.label} ${h.reason}`.toLowerCase().includes(q))
      .filter((h) => !from || dayKey(h.createdAt) >= from)
      .filter((h) => !to || dayKey(h.createdAt) <= to)
  }, [history, tab, query, from, to])

  const visible = rows.slice(0, limit)
  const resetPaging = () => setLimit(PAGE)

  const exportCsv = () => {
    const header = 'Date,Type,Title,Detail,Points\n'
    const body = rows
      .map((r) => [fmtDate(r.createdAt), r.direction, r.label, r.reason, r.value].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `road-points-${tab}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const rangeCls = 'rounded-lg border border-line px-2.5 py-2 text-xs text-slate-600 outline-none focus:border-brand-500'

  return (
    <section data-testid="point-history" className="rounded-portal-card border border-line bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-heading">{rewardsCopy.history.title}</h2>
          <p className="mt-1 text-sm text-slate-500">{rewardsCopy.history.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={rows.length === 0}
          data-testid="history-export"
          className="inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" /> {rewardsCopy.history.export}
        </button>
      </div>

      <div className="mt-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Point history filters">
          {TABS.map((t) => {
            const Icon = t.icon
            const active = tab === t.key
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                data-testid={`history-tab-${t.key}`}
                onClick={() => { setTab(t.key); resetPaging() }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${active ? 'bg-brand-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {t.label}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => { setQuery(e.target.value); resetPaging() }}
              placeholder={rewardsCopy.history.searchPlaceholder}
              aria-label={rewardsCopy.history.searchPlaceholder}
              data-testid="history-search"
              className="w-full rounded-full border border-line py-2.5 pl-10 pr-3 text-sm outline-none focus:border-brand-500"
            />
          </div>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            {rewardsCopy.history.from}
            <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); resetPaging() }} data-testid="history-from" className={rangeCls} />
          </label>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            {rewardsCopy.history.to}
            <input type="date" value={to} onChange={(e) => { setTo(e.target.value); resetPaging() }} data-testid="history-to" className={rangeCls} />
          </label>
        </div>
      </div>

      <div className="mt-4">
        {rows.length === 0 ? (
          <p data-testid="history-empty" className="py-10 text-center text-sm text-slate-400">
            {query || from || to ? rewardsCopy.history.noResults : rewardsCopy.history.empty}
          </p>
        ) : (
          <>
            <ul className="divide-y divide-line">
              {visible.map((h) => {
                const positive = h.value >= 0
                return (
                  <li key={h.id} data-testid="history-row" className="flex items-center gap-3 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-800">{h.label}</span>
                      <span className="block truncate text-xs text-slate-400">{h.reason || '—'} · {fmtDate(h.createdAt)}</span>
                    </span>
                    <span className={`shrink-0 text-sm font-bold ${positive ? 'text-emerald-600' : 'text-brand-700'}`}>
                      {positive ? `+${h.value}` : h.value}
                    </span>
                  </li>
                )
              })}
            </ul>
            {rows.length > visible.length && (
              <button
                type="button"
                onClick={() => setLimit((l) => l + PAGE)}
                data-testid="history-more"
                className="mx-auto mt-4 flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" /> {rewardsCopy.history.showMore}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  )
}
