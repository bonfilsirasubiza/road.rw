import { forwardRef, useId } from 'react'
import { ChevronDown } from 'lucide-react'
import { fieldClasses } from './Input'

// Native select styled to match Input. Options are passed as children or via
// the `options` array of { value, label, disabled }.
const Select = forwardRef(function Select(
  { label, error, hint, id, options, children, className = '', containerClassName = '', ...rest },
  ref,
) {
  const autoId = useId()
  const selectId = id || autoId

  return (
    <div className={containerClassName}>
      {label && (
        <label htmlFor={selectId} className="mb-1.5 block text-sm font-semibold text-heading">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          aria-invalid={error ? 'true' : undefined}
          className={[fieldClasses({ error }), 'cursor-pointer appearance-none pr-10', className].join(' ')}
          {...rest}
        >
          {options
            ? options.map((o) => (
                <option key={o.value} value={o.value} disabled={o.disabled}>
                  {o.label}
                </option>
              ))
            : children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      </div>
      <p className={`mt-1 min-h-[1rem] text-xs ${error ? 'text-red-600' : 'text-slate-500'}`}>
        {error || hint || ''}
      </p>
    </div>
  )
})

export default Select
