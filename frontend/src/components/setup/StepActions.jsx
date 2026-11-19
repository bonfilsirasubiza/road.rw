import { ArrowLeft, ArrowRight } from 'lucide-react'

export function StepActions({ onBack, onNext: _onNext, nextLabel = 'Next', completing = false, busy = false, busyLabel = 'Checking…' }) {
  const loading = completing || busy
  const loadingLabel = busy ? busyLabel : 'Completing…'
  return (
    <div className="lg-row">
      <button type="button" onClick={onBack} className="lg-back rd-btn">
        <ArrowLeft size={16} aria-hidden="true" /> Back
      </button>
      <button type="submit" disabled={loading} className="lg-submit rd-btn rd-btn--primary">
        {loading ? (
          <>
            <span className="rd-spin h-4 w-4 rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
            {loadingLabel}
          </>
        ) : (
          <>
            {nextLabel}
            <ArrowRight className="lg-arrow" size={17} aria-hidden="true" />
          </>
        )}
      </button>
    </div>
  )
}
