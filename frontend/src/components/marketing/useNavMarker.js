import { useEffect, useState } from 'react'

/* Sliding active-page marker for the desktop nav.
 *
 * A single absolutely positioned pill is moved between items by `transform`, so
 * the indicator travels from the page you were on to the page you just opened
 * instead of blinking out of one link and into the next. Only `transform` and
 * `width` change, so the movement never triggers layout.
 *
 * Written as a hook rather than as Navbar markup on purpose: Navbar is a shared
 * component used by every route in the app, and this behaviour belongs to the
 * rose marketing pages alone. The hook finds the nav itself and measures the
 * active link, so nothing in Navbar has to change.
 *
 * Placement is re-measured on resize and whenever the link set changes, because
 * a font swap, a scrollbar appearing or a label wrapping all move the link
 * without any React render. Width is measured rather than derived so the pill
 * matches the active link exactly at any font size. */

const PLACE_DELAY = 60

export default function useNavMarker(pathname) {
  const [marker, setMarker] = useState(null)

  useEffect(() => {
    const nav = document.querySelector('header nav[aria-label="Main navigation"]')
    if (!nav) return undefined

    let frame = 0
    let active = null

    /* The pill fades in one frame after the first placement, otherwise the
       transition animates from `translate(0, 0)` and the marker visibly flies
       in from the left edge on every page load. */
    let placed = false

    const place = () => {
      frame = 0
      const link = nav.querySelector('a[aria-current="page"]')
      if (!link) {
        if (placed) {
          setMarker(null)
          placed = false
        }
        return
      }

      const navBox = nav.getBoundingClientRect()
      const linkBox = link.getBoundingClientRect()
      if (!linkBox.width || !navBox.width) return

      active = link
      const x = linkBox.left - navBox.left
      const y = linkBox.top - navBox.top

      setMarker({ x, y, w: linkBox.width, h: linkBox.height, navW: navBox.width })
      if (!placed) {
        placed = true
        window.setTimeout(() => nav.classList.add('is-placed'), PLACE_DELAY)
      }
    }

    /* Batched into a frame: a resize can fire many times in a row and each
       measure forces a synchronous layout. */
    const schedule = () => {
      if (frame) return
      frame = window.requestAnimationFrame(place)
    }

    schedule()
    window.addEventListener('resize', schedule)
    /* Fonts land after first paint and shift the links sideways. */
    if (document.fonts?.ready) document.fonts.ready.then(schedule).catch(() => {})

    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', schedule)
      nav.classList.remove('is-placed')
      if (active) active.blur?.()
    }
  }, [pathname])

  return marker
}