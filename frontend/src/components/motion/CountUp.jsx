import { useEffect, useRef } from 'react'
import { formatCompact } from '../landing/useLandingData'
import { prefersReducedMotion } from './dataReveal'

/** easeOutCubic — fast start, gentle settle. Reads as "counting up" rather than "sliding". */
const easeOutCubic = (t) => 1 - (1 - t) ** 3

/**
 * Counts a number up when it scrolls into view.
 *
 * Two details worth knowing:
 *
 * - The running value lives in a ref and is written straight to `textContent`.
 *   A 1.4s count at 60fps is ~85 frames; going through React state would mean
 *   85 re-renders of whatever contains this number.
 * - The final value is what renders without JS or with reduced motion, so the
 *   number is correct in the worst case — it just arrives without the flourish.
 *
 * @param {number}  to       value to count to
 * @param {'int'|'compact'} [format]  `compact` renders 12.4K
 * @param {number}  [duration]  ms for the full sweep
 * @param {number}  [delay]    ms to hold at zero before starting
 */
export default function CountUp({
  to,
  format = 'int',
  duration = 1400,
  delay = 0,
  decimals = 0,
  suffix = '',
  className = '',
  ...rest
}) {
  const ref = useRef(null)
  const target = Number(to) || 0

  useEffect(() => {
    const node = ref.current
    if (!node) return undefined

    const render = (value) => {
      const base =
        decimals > 0
          ? Number(value).toFixed(decimals)
          : format === 'compact'
            ? formatCompact(value)
            : Math.round(value).toLocaleString()
      node.textContent = `${base}${suffix}`
    }

    /* Reduced motion: the number is simply the number. */
    if (prefersReducedMotion()) {
      render(target)
      return undefined
    }

    /* Start at zero straight away so the element never shows its final value
       before the animation rewinds it. */
    render(0)

    let raf = 0
    let start = 0

    const frame = (now) => {
      if (!start) start = now
      const elapsed = now - start - delay
      if (elapsed < 0) {
        raf = window.requestAnimationFrame(frame)
        return
      }
      const progress = Math.min(elapsed / duration, 1)
      render(target * easeOutCubic(progress))
      if (progress < 1) raf = window.requestAnimationFrame(frame)
      else render(target)
    }

    /* No observer support: show the number rather than leave it at zero. */
    if (typeof IntersectionObserver === 'undefined') {
      render(target)
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          observer.disconnect()
          raf = window.requestAnimationFrame(frame)
        })
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.2 },
    )
    observer.observe(node)

    return () => {
      observer.disconnect()
      if (raf) window.cancelAnimationFrame(raf)
      /* Land on the real value so a mid-flight unmount cannot leave a stub. */
      render(target)
    }
  }, [target, duration, delay, format, decimals, suffix])

  return (
    <span ref={ref} className={className} {...rest}>
      {decimals > 0
        ? `${target.toFixed(decimals)}${suffix}`
        : `${format === 'compact' ? formatCompact(target) : target.toLocaleString()}${suffix}`}
    </span>
  )
}