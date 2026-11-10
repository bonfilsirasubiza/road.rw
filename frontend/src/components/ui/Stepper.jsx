import { Check } from 'lucide-react'

// Compact horizontal progress stepper for the onboarding wizard. Shows the
// three high-level stages (Account · Profile · Preferences) with a count.
export default function Stepper({ stages = [], current = 0, percent, className = '' }) {
  return (
    <div className={['flex items-center gap-3', className].join(' ')}>
      <ol className="flex flex-1 items-center gap-2">
        {stages.map((stage, i) => {
          const done = i < current
          const active = i === current
          return (
            <li key={stage} className="flex flex-1 items-center gap-2">
              <span
                className={[
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors',
                  done || active ? 'bg-brand-500 text-white' : 'bg-slate-100 text-slate-400',
                ].join(' ')}
                aria-current={active ? 'step' : undefined}
              >
                {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : i + 1}
              </span>
              <span className={`hidden text-xs font-semibold sm:block ${active ? 'text-heading' : 'text-slate-400'}`}>
                {stage}
              </span>
              {i < stages.length - 1 && <span className="h-px flex-1 bg-line" aria-hidden="true" />}
            </li>
          )
        })}
      </ol>
      {typeof percent === 'number' && (
        <span className="text-xs font-bold tabular-nums text-heading">{Math.round(percent)}%</span>
      )}
    </div>
  )
}
