import { Check } from 'lucide-react'

/**
 * Shared booking wizard shell (Sections 1–3).
 *
 * One horizontal progress indicator plus the current step's content and the
 * Back / Continue controls. Pages own the step machine (which step, what
 * "Continue" does, whether it is allowed) so the same shell drives the
 * experience booking, the event booking and the marketplace checkout without
 * duplicating the step chrome three times.
 */
export default function BookingStepper({
  steps = [],
  current = 0,
  onBack,
  onNext,
  nextDisabled = false,
  nextLabel = 'Continue',
  busy = false,
  showControls = false,
  children,
  className = '',
  testId = 'booking-stepper',
}) {
  const last = current >= steps.length - 1
  return (
    <div data-testid={testId} data-step={current} className={['flex flex-col', className].join(' ')}>
      <ol className="flex items-start gap-1.5" aria-label="Booking progress">
        {steps.map((s, i) => {
          const done = i < current
          const active = i === current
          return (
            <li key={s.key || s.label} className="flex flex-1 flex-col items-center gap-1.5" data-step-index={i}>
              <div className="flex w-full items-center gap-1.5">
                <span
                  className={[
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors',
                    done || active ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-400',
                  ].join(' ')}
                  aria-current={active ? 'step' : undefined}
                >
                  {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : i + 1}
                </span>
                {i < steps.length - 1 && <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />}
              </div>
              <span className={`text-center text-[11px] font-semibold ${active ? 'text-slate-900' : 'text-slate-400'}`}>
                {s.label || s}
              </span>
            </li>
          )
        })}
      </ol>

      <div className="mt-5 min-w-0">{children}</div>

      {(!last || showControls) && (
        <div className="mt-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            disabled={current === 0 || busy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Back
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={nextDisabled || busy}
            data-testid="booking-stepper-next"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Please wait…' : nextLabel}
          </button>
        </div>
      )}
    </div>
  )
}
