import { SlidersHorizontal } from 'lucide-react'
import { matchesCopy } from '../../content/matchesCopy'

const DISTANCES = [
  { value: 'any', label: matchesCopy.filters.allDistances },
  { value: '5', label: matchesCopy.filters.under5 },
  { value: '25', label: matchesCopy.filters.under25 },
  { value: '100', label: matchesCopy.filters.under100 },
]

const SORTS = [
  { value: 'best', label: matchesCopy.filters.best },
  { value: 'newest', label: matchesCopy.filters.newest },
  { value: 'name', label: matchesCopy.filters.name },
]

const SELECT_CLASS =
  'min-h-10 rounded-xl border border-slate-200 bg-[#FFFFFF] px-3 text-[13px] font-medium text-slate-700 focus:border-[#E11D2E] focus:outline-none focus:ring-2 focus:ring-[#E11D2E]/20'

/**
 * Section 5 — compact matches filters bar (distance / age / interests + sort).
 * Sits in one row on desktop and wraps into a short stack on small screens, so
 * it never introduces page scroll.
 */
export default function MatchesFilters({ value, onChange, sort, onSortChange, interests = [], onReset }) {
  const copy = matchesCopy.filters
  const update = (patch) => onChange?.({ ...value, ...patch })

  return (
    <section
      data-testid="matches-filters"
      aria-label={copy.label}
      className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#FFFFFF] p-3 shadow-portal-sm ring-1 ring-black/5"
    >
      <span className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide text-slate-400">
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> {copy.label}
      </span>

      <label className="sr-only" htmlFor="match-distance">{copy.distance}</label>
      <select
        id="match-distance"
        data-testid="matches-distance"
        aria-label={copy.distance}
        value={value.distance}
        onChange={(event) => update({ distance: event.target.value })}
        className={SELECT_CLASS}
      >
        {DISTANCES.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>

      <label className="sr-only" htmlFor="match-age-min">{copy.min}</label>
      <input
        id="match-age-min"
        data-testid="matches-age-min"
        type="number"
        min="18"
        max="99"
        aria-label={copy.min}
        placeholder={copy.min}
        value={value.minAge ?? ''}
        onChange={(event) => update({ minAge: event.target.value === '' ? null : Number(event.target.value) })}
        className="w-20 rounded-xl border border-slate-200 bg-[#FFFFFF] px-3 py-2 text-[13px] text-slate-700 focus:border-[#E11D2E] focus:outline-none focus:ring-2 focus:ring-[#E11D2E]/20"
      />
      <span className="text-slate-300" aria-hidden="true">–</span>
      <label className="sr-only" htmlFor="match-age-max">{copy.max}</label>
      <input
        id="match-age-max"
        data-testid="matches-age-max"
        type="number"
        min="18"
        max="99"
        aria-label={copy.max}
        placeholder={copy.max}
        value={value.maxAge ?? ''}
        onChange={(event) => update({ maxAge: event.target.value === '' ? null : Number(event.target.value) })}
        className="w-20 rounded-xl border border-slate-200 bg-[#FFFFFF] px-3 py-2 text-[13px] text-slate-700 focus:border-[#E11D2E] focus:outline-none focus:ring-2 focus:ring-[#E11D2E]/20"
      />

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          data-testid="matches-interest"
          data-interest=""
          aria-pressed={!value.interest}
          onClick={() => update({ interest: '' })}
          className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition ${
            !value.interest ? 'bg-[#E11D2E] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          {copy.anyInterest}
        </button>
        {interests.map((tag) => (
          <button
            key={tag}
            type="button"
            data-testid="matches-interest"
            data-interest={tag}
            aria-pressed={value.interest === tag}
            onClick={() => update({ interest: value.interest === tag ? '' : tag })}
            className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition ${
              value.interest === tag ? 'bg-[#E11D2E] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {tag}
          </button>
        ))}
      </div>

      <label className="sr-only" htmlFor="match-sort">{copy.sortLabel}</label>
      <select
        id="match-sort"
        data-testid="matches-sort"
        aria-label={copy.sortLabel}
        value={sort}
        onChange={(event) => onSortChange?.(event.target.value)}
        className={`ml-auto ${SELECT_CLASS}`}
      >
        {SORTS.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>

      <button
        type="button"
        data-testid="matches-reset"
        onClick={onReset}
        className="rounded-xl px-3 py-2 text-[13px] font-bold text-[#B71C2C] transition hover:bg-[#FDECEE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E]"
      >
        {copy.reset}
      </button>
    </section>
  )
}
