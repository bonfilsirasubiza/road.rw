import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

const actionCls =
  'inline-flex items-center gap-1 rounded text-[12px] font-bold text-info-500 transition hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-info-500 focus-visible:ring-offset-2'

export default function SectionHeader({ icon: Icon, title, subtitle, actionLabel, actionTo, actionHref, onAction, className = '' }) {
  let action = null
  if (actionLabel) {
    if (actionTo) action = <Link to={actionTo} className={actionCls}>{actionLabel}<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
    else if (actionHref) action = <a href={actionHref} className={actionCls}>{actionLabel}<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></a>
    else if (onAction) action = <button type="button" onClick={onAction} className={actionCls}>{actionLabel}<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></button>
  }
  return (
    <div className={`mb-3 flex items-start justify-between gap-3 ${className}`}>
      <div className="flex min-w-0 items-center gap-2">
        {Icon && <Icon className="h-[18px] w-[18px] shrink-0 text-portal-accent" aria-hidden="true" />}
        <div className="min-w-0">
          <h2 className="truncate text-[17px] font-bold leading-tight text-slate-900 dark:text-slate-100">{title}</h2>
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}
