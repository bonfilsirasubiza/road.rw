import { AlertTriangle, RotateCw } from 'lucide-react'

export default function ErrorState({ title = 'Something went wrong', message, onRetry, className = '' }) {
  return (
    <div role="alert" className={`flex flex-col items-center rounded-portal-card bg-slate-50 px-4 py-8 text-center dark:bg-portal-surface-muted-dark ${className}`}>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-danger ring-1 ring-slate-200 dark:bg-portal-surface-dark dark:ring-portal-line-dark">
        <AlertTriangle className="h-6 w-6" strokeWidth={1.6} aria-hidden="true" />
      </span>
      <p className="mt-3 text-sm font-bold text-slate-900 dark:text-slate-100">{title}</p>
      {message && <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">{message}</p>}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex items-center gap-1.5 rounded-portal-btn bg-portal-accent px-3 py-2 text-xs font-bold text-white transition hover:bg-portal-accent-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2"
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" /> Retry
        </button>
      )}
    </div>
  )
}
