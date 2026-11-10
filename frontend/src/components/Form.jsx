const base = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500'

export const inputClass = (error) =>
  `${base} ${error ? 'border-red-400' : ''}`

export const labelClass = 'block text-sm font-medium text-slate-700 mb-1'

export function Field({ label, error, children }) {
  return (
    <div>
      {label && <label className={labelClass}>{label}</label>}
      {children}
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  )
}

export function ErrorBanner({ message }) {
  if (!message) return null
  return (
    <div className="rounded-lg bg-red-50 text-red-700 text-sm px-4 py-3 mb-4">
      {message}
    </div>
  )
}

export function SuccessBanner({ message }) {
  if (!message) return null
  return (
    <div className="rounded-lg bg-green-50 text-green-700 text-sm px-4 py-3 mb-4">
      {message}
    </div>
  )
}

export function PrimaryButton({ children, type = 'button', loading, ...props }) {
  return (
    <button
      type={type}
      disabled={loading}
      {...props}
      className="w-full rounded-lg bg-brand-600 text-white text-sm font-medium py-2.5 hover:bg-brand-700 disabled:opacity-60 transition"
    >
      {loading ? 'Please wait...' : children}
    </button>
  )
}

export function StepButtons({ onBack, onNext, nextLabel = 'Next', completing = false }) {
  return (
    <div className="flex gap-3 pt-2">
      <button
        type="button"
        onClick={onBack}
        className="flex-1 rounded-lg bg-slate-100 text-slate-700 text-sm font-medium py-2.5 hover:bg-slate-200 transition"
      >
        Back
      </button>
      <button
        type="submit"
        disabled={completing}
        className="flex-[2] rounded-lg bg-brand-600 text-white text-sm font-medium py-2.5 hover:bg-brand-700 disabled:opacity-60 transition"
      >
        {completing ? 'Completing profile...' : nextLabel}
      </button>
    </div>
  )
}

export function Stepper({ steps, current }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-6">
      {steps.map((s, i) => (
        <div key={s} className="flex items-center gap-2">
          <div
            className={`flex items-center justify-center h-7 w-7 rounded-full text-xs font-semibold ${
              i <= current ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-500'
            }`}
          >
            {i + 1}
          </div>
          <span className={`text-xs font-medium ${i <= current ? 'text-slate-900' : 'text-slate-400'}`}>
            {s}
          </span>
          {i < steps.length - 1 && <div className="w-6 h-px bg-slate-200" />}
        </div>
      ))}
    </div>
  )
}