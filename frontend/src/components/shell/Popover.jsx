import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { requestOpenPopover, notifyPopoverClosed, subscribePopover } from './popoverManager'
import useFocusTrap from './useFocusTrap'

let uid = 0

/**
 * Shared portal popover.
 *
 * Positioning: fixed, anchored to `anchorRef`; recomputed on resize/scroll.
 * Behaviour: outside-click and Esc close it, focus returns to the trigger,
 * only one popover is open at a time (via popoverManager), content mounts only
 * while open so heavy panels are lazy by nature.
 */
export default function Popover({
  open,
  onClose,
  anchorRef,
  children,
  align = 'end',
  side = 'bottom',
  gap = 8,
  width,
  matchAnchorWidth = false,
  className = '',
  role = 'dialog',
  ariaLabel,
  labelledBy,
  trapFocus = false,
}) {
  const [mounted, setMounted] = useState(false)
  const [style, setStyle] = useState(null)
  const panelRef = useRef(null)
  const triggerRef = useRef(null)
  const wasOpen = useRef(false)
  const idRef = useRef(null)
  if (idRef.current === null) idRef.current = `popover-${++uid}`

  useFocusTrap(panelRef, open && trapFocus)

  useEffect(() => setMounted(true), [])

  // Remember what triggered the open so focus can be restored on close.
  useEffect(() => {
    if (open) triggerRef.current = anchorRef?.current || document.activeElement
  }, [open, anchorRef])

  // Only-one-open coordination.
  useEffect(() => {
    const sub = { id: idRef.current, close: () => onClose?.() }
    const unsubscribe = subscribePopover(sub)
    return () => {
      unsubscribe()
      notifyPopoverClosed(idRef.current)
    }
  }, [onClose])

  useEffect(() => {
    if (open) requestOpenPopover(idRef.current)
  }, [open])

  // Restore focus to the trigger once the popover closes.
  useEffect(() => {
    if (wasOpen.current && !open) triggerRef.current?.focus?.()
    wasOpen.current = open
  }, [open])

  useLayoutEffect(() => {
    if (!open) return undefined
    const compute = () => {
      const anchor = anchorRef?.current
      if (!anchor) return
      const r = anchor.getBoundingClientRect()
      const next = {}
      if (side === 'top') next.bottom = window.innerHeight - r.top + gap
      else next.top = r.bottom + gap
      if (align === 'start') next.left = Math.max(8, r.left)
      else next.right = Math.max(8, window.innerWidth - r.right)
      const w = matchAnchorWidth ? r.width : width
      if (w) next.width = w
      setStyle(next)
    }
    compute()
    window.addEventListener('resize', compute)
    window.addEventListener('scroll', compute, true)
    return () => {
      window.removeEventListener('resize', compute)
      window.removeEventListener('scroll', compute, true)
    }
  }, [open, anchorRef, align, side, gap, width, matchAnchorWidth])

  // Esc and outside-click close.
  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose?.()
      }
    }
    const onPointerDown = (e) => {
      if (panelRef.current?.contains(e.target)) return
      if (anchorRef?.current?.contains(e.target)) return
      onClose?.()
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
    }
  }, [open, onClose, anchorRef])

  if (!mounted || !open || typeof document === 'undefined') return null

  return createPortal(
    <div
      ref={panelRef}
      role={role}
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      style={{
        position: 'fixed',
        ...style,
        maxHeight: 'min(70vh, 480px)',
      }}
      className={`z-[60] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-dialog outline-none dark:border-white/10 dark:bg-night-800 ${className}`}
    >
      {children}
    </div>,
    document.body,
  )
}
