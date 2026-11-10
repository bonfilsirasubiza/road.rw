import { discoverCopy, fill } from '../../content/discoverCopy'

const focusRing =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-info-500 focus-visible:ring-offset-2'

const INTENTS = [
  { key: 'FRIENDSHIP', label: 'Friendship' },
  { key: 'SERIOUS_RELATIONSHIP', label: 'Serious relationship' },
  { key: 'COMMUNITY', label: 'Community' },
  { key: 'TRAVEL_COMPANION', label: 'Travel companion' },
  { key: 'MENTORSHIP', label: 'Mentorship' },
]

const MARK_LABEL = { WEALTH: 'Wealth', GENEROUS: 'Generous', GENTLEMAN: 'Gentleman' }

function IntentChips({ intent, onIntent }) {
  const copy = discoverCopy.intent
  return (
    <div className="flex flex-wrap gap-2">
      {INTENTS.map(({ key, label }) => {
        const active = intent === key
        return (
          <button
            key={key}
            type="button"
            aria-pressed={active}
            onClick={() => onIntent(active ? null : key)}
            className={`rounded-full px-3.5 py-2 text-sm font-semibold transition ${focusRing} ${
              active
                ? 'bg-portal-accent text-white shadow-portal-sm'
                : 'border border-portal-line bg-portal-surface text-portal-structure hover:border-portal-accent/40 hover:bg-portal-accent/5 dark:border-portal-line-dark dark:bg-portal-surface-dark dark:text-slate-200'
            }`}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}

function StatsStrip({ stats }) {
  const copy = discoverCopy.stats
  if (!stats) return null
  const tiles = [
    { key: 'conversations', value: stats.connections },
    { key: 'countries', value: stats.countries },
  ].filter((t) => Number(t.value) > 0)
  if (!tiles.length) return null
  const fmt = new Intl.NumberFormat()
  const cols = tiles.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
  return (
    <div className={`grid ${cols} gap-px overflow-hidden rounded-2xl bg-portal-line dark:bg-portal-line-dark`}>
      {tiles.map((t) => (
        <div key={t.key} className="bg-portal-surface px-4 py-3 dark:bg-portal-surface-dark">
          <p className="text-[26px] font-extrabold leading-none text-portal-structure dark:text-slate-100">
            {fmt.format(Number(t.value) || 0)}
          </p>
          <p className="mt-1 text-xs font-medium text-portal-structure-400 dark:text-portal-structure-300">
            {copy[t.key]}
          </p>
        </div>
      ))}
    </div>
  )
}

function MarkChips({ markCounts, mark, onMark }) {
  const copy = discoverCopy.marks
  const keys = Object.keys(markCounts).filter((k) => markCounts[k] > 0)
  if (!keys.length) return null
  const total = Object.values(markCounts).reduce((a, b) => a + b, 0)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-pressed={mark == null}
        onClick={() => onMark(null)}
        className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${focusRing} ${
          mark == null
            ? 'bg-portal-accent text-white'
            : 'border border-portal-line bg-portal-surface text-portal-structure dark:border-portal-line-dark dark:bg-portal-surface-dark dark:text-slate-200'
        }`}
      >
        {copy.everyone} · {total}
      </button>
      {keys.map((k) => (
        <button
          key={k}
          type="button"
          aria-pressed={mark === k}
          onClick={() => onMark(mark === k ? null : k)}
          className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${focusRing} ${
            mark === k
              ? 'bg-portal-accent text-white'
              : 'border border-portal-line bg-portal-surface text-portal-structure hover:border-portal-accent/40 hover:bg-portal-accent/5 dark:border-portal-line-dark dark:bg-portal-surface-dark dark:text-slate-200'
          }`}
        >
          {fill(copy.count, { label: MARK_LABEL[k] || k, count: markCounts[k] })}
        </button>
      ))}
    </div>
  )
}

/**
 * Block 9 header: the intent question, the honest stats strip and the mark
 * filter chips. Every part hides itself when it has no real data.
 */
export default function IntentHeader({
  firstName = '',
  isEvening = false,
  intent,
  onIntent,
  stats,
  markCounts,
  mark,
  onMark,
  shownCount = 0,
}) {
  const copy = discoverCopy.intent
  const greeting = firstName ? `${fill(discoverCopy.greeting[isEvening ? 'evening' : 'afternoon'], { firstName })}` : copy.greeting
  return (
    <section className="rounded-2xl border border-portal-line bg-portal-surface p-5 shadow-portal-sm dark:border-portal-line-dark dark:bg-portal-surface-dark">
      <p className="text-xs font-bold text-portal-accent">{greeting}</p>
      <h2 className="mt-1 text-lg font-extrabold tracking-tight text-portal-structure dark:text-slate-100">
        {isEvening ? copy.questionTonight : copy.questionToday}
      </h2>
      <div className="mt-3">
        <IntentChips intent={intent} onIntent={onIntent} />
      </div>
      <div className="mt-4">
        <StatsStrip stats={stats} />
      </div>
      <div className="mt-4">
        <MarkChips markCounts={markCounts} mark={mark} onMark={onMark} />
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {fill(copy.shown, { count: shownCount })}
      </p>
    </section>
  )
}
