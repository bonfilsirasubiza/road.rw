import { ArrowRight, ArrowUpDown } from 'lucide-react'
import { discoverCopy, fill } from '../../content/discoverCopy'

// Sort keys in display order; labels come from discoverCopy so the control is
// translation-ready and the page only ever passes the key.
const SORT_ORDER = ['best', 'newest', 'name']

/**
 * C3 — header for the main results region. States, in real numbers, how many
 * people are shown, and lets the member re-order the visible matches. Copy is
 * never invented here: an empty selection still reads honestly ("Showing 0 of N").
 */
export default function ResultsHeader({
  shown = 0,
  total = 0,
  sort = 'best',
  onSortChange,
  onViewAll,
}) {
  const copy = discoverCopy.sections.results
  const summary =
    shown === total
      ? fill(total === 1 ? copy.countOne : copy.count, { count: total })
      : fill(copy.countFiltered, { shown, total })

  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-extrabold tracking-tight text-portal-structure dark:text-slate-100">
          {copy.title}
        </h2>
        <p
          className="mt-0.5 text-sm text-portal-structure-400 dark:text-portal-structure-300"
          aria-live="polite"
        >
          {summary}
        </p>
      </div>

      <div className="flex items-center gap-2">
        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center gap-1.5 rounded-full border border-portal-line bg-portal-base px-3 py-1.5 text-xs font-bold text-portal-structure-600 transition hover:border-portal-accent/40 hover:text-portal-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2 dark:bg-portal-surface-muted-dark"
          >
            {discoverCopy.buttons.viewAll}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}

        <span className="inline-flex items-center gap-2 rounded-full border border-portal-line bg-portal-base px-3 py-1.5 dark:bg-portal-surface-muted-dark">
          <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-portal-structure-400" aria-hidden="true" />
          <span className="hidden text-[11px] font-bold uppercase tracking-wider text-portal-structure-400 sm:inline">
            {copy.sortLabel}
          </span>
          <select
            aria-label={copy.sortLabel}
            value={sort}
            onChange={(e) => onSortChange?.(e.target.value)}
            className="cursor-pointer appearance-none bg-transparent pr-4 text-xs font-bold text-portal-structure focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent dark:text-slate-200"
          >
            {SORT_ORDER.map((key) => (
              <option key={key} value={key}>
                {copy.sort[key]}
              </option>
            ))}
          </select>
        </span>
      </div>
    </div>
  )
}
