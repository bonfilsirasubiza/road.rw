import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  Search, X, Clock, TrendingUp, Mic, ArrowRight,
  User, Sparkles, Calendar, Users, MapPin, Camera, ShoppingBag, FileText,
  PlusCircle, UserPlus,
} from 'lucide-react'
import { search as searchCopy } from '../../content/copy'
import { SEARCH_FILTERS } from '../../mocks/search'
import { search as searchService, trending as trendingService, groupResults } from '../../services/searchService'

const RECENT_KEY = 'roadnet:recent-searches'
// Keep the panel short enough that it never needs its own scrollbar; anything
// beyond this lives behind the "See all results" row.
const MAX_ROWS = 6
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

function readRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').slice(0, 6)
  } catch {
    return []
  }
}
function writeRecent(list) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 6)))
  } catch {
    /* storage unavailable — recents simply don't persist */
  }
}

/** Bold the matched substring inside a label. */
function Highlight({ text = '', query = '' }) {
  const q = query.trim()
  if (!q) return text
  const at = text.toLowerCase().indexOf(q.toLowerCase())
  if (at === -1) return text
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-brand-100 text-brand-800">{text.slice(at, at + q.length)}</mark>
      {text.slice(at + q.length)}
    </>
  )
}

export default function SearchBox({
  placeholder = searchCopy.placeholder,
  onSubmit,
  onQueryChange,
  resetSignal,
  trending = trendingService(),
  className = '',
  size = 'md',
  autoFocus = false,
  global = false,
  onCreateMoment,
  onAddFriend,
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [loading, setLoading] = useState(false)
  const [recent, setRecent] = useState([])
  const [filters, setFilters] = useState([]) // active type keys

  const rootRef = useRef(null)
  const inputRef = useRef(null)
  const listId = useId()
  const timer = useRef(0)
  const [results, setResults] = useState([])

  // Mirror the live-filter callback in a ref so a new parent closure each render
  // never re-triggers effects or the debounce.
  const onQueryChangeRef = useRef(onQueryChange)
  useEffect(() => {
    onQueryChangeRef.current = onQueryChange
  })
  const emit = useCallback((value) => {
    onQueryChangeRef.current?.(value)
  }, [])

  useEffect(() => {
    setRecent(readRecent())
  }, [])

  // Parent-driven reset (e.g. "reset search" from an empty-results panel). Skips
  // the first render so mounting does not wipe a pre-filled query.
  const resetSeen = useRef(resetSignal)
  useEffect(() => {
    if (resetSeen.current === resetSignal) return
    resetSeen.current = resetSignal
    setQuery('')
    setResults([])
    setActive(-1)
    emit('')
  }, [resetSignal, emit])

  // Debounced autocomplete (150ms), abortable so a fast typist never renders a
  // stale panel. Results are cached inside the service.
  useEffect(() => {
    window.clearTimeout(timer.current)
    const q = query.trim()
    if (!q) {
      setResults([])
      setLoading(false)
      return undefined
    }
    setLoading(true)
    const controller = new AbortController()
    timer.current = window.setTimeout(() => {
      searchService(q, { signal: controller.signal })
        .then((items) => {
          setResults(items)
          setLoading(false)
          setActive(-1)
        })
        .catch((err) => {
          if (err?.name === 'AbortError') return
          setResults([])
          setLoading(false)
        })
    }, 150)
    return () => {
      window.clearTimeout(timer.current)
      controller.abort()
    }
  }, [query])

  // Click-outside to close.
  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const grouped = useMemo(() => groupResults(results), [results])
  // Cap the rendered rows (and the keyboard traversal that indexes into them)
  // so the dropdown stays a compact, scroll-free panel.
  const { flat, visibleGroups, totalMatches } = useMemo(() => {
    const source = filters.length ? grouped.filter((g) => filters.includes(g.key)) : grouped
    const total = source.reduce((n, g) => n + g.items.length, 0)
    const items = []
    const groups = []
    let count = 0
    for (const g of source) {
      const kept = []
      for (const item of g.items) {
        if (count >= MAX_ROWS) break
        kept.push(item)
        items.push(item)
        count += 1
      }
      if (kept.length) groups.push({ ...g, items: kept })
      if (count >= MAX_ROWS) break
    }
    return { flat: items, visibleGroups: groups, totalMatches: total }
  }, [grouped, filters])

  const commit = useCallback(
    (q) => {
      const value = String(q ?? query).trim()
      if (!value) return
      const next = [value, ...readRecent().filter((r) => r.toLowerCase() !== value.toLowerCase())]
      writeRecent(next)
      setRecent(next.slice(0, 6))
      setOpen(false)
      emit(value)
      onSubmit?.(value)
    },
    [query, onSubmit, emit],
  )

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      setOpen(false)
      inputRef.current?.blur()
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((i) => Math.min(i + 1, flat.length - 1))
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, -1))
      return
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      if (active >= 0 && flat[active]) {
        setQuery(flat[active].title)
        commit(flat[active].title)
      } else {
        commit(query)
      }
    }
  }

  const startVoice = () => {
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
    if (!SR) return
    const rec = new SR()
    rec.lang = navigator.language || 'en-US'
    rec.onresult = (ev) => {
      const said = ev.results?.[0]?.[0]?.transcript || ''
      if (said) {
        setQuery(said)
        setOpen(true)
      }
    }
    rec.start()
  }

  const voiceSupported =
    typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)

  const pad = size === 'sm' ? 'h-10 text-sm' : 'h-12 text-base'

  // Flattened index → group/item for rendering the active highlight.
  const activeItem = active >= 0 ? flat[active] : null
  let flatCursor = -1

  return (
    <div ref={rootRef} className={['relative w-full', className].join(' ')}>
      <div
        className={[
          'flex items-center gap-2 rounded-xl border bg-white px-4 shadow-sm transition-colors',
          pad,
          open ? 'border-brand-400 ring-2 ring-brand-500' : 'border-line',
        ].join(' ')}
      >
        <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <input
          ref={inputRef}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeItem ? `${listId}-${activeItem.id}` : undefined}
          autoFocus={autoFocus}
          value={query}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            const value = e.target.value
            setQuery(value)
            setOpen(true)
            emit(value)
          }}
          onKeyDown={onKeyDown}
          className="h-full w-full bg-transparent text-heading placeholder:text-slate-400 focus:outline-none"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setResults([])
              emit('')
              inputRef.current?.focus()
            }}
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-heading"
            data-testid="search-clear"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          voiceSupported && (
            <button
              type="button"
              onClick={startVoice}
              className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-heading"
              aria-label="Search by voice"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
            </button>
          )
        )}
      </div>

      {open && (
        <div
          id={listId}
          role="listbox"
          data-testid="search-dropdown"
          className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 rounded-2xl border border-line bg-white p-1.5 shadow-xl rd-anim-fade-up"
        >
          {/* Empty query: recents + trending */}
          {!query.trim() && (
            <div className="p-1">
              {recent.length > 0 && (
                <div className="mb-3">
                  <div className="flex items-center justify-between px-2.5 py-1">
                    <span data-testid="search-heading-recent" className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      <Clock className="h-3 w-3" /> {searchCopy.recent}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        writeRecent([])
                        setRecent([])
                      }}
                      className="text-[11px] font-semibold text-slate-400 hover:text-brand-600"
                    >
                      {searchCopy.clearAll}
                    </button>
                  </div>
                  <ul>
                    {recent.map((r) => (
                      <li key={r} className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setQuery(r)
                            setOpen(true)
                            emit(r)
                          }}
                          data-testid="search-recent-row"
                          className="flex min-h-[36px] flex-1 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-heading hover:bg-slate-50"
                        >
                          <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                          <span className="flex-1 truncate">{r}</span>
                        </button>
                        <button
                          type="button"
                          data-testid="search-recent-remove"
                          aria-label={`Remove ${r} from recent searches`}
                          onClick={() => {
                            const next = readRecent().filter((x) => x !== r)
                            writeRecent(next)
                            setRecent(next)
                          }}
                          className="rounded-md p-1 text-slate-300 transition-colors hover:bg-slate-100 hover:text-slate-500"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div>
                <span data-testid="search-heading-trending" className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  <TrendingUp className="h-3 w-3" /> {searchCopy.trending}
                </span>
                <div className="mt-1 flex flex-wrap gap-1.5 px-2.5 pb-1">
                  {trending.map((t) => (
                    <button
                      key={t}
                      type="button"
                      data-testid="search-trending-chip"
                      onClick={() => {
                        setQuery(t)
                        setOpen(true)
                        emit(t)
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[12px] font-medium text-slate-700 transition-colors hover:bg-brand-50 hover:text-brand-700"
                    >
                      <TrendingUp className="h-3 w-3 text-slate-400" aria-hidden="true" />
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              {global && (onCreateMoment || onAddFriend) && (
                <div
                  className="mt-1 flex flex-wrap gap-1.5 border-t border-line px-2.5 pb-1 pt-2"
                  data-testid="search-quick-actions"
                >
                  {onCreateMoment && (
                    <button
                      type="button"
                      data-testid="search-quick-moment"
                      onClick={() => {
                        setOpen(false)
                        onCreateMoment()
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[12px] font-semibold text-brand-700 transition-colors hover:bg-brand-100"
                    >
                      <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" /> Create moment
                    </button>
                  )}
                  {onAddFriend && (
                    <button
                      type="button"
                      data-testid="search-quick-friend"
                      onClick={() => {
                        setOpen(false)
                        onAddFriend()
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[12px] font-semibold text-slate-700 transition-colors hover:bg-slate-200"
                    >
                      <UserPlus className="h-3.5 w-3.5" aria-hidden="true" /> Add friend
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Query: search row + filter chips + grouped results */}
          {query.trim() && (
            <>
              <button
                type="button"
                data-testid="search-for-row"
                onClick={() => commit(query)}
                className="flex min-h-[36px] w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px] font-semibold text-heading hover:bg-slate-50"
              >
                <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                <span className="truncate">{searchCopy.searchFor(query.trim())}</span>
              </button>

              {global ? (
                <div
                  className="flex flex-wrap gap-1.5 border-b border-line px-2.5 pb-2 pt-1"
                  data-testid="search-filters"
                >
                  {SEARCH_FILTERS.map((c) => {
                    const on = c.key === 'all' ? filters.length === 0 : filters.includes(c.key)
                    return (
                      <button
                        key={c.key}
                        type="button"
                        data-testid="search-filter-chip"
                        onClick={() =>
                          setFilters((f) =>
                            c.key === 'all'
                              ? []
                              : f.includes(c.key)
                                ? f.filter((k) => k !== c.key)
                                : [...f, c.key],
                          )
                        }
                        className={[
                          'rounded-full px-2.5 py-1 text-[12px] font-semibold transition-colors',
                          on ? 'bg-[#0A0A0A] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                        ].join(' ')}
                      >
                        {c.label}
                      </button>
                    )
                  })}
                </div>
              ) : (
                grouped.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 border-b border-line px-2.5 pb-2">
                    {grouped.map((g) => {
                      const on = filters.includes(g.key)
                      return (
                        <button
                          key={g.key}
                          type="button"
                          onClick={() =>
                            setFilters((f) => (on ? f.filter((k) => k !== g.key) : [...f, g.key]))
                          }
                          className={[
                            'rounded-full px-2.5 py-1 text-[12px] font-semibold transition-colors',
                            on ? 'bg-[#0A0A0A] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                          ].join(' ')}
                        >
                          {g.label}
                        </button>
                      )
                    })}
                  </div>
                )
              )}

              {loading && <p className="px-3 py-6 text-center text-[13px] text-slate-400">{searchCopy.searching}</p>}

              {!loading && flat.length === 0 && (
                <div className="px-3 py-6 text-center">
                  <p className="text-[13px] font-semibold text-heading">{searchCopy.emptyTitle}</p>
                </div>
              )}

              {!loading &&
                visibleGroups.map((g) => {
                  const Icon = ICONS[g.icon] ?? Sparkles
                  return (
                    <div key={g.key} className="mb-1">
                      <span data-testid="search-group-heading" className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                        <Icon className="h-3 w-3" /> {g.label}
                      </span>
                      <ul>
                        {g.items.map((item) => {
                          flatCursor += 1
                          const isActive = active === flatCursor
                          return (
                            <li key={item.id} role="option" aria-selected={isActive} id={`${listId}-${item.id}`}>
                              <button
                                type="button"
                                onMouseEnter={() => setActive(flatCursor)}
                                onClick={() => {
                                  setQuery(item.title)
                                  commit(item.title)
                                }}
                                className={[
                                  'flex min-h-[36px] w-full items-center gap-2.5 rounded-lg px-2.5 py-1 text-left transition-colors',
                                  isActive ? 'bg-slate-100' : 'hover:bg-slate-50',
                                ].join(' ')}
                              >
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                                </span>
                                <span className="flex min-w-0 flex-1 items-center gap-2">
                                  <span data-testid="search-row-title" className="truncate text-[13px] font-semibold text-heading">
                                    <Highlight text={item.title} query={query} />
                                  </span>
                                  {item.subtitle && (
                                    <span data-testid="search-row-subtitle" className="ml-auto shrink-0 truncate text-[12px] text-slate-400">{item.subtitle}</span>
                                  )}
                                </span>
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  )
                })}

              {!loading && totalMatches > MAX_ROWS && (
                <button
                  type="button"
                  onClick={() => commit(query)}
                  className="mt-1 flex min-h-[36px] w-full items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-[13px] font-semibold text-heading hover:bg-slate-100"
                >
                  <span>{searchCopy.seeAll}</span>
                  <ArrowRight className="h-4 w-4 text-brand-500" aria-hidden="true" />
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
