export default function EmptyState({ icon: Icon, title, description, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center rounded-portal-card bg-slate-50 px-4 py-8 text-center dark:bg-portal-surface-muted-dark ${className}`}>
      {Icon && (
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-portal-accent ring-1 ring-slate-200 dark:bg-portal-surface-dark dark:ring-portal-line-dark">
          <Icon className="h-6 w-6" strokeWidth={1.6} aria-hidden="true" />
        </span>
      )}
      {title && <p className="mt-3 text-sm font-bold text-slate-900 dark:text-slate-100">{title}</p>}
      {description && <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
