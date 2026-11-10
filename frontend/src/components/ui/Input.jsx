import { forwardRef, useId } from 'react'

// 48px-tall text input with label above and a reserved error slot below, so
// validation never shifts the layout. Used across auth, onboarding and profile.
export function fieldClasses({ error, disabled } = {}) {
  return [
    'h-12 w-full rounded-xl border bg-white px-4 text-sm text-heading placeholder:text-slate-400',
    'transition-colors duration-200',
    'focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500',
    error ? 'border-red-400 focus:ring-red-400' : 'border-line',
    disabled ? 'cursor-not-allowed bg-slate-50 opacity-70' : '',
  ].join(' ')
}

const Input = forwardRef(function Input(
  { label, error, hint, id, className = '', containerClassName = '', leftIcon, rightSlot, ...rest },
  ref,
) {
  const autoId = useId()
  const inputId = id || autoId
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined

  return (
    <div className={containerClassName}>
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold text-heading">
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={[fieldClasses({ error }), leftIcon ? 'pl-10' : '', rightSlot ? 'pr-11' : '', className].join(' ')}
          {...rest}
        />
        {rightSlot && <span className="absolute right-3 top-1/2 -translate-y-1/2">{rightSlot}</span>}
      </div>
      {/* Reserved slot: fixed min-height keeps the row from jumping on error. */}
      <p
        id={error ? `${inputId}-error` : `${inputId}-hint`}
        className={`mt-1 min-h-[1rem] text-xs ${error ? 'text-red-600' : 'text-slate-500'}`}
      >
        {error || hint || ''}
      </p>
    </div>
  )
})

export default Input
