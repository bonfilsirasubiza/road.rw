import { useEffect, useRef } from 'react'
import { AlertTriangle, X } from 'lucide-react'

/**
 * A small accessible confirmation dialog for destructive actions (delete a
 * message, end a connection, block / report). Traps focus, closes on Escape or
 * an outside click, and restores focus to the trigger when it unmounts.
 */
export default function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}) {
  const panelRef = useRef(null)
  const confirmRef = useRef(null)
  const restoreRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    restoreRef.current = document.activeElement
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onCancel?.()
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll(
          'button, [href], input, textarea, [tabindex]:not([tabindex="-1"])',
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey, true)
    const raf = requestAnimationFrame(() => confirmRef.current?.focus())
    return () => {
      document.removeEventListener('keydown', onKey, true)
      cancelAnimationFrame(raf)
      const restore = restoreRef.current
      if (restore && typeof restore.focus === 'function') restore.focus()
    }
  }, [open, onCancel])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[120] flex items-end justify-center bg-black/45 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel?.()
      }}
    >
      <div
        ref={panelRef}
        className="rd-msg-pop rd-msg-panel w-full max-w-md rounded-t-3xl border border-[color:var(--c-border)] p-6 shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-start gap-3">
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              tone === 'danger' ? 'rd-msg-danger' : 'rd-msg-blush text-[var(--c-crimson)]'
            }`}
          >
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="rd-msg-heading text-lg font-bold">{title}</h2>
            {body && <p className="rd-msg-muted mt-1 text-sm leading-snug">{body}</p>}
          </div>
          <button
            type="button"
            onClick={() => !busy && onCancel?.()}
            aria-label="Close"
            className="rd-msg-btn rd-msg-btn-ghost h-11 w-11 shrink-0 p-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => !busy && onCancel?.()}
            disabled={busy}
            className="rd-msg-btn rd-msg-btn-outline px-5 text-sm"
          >
            {cancelLabel}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={() => onConfirm?.()}
            disabled={busy}
            className={`rd-msg-btn px-5 text-sm text-white ${
              tone === 'danger' ? 'rd-msg-btn-primary' : 'rd-msg-btn-primary'
            }`}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
