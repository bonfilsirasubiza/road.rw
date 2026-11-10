import { useEffect } from 'react'
import { X } from 'lucide-react'

const WIDTHS = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-xl',
  xl: 'max-w-3xl',
  '2xl': 'max-w-5xl'
}

export default function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = 'md',
  side = 'right'
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  const slideClass = side === 'left' ? 'left-0' : 'right-0'

  return (
    <div className="fixed inset-0 z-50 max-w-full">
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        className={`fixed top-0 ${slideClass} h-full w-full max-w-full ${WIDTHS[width]} bg-white border-slate-200 shadow-xl flex flex-col animate-[slideIn_0.2s_ease]`}
        style={side === 'left' ? { borderRightWidth: 1 } : { borderLeftWidth: 1 }}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-200">
          <div>
            {title && <h3 className="text-base font-semibold text-heading">{title}</h3>}
            {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:text-heading hover:bg-slate-100 transition"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto admin-scroll px-5 py-4">{children}</div>
        {footer && <div className="px-5 py-4 border-t border-slate-200 flex justify-end gap-3">{footer}</div>}
      </div>
    </div>
  )
}