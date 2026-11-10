const VARIANTS = {
  neutral: 'bg-slate-100 text-slate-600 dark:bg-portal-surface-muted-dark dark:text-slate-300',
  accent: 'bg-portal-accent/10 text-portal-accent',
  purple: 'bg-info-100 text-info-500',
  success: 'bg-success-100 text-success-500',
  warning: 'bg-warning-100 text-warning-500',
  outline: 'border border-slate-200 text-slate-600 dark:border-portal-line-dark dark:text-slate-300',
}

export default function Pill({ variant = 'neutral', className = '', children, ...rest }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${VARIANTS[variant] || VARIANTS.neutral} ${className}`}
      {...rest}
    >
      {children}
    </span>
  )
}
