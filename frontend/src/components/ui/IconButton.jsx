import { forwardRef } from 'react'

const VARIANTS = {
  ghost: 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-portal-surface-muted-dark',
  accent: 'bg-portal-accent text-white hover:bg-portal-accent-600',
  outline: 'ring-1 ring-slate-200 text-slate-600 hover:bg-slate-50 dark:ring-portal-line-dark dark:text-slate-300',
}

const IconButton = forwardRef(function IconButton(
  { icon: Icon, label, variant = 'ghost', size = 36, className = '', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      style={{ width: size, height: size }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2 ${VARIANTS[variant] || VARIANTS.ghost} ${className}`}
      {...rest}
    >
      {Icon && <Icon className="h-[18px] w-[18px]" aria-hidden="true" />}
    </button>
  )
})

export default IconButton
