import { useEffect, useRef } from 'react'
import { MoreVertical, Pencil, Trash2, Copy, Reply, Flag } from 'lucide-react'

const ITEM = 'rd-msg-focus flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[color:var(--c-ink)] hover:bg-[color:var(--c-hover)]'

/** Per-message actions, revealed on hover/focus. */
export default function MessageMenu({ message, mine, onEdit, onDelete, onCopy, onReply, onReport, open, onToggle }) {
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onToggle(null)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open, onToggle])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onToggle(open ? null : message.id)
        }}
        aria-label="Message options"
        aria-haspopup="menu"
        aria-expanded={open}
        className="rd-msg-focus flex h-7 w-7 items-center justify-center rounded-full text-[color:var(--c-muted)] hover:bg-[color:var(--c-hover)]"
      >
        <MoreVertical className="h-3.5 w-3.5" />
      </button>
      {open && (
        <div
          role="menu"
          className="rd-msg-panel absolute right-0 top-8 z-30 min-w-[150px] rounded-xl border border-[color:var(--c-border)] p-1 shadow-lg"
        >
          {mine && message.type === 'TEXT' && !message.deleted && (
            <button type="button" role="menuitem" onClick={() => { onToggle(null); onEdit() }} className={ITEM}>
              <Pencil className="h-3.5 w-3.5" /> Edit
            </button>
          )}
          <button type="button" role="menuitem" onClick={() => { onToggle(null); onCopy() }} className={ITEM}>
            <Copy className="h-3.5 w-3.5" /> Copy
          </button>
          {!message.deleted && (
            <button type="button" role="menuitem" onClick={() => { onToggle(null); onReply() }} className={ITEM}>
              <Reply className="h-3.5 w-3.5" /> Reply
            </button>
          )}
          {mine && (
            <button type="button" role="menuitem" onClick={() => { onToggle(null); onDelete() }} className={`${ITEM} text-[color:var(--c-danger-ink)]`}>
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          )}
          {!mine && (
            <button type="button" role="menuitem" onClick={() => { onToggle(null); onReport() }} className={`${ITEM} text-[color:var(--c-danger-ink)]`}>
              <Flag className="h-3.5 w-3.5" /> Report
            </button>
          )}
        </div>
      )}
    </div>
  )
}
