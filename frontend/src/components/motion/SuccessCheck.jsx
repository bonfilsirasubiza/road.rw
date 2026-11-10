import { useEffect, useRef } from 'react'

/**
 * SuccessCheck — animated checkmark that draws itself on mount.
 *
 * Perfect for success states, completed bookings, confirmed payments,
 * verified profiles, etc. Draws an SVG checkmark stroke via
 * stroke-dashoffset then holds. Respects prefers-reduced-motion (shows
 * the checkmark immediately without animation).
 *
 * @param {number}   [size]      icon size in px (default 32)
 * @param {string}   [color]     stroke color (default #16A34E green)
 * @param {number}   [duration]  draw animation ms (default 600)
 * @param {boolean}  [show]      if false, renders nothing
 * @param {string}   [className] extra classes
 */
export default function SuccessCheck({
  size = 32,
  color = '#16A34E',
  duration = 600,
  show = true,
  className = '',
}) {
  const pathRef = useRef(null)

  useEffect(() => {
    if (!show) return undefined
    const path = pathRef.current
    if (!path) return undefined

    // Reduced motion: draw immediately.
    if (prefersReducedMotion()) {
      path.style.strokeDasharray = '100'
      path.style.strokeDashoffset = '0'
      return undefined
    }

    const length = path.getTotalLength()
    path.style.strokeDasharray = `${length} ${length}`
    path.style.strokeDashoffset = `${length}`
    path.style.transition = `stroke-dashoffset ${duration}ms ease-out`

    // Force reflow then animate.
    path.getBoundingClientRect()
    path.style.strokeDashoffset = '0'

    return () => {
      path.style.transition = 'none'
    }
  }, [show, duration, color])

  if (!show) return null

  return (
    <svg
      ref={pathRef}
      className={`transition-all duration-${duration} ease-out ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
