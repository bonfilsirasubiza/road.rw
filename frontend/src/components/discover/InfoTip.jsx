import { useEffect, useId, useRef, useState } from 'react'
import { HelpCircle } from 'lucide-react'

/**
 * A small "?" affordance that reveals a one-line explanation on hover, focus
 * or tap. Used for the Discover concepts a new member cannot be expected to
 * know yet (compatibility score, verified badge, rewards level). The tooltip is
 * wired to the button via aria-describedby so it is announced to screen readers
 * as well as shown visually.
 */
export default function InfoTip({ text, label, className = '' }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onDocPointer = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDocPointer)
    return () => document.removeEventListener('pointerdown', onDocPointer)
  }, [open])

  return (
    <span ref={wrapRef} className={`relative inline-flex ${className}`}>
      <button
        type="button"
        aria-label={label || text}
        aria-describedby={open ? id : undefined}
        aria-expanded={open}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-portal-structure-400 transition hover:text-portal-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-1 dark:text-portal-structure-300"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((v) => !v)}
      >
        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          className="absolute bottom-full left-1/2 z-40 mb-2 w-48 -translate-x-1/2 rounded-lg bg-slate-900 px-2.5 py-2 text-left text-[11px] font-medium leading-snug text-white shadow-portal-lg dark:bg-slate-100 dark:text-slate-900"
        >
          {text}
        </span>
      )}
    </span>
  )
}
