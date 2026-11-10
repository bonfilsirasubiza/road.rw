export default function ProgressBar({ value = 0, tone = 'accent', size = 'md', label, className = '' }) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(value) || 0)))
  const toneCls = tone === 'purple' ? 'bg-info-500' : tone === 'success' ? 'bg-success-500' : 'bg-portal-accent'
  const heightCls = size === 'sm' ? 'h-1.5' : 'h-2'
  return (
    <div className={className}>
      <div
        className={`${heightCls} w-full overflow-hidden rounded-full bg-slate-100 dark:bg-portal-surface-muted-dark`}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div className={`h-full rounded-full ${toneCls} transition-all duration-700`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
