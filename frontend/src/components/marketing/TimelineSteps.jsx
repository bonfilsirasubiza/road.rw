import { useEffect, useRef, useState } from 'react'

/* Vertical steps / timeline.
 *
 * Two effects, both off the main animation path:
 *
 *  1. The connector line draws once, the first time the list scrolls into view.
 *     A `scaleY` transition on a fixed-height line is a single composited
 *     animation, so there is no need to observe the line or to animate per
 *     segment.
 *
 *  2. Each row highlights as it arrives. This is driven from JS rather than CSS
 *     because the highlight has to mean "this step is now the one being read",
 *     which is a scroll-position fact, not a one-shot reveal. `requestAnimationFrame`
 *     coalesces the work so a fast scroll cannot queue a write per row.
 *
 * Both are disabled under reduced motion: the line is simply present and no row
 * is ever highlighted, since a highlight that means "currently being read" has no
 * meaning when nothing is animating. */

export default function TimelineSteps({ steps, className = '' }) {
  const listRef = useRef(null)
  const lineRef = useRef(null)
  const [drawn, setDrawn] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const activeRef = useRef(-1)

  useEffect(() => {
    const list = listRef.current
    const line = lineRef.current
    if (!list || !line) return undefined

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDrawn(true)
      return undefined
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setDrawn(true)
        io.disconnect()
      },
      { threshold: 0.25 },
    )
    io.observe(list)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const list = listRef.current
    if (!list || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined

    const rows = Array.from(list.querySelectorAll('.rnet-mk-step'))

    /* The row nearest the middle of the viewport is the one being read. One
       band across the middle of the screen, so the highlight changes as the
       reader's eye travels down the list rather than at arbitrary scroll
       thresholds. */
    const pick = () => {
      const band = window.innerHeight * 0.5
      let best = -1
      let bestDistance = Infinity
      rows.forEach((row, i) => {
        const box = row.getBoundingClientRect()
        if (box.bottom < 0 || box.top > window.innerHeight) return
        const distance = Math.abs(box.top + box.height / 2 - band)
        if (distance < bestDistance) {
          bestDistance = distance
          best = i
        }
      })
      /* Only write when it actually changed: a `setState` with the same value
         still re-renders this list, and re-rendering during a scroll is what
         this whole guard exists to avoid. */
      if (best !== activeRef.current) {
        activeRef.current = best
        setActiveIndex(best)
      }
    }

    let frame = 0
    const onScroll = () => {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        pick()
      })
    }

    pick()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [steps])

  return (
    <div className={className}>
      <div className="rnet-mk-steps" ref={listRef}>
        <span
          ref={lineRef}
          className={`rnet-mk-steps-line ${drawn ? 'is-drawn' : ''}`}
          aria-hidden="true"
        />

        {steps.map((step, i) => (
          <div
            key={step.id}
            className={`rnet-mk-step mb-6 last:mb-0 ${
              i === activeIndex ? 'is-active' : ''
            }`}
            data-animate="fade-up"
          >
            <span className="rnet-mk-step-badge" aria-hidden="true">
              {step.Icon ? <step.Icon className="h-5 w-5" /> : i + 1}
            </span>

            <div className="min-w-0 flex-1 pb-1">
              <h3 className="rnet-mk-step-title m-0 text-base font-bold tracking-tight text-heading transition-colors duration-300 sm:text-lg">
                {step.title}
              </h3>
              {step.body && (
                <p className="mt-2 text-sm leading-relaxed text-mauve">{step.body}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}