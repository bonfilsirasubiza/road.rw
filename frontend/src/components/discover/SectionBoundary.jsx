import { Component } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { discoverCopy } from '../../content/discoverCopy'

/**
 * The fallback a failed Discover section shows in place of its content: one
 * sentence and a Retry, so a single broken block never blanks the page.
 */
export function ErrorState({ message, onRetry, className = '' }) {
  return (
    <div
      role="alert"
      className={`rounded-3xl bg-portal-surface px-6 py-10 text-center shadow-portal-sm ring-1 ring-portal-line dark:bg-portal-surface-dark ${className}`}
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-portal-accent/10 text-portal-accent">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="mx-auto mt-3 max-w-sm text-sm font-semibold text-portal-structure-600 dark:text-slate-300">
        {message || discoverCopy.errors.generic}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="btn-portal-primary mt-4 inline-flex items-center gap-2 text-sm"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {discoverCopy.errors.retry}
        </button>
      )}
    </div>
  )
}

/**
 * Small error boundary for a single Discover section. Catches a render error
 * anywhere in its subtree and swaps in the ErrorState instead of letting the
 * exception unmount the whole page. Retry clears the error and remounts the
 * children (via the changing `key`), so a transient failure gets a fresh try.
 */
export default class SectionBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null, attempt: 0 }
    this.retry = this.retry.bind(this)
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    if (typeof console !== 'undefined') {
      console.error('Discover section failed to render', error, info)
    }
  }

  retry() {
    this.setState((prev) => ({ error: null, attempt: prev.attempt + 1 }))
  }

  render() {
    const { children, className = '' } = this.props
    if (this.state.error) {
      return <ErrorState onRetry={this.retry} className={className} />
    }
    return (
      <div key={this.state.attempt} className={className}>
        {children}
      </div>
    )
  }
}
