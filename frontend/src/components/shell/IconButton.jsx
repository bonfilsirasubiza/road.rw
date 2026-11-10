import { forwardRef } from 'react'

/**
 * Shared round shell icon button: 44px touch target, visible focus ring,
 * optional pink count badge that never shifts layout (absolutely positioned)
 * and hides at 0, showing "9+" above 9.
 */
const IconButton = forwardRef(function IconButton(
  { label, onClick, badge = 0, dark = false, pressed, expanded, className = '', children, ...rest },
  ref,
) {
  const base = dark
    ? 'text-shell-text hover:bg-white/10 hover:text-white'
    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'

  const display = badge > 9 ? '9+' : badge

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      aria-expanded={expanded}
      className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info-500 focus-visible:ring-offset-2 ${base} ${className}`}
      {...rest}
    >
      {children}
      {badge > 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-portal-accent px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white dark:ring-night-950"
        >
          {display}
        </span>
      )}
    </button>
  )
})

export default IconButton
