import { useEffect, useRef, useState } from 'react'

/**
 * Scroll-triggered content animation.
 *
 * Wraps any block and releases it once it scrolls into view, so content on long
 * pages (landing, profile, portal dashboards) arrives with motion instead of
 * simply existing.
 *
 * Design notes:
 *  - A single shared IntersectionObserver serves every mounted Reveal. One page
 *    with fifty reveals costs one observer, not fifty.
 *  - The hidden state lives in CSS (`.rd-reveal`), and the final state is the
 *    absence of a class. So if this component never runs -- JS disabled, a
 *    render path that skips effects, a test -- the markup still reads normally.
 *  - `once` is the default: content that has arrived stays put. Re-animating on
 *    every scroll pass reads as jitter.
 *  - Reduced-motion users get the content immediately with no transform, via
 *    the media query in index.css.
 */
const REVEAL = 'rd-reveal'

let observer = null
const callbacks = new WeakMap()

function getObserver() {
  if (observer || typeof IntersectionObserver === 'undefined') return observer
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        const cb = callbacks.get(entry.target)
        if (cb) cb(entry)
      })
    },
    // Fire a little before the element's top edge reaches the fold, and only
    // for elements actually on screen.
    { rootMargin: '0px 0px -12% 0px', threshold: 0.12 },
  )
  return observer
}

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Named motion variants → the directional CSS states already defined in
// index.css (`.rd-reveal[data-dir=...]`). Kept as a map so call sites read
// `variant="slide-left"` instead of remembering the `dir` shorthand.
const VARIANT_DIR = {
  'fade-up': 'up',
  'fade-in': 'none',
  'scale-in': 'scale',
  'slide-left': 'left',
  'slide-right': 'right',
}

// Page-load entrance classes (animate immediately on mount, no observer).
const LOAD_ANIM = {
  'fade-up': 'rd-anim-fade-up',
  'fade-in': 'rd-anim-fade-in',
  'scale-in': 'rd-anim-scale-in',
  'slide-left': 'rd-anim-fade-up', // horizontal entrance falls back to the shared fade-up
  'slide-right': 'rd-anim-fade-up',
}

export default function Reveal({
  children,
  as: Tag = 'div',
  variant,
  dir,
  tone,
  delay = 0,
  once = true,
  load = false,
  className = '',
  style,
  ...rest
}) {
  const ref = useRef(null)
  const [shown, setShown] = useState(false)

  // A named `variant` wins over the low-level `dir` when both are present.
  const resolvedDir = variant ? VARIANT_DIR[variant] ?? 'up' : dir ?? 'up'

  useEffect(() => {
    // Page-load entrance animates immediately from CSS — no observer needed.
    if (load) return undefined
    const node = ref.current
    if (!node) return undefined

    // Nothing to observe: reveal immediately and stay out of the way.
    const io = getObserver()
    if (!io || prefersReducedMotion()) {
      setShown(true)
      return undefined
    }

    // Already past the fold when mounted (deep link, back-navigation) -- do not
    // make the visitor scroll to see content that is on screen right now.
    const rect = node.getBoundingClientRect()
    if (rect.top < window.innerHeight * 0.9 && rect.bottom > 0) {
      setShown(true)
      return undefined
    }

    callbacks.set(node, () => setShown(true))
    io.observe(node)

    // Safety net: `rd-reveal` hides content until `is-in` lands, so never leave
    // real content invisible if the observer is missed.
    const failsafe = window.setTimeout(() => {
      setShown(true)
      callbacks.delete(node)
      io.unobserve(node)
    }, 2500)

    return () => {
      window.clearTimeout(failsafe)
      callbacks.delete(node)
      io.unobserve(node)
    }
  }, [load])

  // Page-load mode: fire the entrance animation class immediately on mount.
  if (load) {
    const loadStyle = delay ? { animationDelay: `${delay}ms`, ...style } : style
    return (
      <Tag
        className={`${LOAD_ANIM[variant] ?? 'rd-anim-fade-up'} ${className}`.trim()}
        style={loadStyle}
        {...rest}
      >
        {children}
      </Tag>
    )
  }

  // `delay` is applied as a transition-delay, so a late observer release still
  // animates -- only later.
  const merged = delay
    ? { transitionDelay: `${delay}ms`, ...style }
    : style

  return (
    <Tag
      ref={ref}
      data-dir={resolvedDir}
      data-tone={tone}
      style={merged}
      className={`${REVEAL} ${shown ? 'is-in' : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </Tag>
  )
}

/**
 * Reveals direct children one after another. Use it on a grid or list where the
 * stagger should follow DOM order -- the delays are handled in CSS
 * (`.rd-stagger-children`), so this stays a single observer callback for the
 * whole group rather than one per card.
 */
export function RevealGroup({ children, as: Tag = 'div', className = '', ...rest }) {
  const ref = useRef(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return undefined

    const io = getObserver()
    if (!io || prefersReducedMotion()) {
      setShown(true)
      return undefined
    }

    const rect = node.getBoundingClientRect()
    if (rect.top < window.innerHeight * 0.9 && rect.bottom > 0) {
      setShown(true)
      return undefined
    }

    callbacks.set(node, () => setShown(true))
    io.observe(node)

    const failsafe = window.setTimeout(() => {
      setShown(true)
      callbacks.delete(node)
      io.unobserve(node)
    }, 2500)

    return () => {
      window.clearTimeout(failsafe)
      callbacks.delete(node)
      io.unobserve(node)
    }
  }, [])

  return (
    <Tag
      ref={ref}
      className={`rd-stagger-children ${shown ? 'is-in' : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </Tag>
  )
}

/**
 * Reports a -1..1 scroll progress value on the document via the `--rd-par`
 * custom property, which `.rd-parallax` reads. Decoupled from React state on
 * purpose: this updates on every scroll frame, and re-rendering the tree at
 * 60fps would cost far more than writing one CSS variable.
 */
export function useScrollParallax() {
  useEffect(() => {
    if (prefersReducedMotion()) return undefined
    let frame = 0

    const update = () => {
      frame = 0
      const doc = document.documentElement
      const max = doc.scrollHeight - window.innerHeight
      if (max <= 0) return
      const p = window.scrollY / max // 0..1 down the page
      doc.style.setProperty('--rd-par', (p * 2 - 1).toFixed(3))
    }

    const onScroll = () => {
      if (frame) return
      frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])
}