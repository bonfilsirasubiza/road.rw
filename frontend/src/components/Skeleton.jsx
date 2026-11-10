// Production skeleton system built on the 60/30/10 portal tokens.
// Primitives: SkeletonBlock, SkeletonText, SkeletonAvatar
// Patterns:   SkeletonCard, SkeletonList, SkeletonGrid
// Drop-in:    NotFound-compatible default export (table) — keep admin usage stable.

const base =
  'bg-gradient-to-r from-slate-200/70 via-slate-100/50 to-slate-200/70 ' +
  'dark:from-slate-700/50 dark:via-slate-800/40 dark:to-slate-700/50 ' +
  'animate-skeleton bg-[length:200%_100%] rounded-full'

export function SkeletonBlock({ className = '' }) {
  return <div className={`${base} ${className || 'h-4'}`} aria-hidden="true" />
}

export function SkeletonText({ lines = 2, className = '' }) {
  return (
    <div className={`flex flex-col gap-2 ${className}`} aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonBlock key={i} className={`h-3.5 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </div>
  )
}

export function SkeletonAvatar({ size = 'h-12 w-12', className = '' }) {
  return (
    <div
      className={`${base} ${size} rounded-full shrink-0 ${className}`}
      aria-hidden="true"
    />
  )
}

export function SkeletonCard({ lines = 3, avatar = false, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-portal-line bg-portal-surface p-5 shadow-portal-sm dark:bg-portal-surface-dark ${className}`}
      aria-hidden="true"
    >
      <div className="flex items-start gap-3">
        {avatar && <SkeletonAvatar size="h-11 w-11" />}
        <div className="w-full flex-1 space-y-3">
          <SkeletonBlock className="h-4 w-1/3" />
          <SkeletonText lines={lines} />
        </div>
      </div>
    </div>
  )
}

export function SkeletonList({ rows = 4, className = '' }) {
  return (
    <div className={`space-y-3 ${className}`} aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-2xl border border-portal-line bg-portal-surface p-4 shadow-portal-sm dark:bg-portal-surface-dark"
        >
          <SkeletonAvatar size="h-10 w-10" />
          <div className="w-full flex-1 space-y-2">
            <SkeletonBlock className="h-3.5 w-1/4" />
            <SkeletonBlock className="h-3 w-2/5" />
          </div>
          <SkeletonBlock className="h-5 w-16" />
        </div>
      ))}
    </div>
  )
}

export function SkeletonGrid({ items = 6, className = '' }) {
  return (
    <div className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${className}`} aria-hidden="true">
      {Array.from({ length: items }).map((_, i) => (
        <SkeletonCard key={i} avatar={i % 2 === 0} />
      ))}
    </div>
  )
}

// Default drop-in (table loader) — preserves existing <Skeleton rows cols /> usage.
export default function Skeleton({ rows = 5, cols = 4 }) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-ink-600">
              {Array.from({ length: cols }).map((_, i) => (
                <th key={i} className="px-4 py-3">
                  <SkeletonBlock className="h-3 w-20" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {Array.from({ length: rows }).map((_, r) => (
              <tr key={r}>
                {Array.from({ length: cols }).map((_, c) => (
                  <td key={c} className="px-4 py-4">
                    <SkeletonBlock className="h-3.5" />
                    <span className="sr-only">Loading</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}