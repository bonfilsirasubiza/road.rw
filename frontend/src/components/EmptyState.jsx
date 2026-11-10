import { Inbox, CircleDashed } from 'lucide-react'

const TONES = {
  default: {
    chip: 'bg-portal-structure/10 text-portal-structure-600 ring-portal-structure/20 dark:bg-slate-700/40 dark:text-slate-300',
    bubble: 'bg-portal-accent/10 text-portal-accent ring-portal-accent/25',
    title: 'text-portal-structure dark:text-slate-100',
    body: 'text-portal-structure-500 dark:text-slate-400',
  },
  success: {
    chip: 'bg-portal-success/10 text-portal-success-600 ring-portal-success/25',
    bubble: 'bg-portal-success/10 text-portal-success-600 ring-portal-success/25',
    title: 'text-portal-structure dark:text-slate-100',
    body: 'text-portal-structure-500 dark:text-slate-400',
  },
  info: {
    chip: 'bg-portal-accent/10 text-portal-accent ring-portal-accent/25',
    bubble: 'bg-portal-accent/10 text-portal-accent-600 ring-portal-accent/25',
    title: 'text-portal-structure dark:text-slate-100',
    body: 'text-portal-structure-500 dark:text-slate-400',
  },
  warning: {
    chip: 'bg-portal-warning/10 text-portal-warning-600 ring-portal-warning/25',
    bubble: 'bg-portal-warning/10 text-portal-warning-600 ring-portal-warning/25',
    title: 'text-portal-structure dark:text-slate-100',
    body: 'text-portal-structure-500 dark:text-slate-400',
  },
  danger: {
    chip: 'bg-portal-error/10 text-portal-error-600 ring-portal-error/25',
    bubble: 'bg-portal-error/10 text-portal-error-600 ring-portal-error/25',
    title: 'text-portal-structure dark:text-slate-100',
    body: 'text-portal-structure-500 dark:text-slate-400',
  },
}

/**
 * Friendly, production-grade empty-state placeholder.
 * Prevents layout shift (fixed geometry) and guides the user to the next
 * step with an optional action. Use instead of raw "nothing here" headings.
 *
 * @param {string}    [tone]     default | success | info | warning | danger
 * @param {Component} [icon]     lucide icon override (defaults to themed)
 * @param {boolean}   [compact]  smaller container for inline sections
 */
export default function EmptyState({
  title = 'Nothing here yet',
  description,
  action,
  tone = 'default',
  icon: Icon,
  compact = false,
  className = '',
}) {
  const t = TONES[tone] || TONES.default

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-portal-line bg-portal-base/60 px-6 text-center dark:bg-portal-base-dark/40 ${
        compact ? 'py-10' : 'py-16'
      } ${className}`}
    >
      {/* Themed icon plate */}
      <div
        className={`relative flex h-16 w-16 items-center justify-center rounded-2xl ring-1 transition-transform duration-300 ease-portal ${t.chip}`}
      >
        {Icon ? <Icon size={26} strokeWidth={1.8} /> : <Inbox size={26} strokeWidth={1.8} />}
        {/* Live-ready accent bubble for async/syncing sections */}
        {tone === 'default' && (
          <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-portal-accent ring-2 ring-portal-base dark:ring-portal-base-dark">
            <CircleDashed size={11} className="text-white rd-spin" />
          </span>
        )}
      </div>

      <h3 className={`mt-5 text-base font-semibold ${t.title}`}>{title}</h3>
      {description && <p className={`mt-1.5 max-w-sm text-sm leading-relaxed ${t.body}`}>{description}</p>}

      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}