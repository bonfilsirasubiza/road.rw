import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

export default function KpiCard({
  label,
  value,
  delta,
  deltaLabel,
  icon: Icon,
  iconTone = 'primary',
  footer,
  className = ''
}) {
  const deltaNum = delta == null ? null : Number(String(delta).replace(/[^0-9.-]/g, ''))
  const positive = deltaNum != null && deltaNum >= 0

  return (
    <div className={`card-interactive p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-portal-structure-400 truncate">{label}</p>
          <p className="mt-2 text-3xl font-bold text-portal-structure tabular-nums truncate">{value ?? '—'}</p>
        </div>
        {Icon && (
          <div
            className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${
              iconTone === 'success'
                ? 'bg-portal-success/10 text-portal-success'
                : iconTone === 'warning'
                ? 'bg-portal-warning/10 text-portal-warning'
                : iconTone === 'danger'
                ? 'bg-portal-error/10 text-portal-error'
                : iconTone === 'brand'
                ? 'bg-accent/10 text-accent'
                : 'bg-gradient-to-br from-portal-accent to-portal-accent-600'
            } ${iconTone === 'primary' ? 'text-white' : ''}`}
          >
            <Icon size={20} />
          </div>
        )}
      </div>

      {delta != null && (
        <div className="mt-3 flex items-center gap-1.5 text-xs">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
              positive ? 'text-portal-success-700 bg-portal-success/10' : 'text-portal-error-700 bg-portal-error/10'
            }`}
          >
            {deltaNum === 0 ? <Minus size={12} /> : positive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {delta}
          </span>
          {deltaLabel && <span className="text-portal-structure-500">{deltaLabel}</span>}
        </div>
      )}

      {footer && <div className="mt-4 pt-4 border-t border-portal-line">{footer}</div>}
    </div>
  )
}