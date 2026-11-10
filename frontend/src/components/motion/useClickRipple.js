import { useEffect } from 'react'
import { prefersReducedMotion } from './dataReveal'

/**
 * Delegated click/tap ripple for buttons and links.
 *
 * One `pointerdown` listener on the subtree; no React state and no handler
 * binding on individual buttons. A `<span>` is appended at the click point and
 * removes itself when its animation ends, so pressing a button 50 times in a
 * second cannot leave anything behind.
 *
 * Opt in per target with the class name below (default `.rnet-ripple`):
 *
 *   <button className="rnet-ripple">…</button>
 *
 * `touchstart` is handled too: `pointerdown` fires late enough on some mobile
 * browsers that the ripple visibly trails the tap.
 *
 * @param {React.RefObject<HTMLElement>} rootRef
 * @param {object}  [options]
 * @param {boolean} [options.enabled]  attach listeners at all
 * @param {string}  [options.selector]  which elements ripple
 * @param {number}  [options.size]      base diameter in px before scaling
 * @param {string}  [options.className] class for the injected element
 */
export default function useClickRipple(rootRef, options = {}) {
  const { selector = '.rnet-ripple', size = 24, className = 'rnet-ripple__dot', enabled = true } =
    options

  useEffect(() => {
    const root = rootRef.current
    if (!root || !enabled || prefersReducedMotion()) return undefined

    function spawn(event) {
      if (!(event.target instanceof Element)) return
      const target = event.target.closest(selector)
      if (!target || !root.contains(target)) return

      const rect = target.getBoundingClientRect()
      if (!rect.width || !rect.height) return

      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      /* Reach the far corner so the ripple always covers the whole target. */
      const reach = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y)) * 2

      const dot = document.createElement('span')
      dot.className = className
      dot.setAttribute('aria-hidden', 'true')
      dot.style.left = `${x}px`
      dot.style.top = `${y}px`
      dot.style.width = `${reach}px`
      dot.style.height = `${reach}px`
      dot.style.setProperty('--rnet-ripple-size', `${size}px`)

      target.appendChild(dot)
      /* `animationend` is the happy path; the timeout is the guarantee. */
      const remove = () => dot.remove()
      dot.addEventListener('animationend', remove, { once: true })
      window.setTimeout(remove, 900)
    }

    const onDown = (event) => spawn(event)
    const onTouch = (event) => {
      const touch = event.touches[0]
      if (!touch) return
      spawn({ clientX: touch.clientX, clientY: touch.clientY, target: event.target })
    }

    root.addEventListener('pointerdown', onDown, { passive: true })
    root.addEventListener('touchstart', onTouch, { passive: true })

    return () => {
      root.removeEventListener('pointerdown', onDown)
      root.removeEventListener('touchstart', onTouch)
      /* Anything still mid-flight goes with the subtree. */
      root.querySelectorAll(`.${className}`).forEach((node) => node.remove())
    }
  }, [rootRef, selector, size, className, enabled])
}