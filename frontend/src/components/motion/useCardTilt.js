import { useEffect } from 'react'
import { prefersReducedMotion } from './dataReveal'

/**
 * Delegated 3D card tilt.
 *
 * One `pointermove` listener for the whole subtree rather than one per card: a
 * grid of 24 cards would otherwise install 24 listeners and fight over the same
 * pointer. The listener only ever reads the position of the single card under
 * the cursor, and it does that inside a rAF, so a fast mouse costs at most one
 * `getBoundingClientRect` per frame.
 *
 * Opt in per card with `data-tilt`:
 *
 *   <article data-tilt>…</article>
 *
 * The hook only writes custom properties. CSS owns the transform, which keeps
 * this composable with whatever a card already animates:
 *
 *   [data-tilt] {
 *     transform: perspective(1000px) translate3d(0,var(--rnet-lift),0)
 *                rotateX(var(--rnet-tilt-x)) rotateY(var(--rnet-tilt-y));
 *   }
 *
 * Pointer devices only: on touch there is no hover state to tilt toward, and
 * the synthetic pointer events that do fire would make cards lurch on scroll.
 *
 * @param {React.RefObject<HTMLElement>} rootRef
 * @param {object}  [options]
 * @param {boolean} [options.enabled]   attach listeners at all
 * @param {string}  [options.selector]   which cards participate
 * @param {number}  [options.maxTilt]    degrees at the corner
 * @param {number}  [options.lift]       px the card rises while hovered
 * @param {number}  [options.glow]       0-1 strength of the cursor-tracking sheen
 */
export default function useCardTilt(rootRef, options = {}) {
  const { selector = '[data-tilt]', maxTilt = 7, lift = -6, glow = 1, enabled = true } = options

  useEffect(() => {
    const root = rootRef.current
    if (!root || !enabled || prefersReducedMotion()) return undefined
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined

    let raf = 0
    let pointerX = 0
    let pointerY = 0
    let active = null
    let pending = false

    function settle(node) {
      if (!node) return
      node.classList.remove('is-tilting')
      node.style.setProperty('--rnet-tilt-x', '0deg')
      node.style.setProperty('--rnet-tilt-y', '0deg')
      node.style.setProperty('--rnet-lift', '0px')
      node.style.setProperty('--rnet-glow-x', '50%')
      node.style.setProperty('--rnet-glow-y', '50%')
      node.style.setProperty('--rnet-glow-a', '0')
      node.classList.remove('is-tilting')
    }

    function apply() {
      raf = 0
      pending = false
      const node = active
      if (!node || !node.isConnected) return

      const rect = node.getBoundingClientRect()
      if (!rect.width || !rect.height) return

      /* -0.5..0.5 from the card's centre. */
      const nx = (pointerX - rect.left) / rect.width - 0.5
      const ny = (pointerY - rect.top) / rect.height - 0.5

      node.style.setProperty('--rnet-tilt-x', `${(-ny * maxTilt).toFixed(2)}deg`)
      node.style.setProperty('--rnet-tilt-y', `${(nx * maxTilt).toFixed(2)}deg`)
      node.style.setProperty('--rnet-lift', `${lift}px`)
      node.style.setProperty('--rnet-glow-x', `${((nx + 0.5) * 100).toFixed(1)}%`)
      node.style.setProperty('--rnet-glow-y', `${((ny + 0.5) * 100).toFixed(1)}%`)
      node.style.setProperty('--rnet-glow-a', String(glow))
    }

    function onPointerMove(event) {
      if (!(event.target instanceof Element)) return
      const node = event.target.closest(selector)
      if (node !== active) {
        /* Leaving one card for another returns the old one to rest. */
        if (active) settle(active)
        active = node && root.contains(node) ? node : null
        if (active) active.classList.add('is-tilting')
      }
      if (!active) return
      pointerX = event.clientX
      pointerY = event.clientY
      if (!pending) {
        pending = true
        raf = window.requestAnimationFrame(apply)
      }
    }

    function onPointerOut(event) {
      if (!(event.relatedTarget instanceof Element) || !active) return
      /* Only settle once the cursor has genuinely left the card, not when it
         moves onto a child. */
      if (active.contains(event.relatedTarget)) return
      settle(active)
      active = null
    }

    function onPointerLeave() {
      if (active) settle(active)
      active = null
    }

    root.addEventListener('pointermove', onPointerMove, { passive: true })
    root.addEventListener('pointerout', onPointerOut, { passive: true })
    root.addEventListener('pointerleave', onPointerLeave, { passive: true })

    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      root.removeEventListener('pointermove', onPointerMove)
      root.removeEventListener('pointerout', onPointerOut)
      root.removeEventListener('pointerleave', onPointerLeave)
      if (active) settle(active)
    }
  }, [rootRef, selector, maxTilt, lift, glow, enabled])
}