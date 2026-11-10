import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Search,
  User,
  Sparkles,
  Calendar,
  Users,
  MapPin,
  Camera,
  ShoppingBag,
  FileText,
} from 'lucide-react'
import SearchBox from '../components/ui/SearchBox'
import { SEARCH_GROUPS, SEARCH_FILTERS } from '../mocks/search'
import { search as searchService } from '../services/searchService'

const ICONS = {
  user: User,
  sparkles: Sparkles,
  calendar: Calendar,
  users: Users,
  'map-pin': MapPin,
  camera: Camera,
  'shopping-bag': ShoppingBag,
  file: FileText,
}

const TABS = [{ key: 'all', label: 'All' }, ...SEARCH_GROUPS.map((g) => ({ key: g.key, label: g.label }))]

/**
 * Full results page for global search. Reads `?q=` from the URL, honours the
 * same filter chips as the dropdown, and links straight to the destination.
 */
export default function SearchResults() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''

  const [tab, setTab] = useState('all')
  const [status, setStatus] = useState('idle')
  const [items, setItems] = useState([])

  useEffect(() => {
    const query = q.trim()
    if (!query) {
      setItems([])
      setStatus('idle')
      return undefined
    }
    const controller = new AbortController()
    setStatus('loading')
    searchService(query, { signal: controller.signal })
      .then((data) => {
        setItems(data)
        setStatus('ready')
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return
        setItems([])
        setStatus('error')
      })
    return () => controller.abort()
  }, [q])

  const visible = useMemo(
    () => (tab === 'all' ? items : items.filter((i) => i.type === tab)),
    [items, tab],
  )

  const counts = useMemo(() => {
    const map = { all: items.length }
    for (const g of SEARCH_GROUPS) map[g.key] = items.filter((i) => i.type === g.key).length
    return map
  }, [items])

  return (
    <div data-testid="search-results" className="mx-auto w-full max-w-4xl" style={{ backgroundColor: '#FFFFFF' }}>
      <div className="mb-5">
        <h1 className="font-serif text-2xl font-bold text-heading sm:text-3xl">Search results</h1>
        <p className="mt-1 text-sm text-slate-500">
          {q ? (
            <>
              {counts.all} result{counts.all === 1 ? '' : 's'} for{' '}
              <span className="font-semibold text-heading">“{q}”</span>
            </>
          ) : (
            'Search people, activities, events and more.'
          )}
        </p>
      </div>

      <div className="mb-5 max-w-xl">
        <SearchBox
          global
          size="sm"
          placeholder="Search people, activities, events…"
          onSubmit={(value) => setParams({ q: value })}
          onCreateMoment={() => navigate('/moments')}
          onAddFriend={() => navigate('/matches')}
        />
      </div>

      <div data-testid="search-results-tabs" className="mb-4 flex flex-wrap gap-1.5">
        {TABS.map((t) => {
          const on = tab === t.key
          return (
            <button
              key={t.key}
              type="button"
              data-testid="search-results-tab"
              data-tab={t.key}
              aria-pressed={on}
              onClick={() => setTab(t.key)}
              className={[
                'rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors',
                on ? 'bg-[#E11D2E] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
              ].join(' ')}
            >
              {t.label}
              {counts[t.key] ? <span className="ml-1.5 opacity-70">{counts[t.key]}</span> : null}
            </button>
          )
        })}
      </div>

      {status === 'loading' && (
        <div className="space-y-2" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
              <span className="h-9 w-9 shrink-0 animate-skeleton rounded-full bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 bg-[length:200%_100%]" />
              <span className="h-3 w-1/2 animate-skeleton rounded-full bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 bg-[length:200%_100%]" />
            </div>
          ))}
        </div>
      )}

      {status !== 'loading' && visible.length === 0 && (
        <div className="rounded-2xl border border-slate-100 bg-slate-50/60 px-6 py-12 text-center">
          <Search className="mx-auto h-6 w-6 text-slate-400" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-heading">
            {q ? 'No results in this filter' : 'Start typing to search'}
          </p>
          <p className="mt-1 text-[13px] text-slate-500">
            Try a different word or switch filters.
          </p>
        </div>
      )}

      {status !== 'loading' && visible.length > 0 && (
        <ul className="space-y-1.5">
          {visible.map((item) => {
            const Icon = ICONS[SEARCH_GROUPS.find((g) => g.key === item.type)?.icon] || Sparkles
            return (
              <li key={item.id}>
                <button
                  type="button"
                  data-testid="search-result-item"
                  onClick={() => item.to && navigate(item.to)}
                  className="flex w-full items-center gap-3 rounded-xl border border-slate-100 bg-white p-3 text-left transition hover:border-slate-200 hover:bg-slate-50"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-heading">{item.title}</span>
                    {item.subtitle && (
                      <span className="block truncate text-[12px] text-slate-500">{item.subtitle}</span>
                    )}
                  </span>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {SEARCH_FILTERS.find((f) => f.key === item.type)?.label ||
                      SEARCH_GROUPS.find((g) => g.key === item.type)?.label}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
