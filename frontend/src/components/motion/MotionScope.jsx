import { useEffect, useRef } from 'react'
import initMotion from './dataReveal'

/**
 * Mounts the `data-animate` reveal engine over its own subtree.
 *
 * Put one near the root of the landing page and then mark up anything inside it
 * with plain attributes — headings, list items, images, footer columns:
 *
 *   <MotionScope className="rnet-landing">
 *     <h2 data-animate="blur-in">…</h2>
 *     <div data-animate-stagger data-stagger-step="100">…</div>
 *   </MotionScope>
 *
 * No per-element React wrapper, and one teardown on unmount. Content in here
 * that is already on screen is published immediately rather than waiting for a
 * scroll that may never come.
 */
export default function MotionScope({
  children,
  className = '',
  staggerStep = 100,
  maxStagger = 12,
  ...rest
}) {
  const rootRef = useRef(null)

  useEffect(() => {
    const teardown = initMotion(rootRef.current, { staggerStep, maxStagger })
    return teardown
  }, [staggerStep, maxStagger])

  return (
    <div ref={rootRef} className={className} {...rest}>
      {children}
    </div>
  )
}