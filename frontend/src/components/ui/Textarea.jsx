import { forwardRef, useId } from 'react'

const Textarea = forwardRef(function Textarea(
  { label, error, hint, id, rows = 4, className = '', containerClassName = '', ...rest },
  ref,
) {
  const autoId = useId()
  const areaId = id || autoId

  return (
    <div className={containerClassName}>
      {label && (
        <label htmlFor={areaId} className="mb-1.5 block text-sm font-semibold text-heading">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={areaId}
        rows={rows}
        aria-invalid={error ? 'true' : undefined}
        className={[
          'w-full rounded-xl border bg-white px-4 py-3 text-sm text-heading placeholder:text-slate-400',
          'transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500',
          error ? 'border-red-400 focus:ring-red-400' : 'border-line',
          className,
        ].join(' ')}
        {...rest}
      />
      <p className={`mt-1 min-h-[1rem] text-xs ${error ? 'text-red-600' : 'text-slate-500'}`}>
        {error || hint || ''}
      </p>
    </div>
  )
})

export default Textarea
