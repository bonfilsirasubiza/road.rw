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
    <div data-testid="search-results" className="px-cine-page">
      <section className="px-cine-section px-cine-card px-cine-card--pad" data-px-reveal>
        <div className="px-cine-head">
          <div>
            <span className="px-cine-badge inline-flex items-center gap-1.5">
              <Search className="h-3.5 w-3.5" aria-hidden="true" /> Explore ROAD
            </span>
            <h1 className="px-cine-title mt-3">Search results</h1>
            <p className="px-cine-copy">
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
        </div>

        <div className="px-cine-form max-w-3xl">
          <SearchBox
            global
            size="sm"
            placeholder="Search people, activities, events…"
            onSubmit={(value) => setParams({ q: value })}
            onCreateMoment={() => navigate('/moments')}
            onAddFriend={() => navigate('/matches')}
          />
        </div>

        <div data-testid="search-results-tabs" className="px-cine-tabs">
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
              >
                {t.label}
                {counts[t.key] ? <span className="ml-1.5 opacity-70">{counts[t.key]}</span> : null}
              </button>
            )
          })}
        </div>

        {status === 'loading' && (
          <div className="px-cine-list" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="px-cine-list-item">
                <span className="h-9 w-9 shrink-0 animate-skeleton rounded-full bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 bg-[length:200%_100%]" />
                <span className="h-3 w-1/2 animate-skeleton rounded-full bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 bg-[length:200%_100%]" />
              </div>
            ))}
          </div>
        )}

        {status !== 'loading' && visible.length === 0 && (
          <div className="px-cine-empty">
            <Search className="h-6 w-6 text-slate-400" aria-hidden="true" />
            <h3>{q ? 'No results in this filter' : 'Start typing to search'}</h3>
            <p>Try a different word or switch filters.</p>
          </div>
        )}

        {status !== 'loading' && visible.length > 0 && (
          <ul className="px-cine-list">
            {visible.map((item) => {
              const Icon = ICONS[SEARCH_GROUPS.find((g) => g.key === item.type)?.icon] || Sparkles
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    data-testid="search-result-item"
                    onClick={() => item.to && navigate(item.to)}
                    className="px-cine-list-item w-full text-left"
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
                    <span className="px-cine-badge shrink-0">
                      {SEARCH_FILTERS.find((f) => f.key === item.type)?.label ||
                        SEARCH_GROUPS.find((g) => g.key === item.type)?.label}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
