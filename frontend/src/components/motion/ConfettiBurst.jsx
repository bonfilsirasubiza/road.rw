import { useEffect, useRef } from 'react'

/**
 * ConfettiBurst — animated burst of particles for moments of delight:
 * like taps, match messages, checkmark completions, gift sends.
 *
 * Renders absolutely positioned over its parent. Emits a burst of small
 * shapes (hearts by default) that fly outward and fade. Auto-cleans up
 * after the animation finishes (~1s) so it never lingers in the DOM.
 *
 * Design notes:
 *  - Only transform/opacity are animated — cheap compositor work.
 *  - Respects prefers-reduced-motion (renders nothing).
 *  - Self-removes after completion; no cleanup needed by the caller.
 *
 * @param {boolean}   [active]   trigger the burst when true
 * @param {string}    [shape]    heart | star | dot
 * @param {number}    [count]    number of particles (default 12)
 * @param {string}    [color]    base color (default #E11D2E)
 * @param {string}    [className] extra classes
 */
export default function ConfettiBurst({
  active = false,
  shape = 'heart',
  count = 12,
  color = '#E11D2E',
  className = '',
}) {
  const containerRef = useRef(null)

  useEffect(() => {
    if (!active || prefersReducedMotion()) return

    const container = containerRef.current
    if (!container) return

    const rect = container.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const particles = []

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2
      const distance = 20 + Math.random() * 60
      const dx = Math.cos(angle) * distance
      const dy = Math.sin(angle) * distance
      const size = 6 + Math.random() * 10
      const duration = 600 + Math.random() * 400

      const el = document.createElement('div')
      el.style.position = 'absolute'
      el.style.left = `${cx - size / 2}px`
      el.style.top = `${cy - size / 2}px`
      el.style.width = `${size}px`
      el.style.height = `${size}px`
      el.style.backgroundColor = color
      el.style.borderRadius = shape === 'dot' ? '50%' : '0'
      el.style.opacity = '0'
      el.style.transform = `translate(${dx}px, ${dy}px)`
      el.style.transition = `all ${duration}ms ease-out`
      el.style.pointerEvents = 'none'
      el.style.zIndex = '9999'

      if (shape === 'heart') {
        el.style.backgroundColor = 'transparent'
        el.style.width = '0'
        el.style.height = '0'
        el.style.borderTop = `${size / 2}px solid ${color}`
        el.style.borderLeft = `${size / 2}px solid transparent`
        el.style.borderRight = `${size / 2}px solid transparent`
        el.style.transformOrigin = 'bottom center'
      }

      container.appendChild(el)
      particles.push(el)

      // Animate out after a tiny delay so the burst reads as an explosion.
      requestAnimationFrame(() => {
        el.style.transform = `translate(${dx * 2}px, ${dy * 2}px) rotate(${Math.random() * 360}deg)`
        el.style.opacity = '0'
      })
    }

    const timer = setTimeout(() => {
      particles.forEach((el) => el.remove())
    }, 1100)

    return () => {
      clearTimeout(timer)
      particles.forEach((el) => el.remove())
    }
  }, [active, shape, count, color])

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none ${className}`}
      style={{ position: 'relative', display: 'inline-block' }}
      aria-hidden="true"
    />
  )
}

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
