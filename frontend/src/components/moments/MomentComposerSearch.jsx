import { useEffect, useMemo, useRef, useState } from 'react'
import { Camera, Clock, Hash, MapPin, Music2, Search, Type, UserRound, Video, X } from 'lucide-react'
import { fill, momentsCopy } from '../../content/momentsCopy'
import { resolveMediaUrl } from '../../config/images'
import Avatar from '../ui/Avatar'

const RECENT_KEY = 'roadnet:recent-moment-searches'
const MAX_RESULTS = 6

const COMPOSE_ACTIONS = [
  { id: 'photo', label: momentsCopy.composer.photo, Icon: Camera },
  { id: 'video', label: momentsCopy.composer.video, Icon: Video },
  { id: 'text', label: momentsCopy.composer.text, Icon: Type },
  { id: 'audio', label: momentsCopy.composer.music, Icon: Music2 },
]

const FILTERS = [
  { id: 'all', label: momentsCopy.search.filters.all, Icon: Search },
  { id: 'tag', label: momentsCopy.search.filters.tag, Icon: Hash },
  { id: 'people', label: momentsCopy.search.filters.people, Icon: UserRound },
  { id: 'place', label: momentsCopy.search.filters.place, Icon: MapPin },
]

function readRecents() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(RECENT_KEY) || '[]')
    return Array.isArray(raw) ? raw.filter((r) => typeof r === 'string' && r.trim()).slice(0, 6) : []
  } catch {
    return []
  }
}

function writeRecents(list) {
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 6)))
  } catch {
    /* private mode — recents simply don't persist */
  }
}

const placeOf = (moment) =>
  [moment.author?.city, moment.author?.country].filter(Boolean).join(', ')

function haystacks(moment) {
  const content = String(moment.content || '')
  return {
    all: `${content} ${moment.author?.displayName || ''} ${placeOf(moment)}`.toLowerCase(),
    tag: content.toLowerCase(),
    people: String(moment.author?.displayName || '').toLowerCase(),
    place: placeOf(moment).toLowerCase(),
  }
}

/**
 * Section 4 — combined composer + moment search.
 *
 * The left column turns Photo / Video / Text / Music into the shared
 * StoryCreator (via `onCreate(type)`). The right column is a moment search with
 * tag / people / place filters, persisted recents and live (150ms debounced)
 * filtering over the feed already on screen.
 */
export default function MomentComposerSearch({ moments = [], firstName = '', onCreate, onSelect }) {
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [filter, setFilter] = useState('all')
  const [recents, setRecents] = useState(readRecents)
  const inputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Live filtering: only recompute results 150ms after the last keystroke.
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(query.trim()), 150)
    return () => window.clearTimeout(id)
  }, [query])

  const results = useMemo(() => {
    const needle = debounced.toLowerCase()
    if (!needle) return []
    return moments
      .filter((moment) => haystacks(moment)[filter].includes(needle))
      .slice(0, MAX_RESULTS)
  }, [moments, debounced, filter])

  const remember = (term) => {
    const clean = term.trim()
    if (!clean) return
    setRecents((current) => {
      const next = [clean, ...current.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(0, 6)
      writeRecents(next)
      return next
    })
  }

  const pick = (moment) => {
    remember(debounced)
    onSelect?.(moment)
  }

  const runRecent = (term) => {
    setQuery(term)
    inputRef.current?.focus()
  }

  const clearAll = () => {
    setRecents([])
    writeRecents([])
  }

  const showResults = debounced.length > 0

  return (
    <div
      data-testid="moment-composer"
      className="grid gap-4 rounded-3xl p-4 shadow-portal-sm ring-1 ring-portal-line sm:p-5 md:grid-cols-2"
      style={{ backgroundColor: '#FFFFFF' }}
    >
      {/* Left — composer */}
      <div className="min-w-0 md:border-r md:border-portal-line md:pr-5">
        <div className="flex items-center gap-3">
          <Avatar name={firstName || momentsCopy.fallbackFirstName} size={44} />
          <button
            type="button"
            onClick={() => onCreate?.('photo')}
            className="min-h-11 min-w-0 flex-1 rounded-xl bg-slate-100 px-4 py-3 text-left text-sm font-medium text-slate-500 transition hover:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2"
          >
            {fill(momentsCopy.composer.prompt, { firstName: firstName || momentsCopy.fallbackFirstName })}
          </button>
        </div>
        <div className="mt-3" role="group" aria-label={momentsCopy.composer.label}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {COMPOSE_ACTIONS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                data-testid={`moment-composer-${id}`}
                onClick={() => onCreate?.(id)}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-[13px] font-bold text-slate-600 ring-1 ring-slate-200 transition hover:bg-[#FDECEE] hover:text-[#B71C2C] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right — moment search */}
      <div className="min-w-0">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={showResults}
            aria-controls="moment-search-results"
            aria-label={momentsCopy.search.aria}
            data-testid="moment-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={momentsCopy.search.placeholder}
            className="min-h-11 w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-10 text-[13px] text-slate-800 placeholder-slate-400 focus:border-[#E11D2E] focus:outline-none focus:ring-2 focus:ring-[#E11D2E]/20"
          />
          {query && (
            <button
              type="button"
              data-testid="moment-search-clear"
              onClick={() => { setQuery(''); inputRef.current?.focus() }}
              aria-label={momentsCopy.search.clear}
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label={momentsCopy.search.filtersLabel}>
          {FILTERS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              data-testid="moment-filter-chip"
              data-filter={id}
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] ${
                filter === id
                  ? 'bg-[#E11D2E] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        <div id="moment-search-results" className="mt-3">
          {showResults ? (
            results.length > 0 ? (
              <ul className="space-y-1" aria-label={momentsCopy.search.results}>
                {results.map((moment) => (
                  <li key={moment.id}>
                    <button
                      type="button"
                      data-testid="moment-search-result"
                      onClick={() => pick(moment)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E]"
                    >
                      <Avatar
                        name={moment.author?.displayName}
                        src={resolveMediaUrl(moment.author?.profileImage)}
                        size={32}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-semibold text-slate-900">
                          {moment.author?.displayName}
                        </span>
                        <span className="block truncate text-[12px] text-slate-500">
                          {moment.content || placeOf(moment) || 'Moment'}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p data-testid="moment-search-empty" className="px-1 py-2 text-[13px] text-slate-500">
                {momentsCopy.search.noResults}
              </p>
            )
          ) : recents.length > 0 ? (
            <div>
              <div className="flex items-center justify-between px-1">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  {momentsCopy.search.recents}
                </p>
                <button
                  type="button"
                  onClick={clearAll}
                  className="rounded-md px-1.5 py-0.5 text-[12px] font-semibold text-slate-400 transition hover:text-[#B71C2C]"
                >
                  {momentsCopy.search.clearAll}
                </button>
              </div>
              <ul className="mt-1 space-y-0.5">
                {recents.map((term) => (
                  <li key={term}>
                    <button
                      type="button"
                      data-testid="moment-search-recent"
                      onClick={() => runRecent(term)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-[13px] text-slate-600 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E]"
                    >
                      <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span className="truncate">{term}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="px-1 py-2 text-[13px] text-slate-500">{momentsCopy.search.empty}</p>
          )}
        </div>
      </div>
    </div>
  )
}
