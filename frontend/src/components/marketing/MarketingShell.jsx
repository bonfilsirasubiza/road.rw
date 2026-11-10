import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'

import HeartsBackground from '../landing/HeartsBackground'
import MotionScope from '../motion/MotionScope'
import ScrollProgressBar from '../motion/ScrollProgressBar'
import { useScrollParallax } from '../motion/Reveal'
import useCardTilt from '../motion/useCardTilt'
import useClickRipple from '../motion/useClickRipple'

import useNavMarker from './useNavMarker'

/* Marketing page shell.
 *
 * Everything that makes a marketing page feel like the homepage lives here and
 * is imported from the shared system rather than reimplemented: the fixed heart
 * field, the scroll progress bar, the reveal engine, the parallax feed, the card
 * tilt and the click ripple. `marketing-motion.css` then layers the page-specific
 * styling on top, scoped to `.rnet-marketing`.
 *
 * The root carries `rnet-landing` as well as `rnet-marketing`. It has to: the
 * shared tokens, the glass stack and the `[data-animate]` rules are all written
 * as `.rnet-landing …`, and the marketing overrides are written as
 * `.rnet-marketing.rnet-landing` to beat them. Two classes on one element is
 * what makes both selectors apply.
 *
 * Deliberately absent:
 *
 *  - The loader. `Landing.jsx` owns that, because it is tied to the home hero's
 *    clock and must only ever play on `/`.
 *  - The theme toggle. `<Navbar landing />` already hides it, because the rose
 *    artwork has no dark variant and a toggle that silently does nothing is worse
 *    than no toggle.
 *  - The page transition. That belongs on the content area rather than here,
 *    because the navbar runs its own entrance and fading the whole shell would
 *    animate the bar twice.
 *
 * `scope={false}` is used by `Landing.jsx`, which already mounts a `MotionScope`
 * above this subtree. A second one would give the same content two
 * MutationObservers and two claim passes for no benefit. */

/* `html.rnet-scrolled` is what turns the navbar's glass pane on. Same class and
   same 40px threshold as the homepage, so the bar behaves identically on every
   marketing route. Removed on unmount so a route without this shell cannot
   inherit it. */
function useScrolledFlag(enabled) {
  useEffect(() => {
    if (!enabled) return undefined
    const root = document.documentElement
    const onScroll = () => root.classList.toggle('rnet-scrolled', window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      root.classList.remove('rnet-scrolled')
    }
  }, [enabled])
}

function NavMarker({ pathname }) {
  const marker = useNavMarker(pathname)
  const [nav, setNav] = useState(null)

  /* The nav is found after mount rather than during render: this component is a
     sibling of the page content, so the header has not been inserted into the
     document yet on the first pass. */
  useEffect(() => {
    setNav(document.querySelector('header nav[aria-label="Main navigation"]'))
  }, [])

  if (!marker || !nav) return null

  /* Portalled into the nav so the pill is a real child of the element it is
     measured against. Geometry goes in as `transform` and `width` so the
     transition in marketing-motion.css owns those properties outright. */
  return createPortal(
    <span
      className="rnet-mk-nav-marker"
      aria-hidden="true"
      style={{
        transform: `translate(${marker.x}px, ${marker.y}px)`,
        width: marker.w,
        height: marker.h,
      }}
    />,
    nav,
  )
}

export default function MarketingShell({
  children,
  scope = true,
  backdrop = true,
  className = '',
}) {
  const location = useLocation()
  const rootRef = useRef(null)

  useScrollParallax()
  useScrolledFlag(true)

  /* Tilt and ripple are delegated over the whole subtree rather than wired per
     card, so their cost does not scale with the number of cards on the page.
     Both hooks already no-op on touch pointers and under reduced motion. */
  useCardTilt(rootRef, { selector: '.rnet-tilt, .rnet-mk-card, .glass-card' })
  useClickRipple(rootRef)

  const body = (
    <>
      {/* `backdrop={false}` is for `Landing.jsx`, which renders the heart field and
          the progress bar itself so the homepage and these routes stay one shared
          tree. Leaving them on would stack two canvases on the same pixels. */}
      {backdrop && <HeartsBackground />}
      {backdrop && <ScrollProgressBar />}
      <NavMarker pathname={location.pathname} />
      <div ref={rootRef}>{children}</div>
    </>
  )

  return (
    <div data-mk-page className={`rnet-landing rnet-marketing ${className}`.trim()}>
      {scope ? <MotionScope>{body}</MotionScope> : body}
    </div>
  )
}