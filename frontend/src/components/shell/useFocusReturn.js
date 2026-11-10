import { useEffect, useRef } from 'react'

/**
 * Restores focus to the element that opened a transient surface (story viewer,
 * confirm dialogs, menus, help panel) once it closes. The opener can be passed
 * explicitly through `elementRef` so the return works even when the trigger is
 * removed from the DOM before the surface closes (e.g. a menu item whose menu
 * unmounts on click); otherwise the currently focused element is used.
 *
 * @param {boolean} active whether the transient surface is open
 * @param {import('react').RefObject<HTMLElement>} [elementRef] the opener
 */
export default function useFocusReturn(active, elementRef) {
  const targetRef = useRef(null)

  useEffect(() => {
    if (!active) return undefined
    const explicit = elementRef?.current || null
    const focused = typeof document !== 'undefined' ? document.activeElement : null
    targetRef.current = explicit || (focused && focused !== document.body ? focused : null)

    return () => {
      const el = targetRef.current
      if (el && el !== document.body && typeof el.focus === 'function') el.focus()
    }
  }, [active, elementRef])
}
