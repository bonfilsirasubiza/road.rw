import { useEffect, useRef } from 'react'

/**
 * Fixed scroll-progress bar.
 *
 * Deliberately imperative: the scroll handler only writes a `scaleX` transform on
 * the element, so a fast scroll re-frames without re-rendering React. The
 * existing `ScrollProgress` component routes the same value through state and a
 * width percentage, which re-renders on every frame of the scroll — fine for a
 * debug aid, not for a landing page.
 *
 * The bar is decorative, so the wrapper is hidden from assistive technology.
 * `className` is applied to the inner bar, which carries the gradient.
 */
export default function ScrollProgressBar({ className = '' }) {
  const barRef = useRef(null)

  useEffect(() => {
    const node = barRef.current
    if (!node) return undefined

    let raf = 0

    const paint = () => {
      raf = 0
      const doc = document.documentElement
      /* `scrollHeight - clientHeight` is the real range; `body` can be shorter
         than the document on some layouts. */
      const range = doc.scrollHeight - doc.clientHeight
      const progress = range > 0 ? Math.min(Math.max(doc.scrollTop / range, 0), 1) : 0
      node.style.transform = `scaleX(${progress})`
      /* Past this point there is nothing left to reveal, so the bar retires. */
      node.style.opacity = progress > 0.995 ? '0' : '1'
    }

    const onScroll = () => {
      if (raf) return
      raf = window.requestAnimationFrame(paint)
    }

    paint()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      node.style.transform = 'scaleX(0)'
    }
  }, [])

  return (
    <div className="rnet-progress" aria-hidden="true">
      <div ref={barRef} className={`rnet-progress__bar ${className}`} />
    </div>
  )
}