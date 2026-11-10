import { useEffect } from 'react'

const FOCUSABLE =
  'a[href],area[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),iframe,object,embed,[contenteditable],[tabindex]:not([tabindex="-1"])'

/**
 * Traps Tab / Shift+Tab inside `ref` while `active`, moves initial focus inside,
 * and restores focus on deactivate. Focus returns to `returnFocusTo.current`
 * when provided (e.g. a menu trigger that must regain focus), otherwise to
 * whatever was focused before the trap activated. Returns nothing; purely
 * behavioural.
 *
 * @param {import('react').RefObject<HTMLElement>} ref the trap root
 * @param {boolean} active whether the trap is engaged
 * @param {import('react').RefObject<HTMLElement>} [returnFocusTo] optional opener
 */
export default function useFocusTrap(ref, active, returnFocusTo) {
  useEffect(() => {
    if (!active || !ref.current) return undefined
    const node = ref.current
    const previous = document.activeElement
    const returnTarget = returnFocusTo?.current || null

    const focusable = () =>
      Array.from(node.querySelectorAll(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      )

    const first = focusable()[0]
    ;(first || node).focus?.()

    const onKeyDown = (e) => {
      if (e.key !== 'Tab') return
      const items = focusable()
      if (items.length === 0) {
        e.preventDefault()
        return
      }
      const firstEl = items[0]
      const lastEl = items[items.length - 1]
      const activeEl = document.activeElement
      if (e.shiftKey && (activeEl === firstEl || activeEl === node)) {
        e.preventDefault()
        lastEl.focus()
      } else if (!e.shiftKey && activeEl === lastEl) {
        e.preventDefault()
        firstEl.focus()
      }
    }

    node.addEventListener('keydown', onKeyDown)
    return () => {
      node.removeEventListener('keydown', onKeyDown)
      const target = returnTarget || previous
      if (target && typeof target.focus === 'function') target.focus()
    }
  }, [ref, active, returnFocusTo])
}
