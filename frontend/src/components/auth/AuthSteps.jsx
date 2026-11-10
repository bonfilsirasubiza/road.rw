import { AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, LoaderCircle } from 'lucide-react';

export function StepProgress({ steps, current, label = 'Progress', compact = false }) {
  return (
    <ol className={`lg-wizard-steps ${compact ? 'compact' : ''}`} aria-label={label}>
      {steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={s.key || s.label}>
            <span className={`lg-step-dot ${done ? 'done' : active ? 'active' : ''}`}>
              {done ? <Check size={14} aria-hidden="true" /> : i + 1}
            </span>
            <span className={`lg-step-label ${active ? 'active' : ''}`}>{s.label}</span>
            {i < steps.length - 1 && <span className={`lg-step-line ${done ? 'done' : ''}`} />}
          </li>
        );
      })}
    </ol>
  );
}

export function StatusBanner({ status = 'idle', message, className = 'lg-status' }) {
  if (!message) return null;
  const error = status === 'error';
  const success = status === 'success';
  return (
    <div
      role={error ? 'alert' : 'status'}
      aria-live={error ? 'assertive' : 'polite'}
      className={`${className} ${error ? 'error' : success ? 'success' : ''}`.trim()}
    >
      {error && <AlertCircle size={16} aria-hidden="true" />}
      {success && <CheckCircle2 size={16} aria-hidden="true" />}
      <span>{message}</span>
    </div>
  );
}

export function WizardFooter({
  step,
  last,
  busy,
  status,
  onBack,
  onNext,
  submitLabel = 'Continue',
  loadingLabel = 'Working…',
  successLabel = 'Done',
  backLabel = 'Back',
}) {
  const loading = busy || status === 'loading';
  const success = status === 'success';

  return (
    <div className="lg-row">
      {step > 0 && (
        <button type="button" onClick={onBack} disabled={loading} className="lg-back">
          <ArrowLeft size={16} aria-hidden="true" /> {backLabel}
        </button>
      )}

      <button
        type={last ? 'submit' : 'button'}
        onClick={last ? undefined : onNext}
        disabled={loading || success}
        className="lg-submit"
        aria-busy={status === 'loading' ? 'true' : undefined}
      >
        {success && <><CheckCircle2 size={18} aria-hidden="true" /><span>{successLabel}</span></>}
        {!success && loading && <><LoaderCircle size={18} className="lg-spin" aria-hidden="true" /><span>{loadingLabel}</span></>}
        {!success && !loading && <><span>{submitLabel}</span><ArrowRight className="lg-arrow" size={18} aria-hidden="true" /></>}
      </button>
    </div>
  );
}
