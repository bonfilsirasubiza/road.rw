import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Compass, Hourglass, MessageCircle, Sparkles, X } from 'lucide-react'
import { discoverCopy, fill } from '../../content/discoverCopy'

const ROUTE_PROFILE = '/profile'
const ROUTE_PREFERENCES = '/preferences'
const ROUTE_CONNECTION = '/connection'

// Journey → presentation metadata. Labels and steps come from discoverCopy so
// the card stays translation-ready; the targets are a page concern.
const JOURNEY_META = {
  new: {
    Icon: Sparkles,
    checklist: [
      { to: ROUTE_PROFILE },
      { to: ROUTE_PREFERENCES },
      { hello: true },
    ],
    primary: { label: 'Complete my profile', to: ROUTE_PROFILE, kind: 'route' },
  },
  ready: {
    Icon: MessageCircle,
    primary: { label: 'Say hello', kind: 'hello' },
    secondary: { label: 'Update preferences', to: ROUTE_PREFERENCES, kind: 'route' },
  },
  active: {
    Icon: MessageCircle,
    primary: { label: discoverCopy.nextStep.active.cta, to: ROUTE_CONNECTION, kind: 'route' },
  },
  returning: {
    Icon: Compass,
    primary: { label: discoverCopy.nextStep.returning.cta, kind: 'hello' },
  },
  noMatches: {
    Icon: Hourglass,
    actions: [
      { to: ROUTE_PROFILE },
      { to: ROUTE_PREFERENCES },
      { to: ROUTE_PREFERENCES },
    ],
    primary: { label: 'Complete my profile', to: ROUTE_PROFILE, kind: 'route' },
  },
}

/**
 * C0 — personal next-step card driven by the member journey. It shows the
 * single most valuable action right now and can be dismissed for the session.
 */
export default function NextStepCard({
  journey = 'new',
  firstName = '',
  replierName = '',
  count = 0,
  onSayHello,
  onDismiss,
}) {
  const meta = JOURNEY_META[journey] || JOURNEY_META.new
  const copy = discoverCopy.nextStep[journey] || discoverCopy.nextStep.new
  const Icon = meta.Icon

  const title = useMemo(() => {
    if (journey === 'active' && !replierName) return copy.titleNoName
    return fill(copy.title, { firstName, name: replierName, count, date: 'your last visit' })
  }, [copy, journey, firstName, replierName, count])

  const checklist = meta.checklist || []
  const actions = meta.actions || []

  const renderPrimary = (primary) => {
    const classes = 'btn-portal-primary inline-flex items-center gap-2 text-sm'
    return primary.kind === 'hello' ? (
      <button type="button" onClick={onSayHello} className={classes}>
        {primary.label}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
    ) : (
      <Link to={primary.to} className={classes}>
        {primary.label}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    )
  }

  return (
    <section
      className="relative overflow-hidden rounded-3xl bg-portal-surface shadow-portal-sm ring-1 ring-portal-line dark:bg-portal-surface-dark"
      aria-label={discoverCopy.nextStep.label}
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-portal-accent/5 blur-2xl" />
        <div className="absolute -bottom-20 -left-10 h-36 w-36 rounded-full bg-portal-accent/5 blur-2xl" />
      </div>

      <div className="relative px-5 py-5 sm:px-7 sm:py-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-gradient text-white shadow-portal-glow">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-portal-structure-400">
                {discoverCopy.nextStep.label}
              </p>
              <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-portal-structure dark:text-slate-100 sm:text-xl">
                {title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label={discoverCopy.nextStep.dismiss}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-portal-structure-400 transition hover:bg-portal-accent/10 hover:text-portal-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4">
          {checklist.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-3">
              {checklist.map((step, index) => {
                const content = (
                  <>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-portal-accent/10 text-portal-accent">
                      <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                    </span>
                    <span className="text-sm font-semibold text-portal-structure dark:text-slate-200">
                      {copy.checklist[index]}
                    </span>
                  </>
                )
                const joined = 'flex items-center gap-2.5 rounded-2xl px-3 py-2.5'
                return step.hello ? (
                  <button
                    key={`hello-${index}`}
                    type="button"
                    onClick={onSayHello}
                    className={`${joined} text-left transition hover:bg-portal-accent/5`}
                  >
                    {content}
                  </button>
                ) : (
                  <Link
                    key={`${step.to}-${index}`}
                    to={step.to}
                    className={`${joined} transition hover:bg-portal-accent/5`}
                  >
                    {content}
                  </Link>
                )
              })}
            </div>
          )}

          {actions.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {meta.actions.map((target, index) => (
                <Link
                  key={`${target.to}-${index}`}
                  to={target.to}
                  className="inline-flex items-center gap-1.5 rounded-full border border-portal-line bg-portal-base px-3.5 py-2 text-xs font-bold text-portal-structure-600 transition hover:border-portal-accent/40 hover:text-portal-accent dark:bg-portal-surface-muted-dark"
                >
                  {copy.actions[index]}
                </Link>
              ))}
            </div>
          )}

          {copy.hint && (
            <p className="mt-3 text-xs leading-relaxed text-portal-structure-400 dark:text-portal-structure-300">
              {copy.hint}
            </p>
          )}

          {(meta.primary || meta.secondary) && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {renderPrimary(meta.primary)}
              {meta.secondary && renderPrimary(meta.secondary)}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}