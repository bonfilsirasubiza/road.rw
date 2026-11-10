import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { fetchPublicCms } from '../../api/landing'
import { heroSlides, INTERVAL_MS, resolveHeroSlides } from './heroSlides'
import { prefersReducedMotion } from '../motion/dataReveal'

/**
 * The slideshow clock for the landing page.
 *
 * The hero's framed copy and the slideshow behind the hero must show the same
 * slide, or the layers read as two unrelated carousels. One provider owns the
 * index; the hero reads it for its copy and slideshow context, the backdrop
 * reads it for the images behind the hero.
 *
 * Outside a provider the fallback is deliberately inert and paused: a hero
 * rendered without a backdrop should sit still on its first slide rather than
 * animate a copy of the state nothing can observe.
 */
const FALLBACK = {
  slides: heroSlides,
  index: 0,
  paused: true,
  reducedMotion: false,
  setIndex() {},
  setPaused() {},
  go() {},
}

const SlideshowContext = createContext(FALLBACK)

export function useSlideshow() {
  return useContext(SlideshowContext)
}

export function SlideshowProvider({ children }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion)
  const [cms, setCms] = useState(null)

  /* The hero and its backdrop share this one CMS read. `fetchPublicCms` is
     cached for the page lifetime, so this does not add a second network request
     for the FAQ, chatbot and community sections. Until it resolves, the three
     bundled slides render immediately. */
  useEffect(() => {
    let alive = true
    fetchPublicCms()
      .then((payload) => {
        if (alive) setCms(payload)
      })
      .catch(() => {
        // The bundled slides are the complete fallback.
      })
    return () => {
      alive = false
    }
  }, [])

  const slides = useMemo(
    () => resolveHeroSlides(cms?.heroImages, cms?.slides),
    [cms],
  )

  /* Watch the preference rather than reading it once: a visitor who turns on
     reduced motion mid-session should stop the clock on the next slide rather
     than have to reload. */
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (event) => setReducedMotion(event.matches)
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    }
    media.addListener(onChange)
    return () => media.removeListener(onChange)
  }, [])

  const go = useCallback((dir) => {
    setIndex((prev) => (prev + dir + slides.length) % slides.length)
  }, [slides.length])

  useEffect(() => {
    if (paused || reducedMotion || slides.length < 2) return undefined
    const id = setInterval(() => setIndex((prev) => (prev + 1) % slides.length), INTERVAL_MS)
    return () => clearInterval(id)
  }, [paused, reducedMotion, slides.length])

  useEffect(() => {
    if (reducedMotion) setPaused(true)
  }, [reducedMotion])

  /* A shrinking CMS collection must not leave the hero pointing at a slide that
     no longer exists. */
  useEffect(() => {
    setIndex((prev) => (prev < slides.length ? prev : 0))
  }, [slides.length])

  /* The first photograph is the LCP candidate. It is rendered eagerly with
     `fetchpriority="high"` by the backdrop, so it starts loading in the initial
     commit. Injecting a separate <link rel="preload"> here fired after the <img>
     request had already begun, and the browser reported it as an unused preload
     (StrictMode double-invoke and the CMS refresh made it worse). Rely on the
     `<img>` itself instead of a redundant preload tag. */

  const value = {
    slides,
    index,
    paused,
    reducedMotion,
    setIndex,
    setPaused,
    go,
  }

  return <SlideshowContext.Provider value={value}>{children}</SlideshowContext.Provider>
}

/**
 * The transparent slideshow behind the hero.
 *
 * Rendered once, inside the hero, so it paints above the white field
 * (`.rnet-bg` is opaque) but below the hero copy. The photographs now live here
 * and only here — they are clipped to the hero's own height and scroll away with
 * it, so the rest of the page stays clean white instead of sitting under a full
 * viewport photograph on every section.
 *
 * `absolute` (not `fixed`) is deliberate: the hero scrolls off, and the pages
 * below (`/about`, `/how-it-works`, ...) render no hero, so they get the white
 * background with no image at all.
 *
 * The photograph is shown at full strength — no white wash, no desaturation.
 * Copy legibility is carried by a soft text-shadow on the headline and
 * paragraph (see `.rnet-hero-shadow`), with only very light dark scrims at the
 * top and bottom edges rather than a veil over the whole image.
 */
export function PageSlideshowBackdrop() {
  const { slides, index } = useSlideshow()

  return (
    <div className="rnet-page-backdrop pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {slides.map((slide, i) => (
        <img
          key={`page-bg-${slide.id}`}
          src={slide.src}
          srcSet={slide.srcSet}
          sizes={slide.sizes}
          alt={slide.alt}
          aria-hidden={i === index ? undefined : true}
          loading={i === 0 ? 'eager' : 'lazy'}
          decoding="async"
          {...(i === 0 ? { fetchpriority: 'high' } : {})}
          style={
            Number.isFinite(slide.focalPointX) || Number.isFinite(slide.focalPointY)
              ? { objectPosition: `${slide.focalPointX ?? 50}% ${slide.focalPointY ?? 30}%` }
              : undefined
          }
          onError={(event) => {
            event.currentTarget.style.display = 'none'
          }}
          className={`absolute inset-0 h-full w-full object-cover object-[center_30%] saturate-[1.07] contrast-[1.02] transition-opacity duration-[800ms] ease-out ${
            i === index ? 'opacity-100 rnet-kenburns' : 'opacity-0'
          }`}
        />
      ))}
      {/* Photographs run at full strength. The white hero copy is kept legible
          by a dark scrim at the top and bottom edges; the centre stays mostly
          clear so the image still reads. */}
      <div className="absolute inset-0 bg-black/30" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/20 to-black/55" />
    </div>
  )
}
