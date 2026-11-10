import { useState } from 'react'
import { ChevronLeft, ChevronRight, Heart, Sparkles } from 'lucide-react'
import { SLOTS } from '../../config/images'
import SmartImage from '../ui/SmartImage'
import useInterval from '../../hooks/useInterval'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion'
import { discoverCopy, fill } from '../../content/discoverCopy'

const AUTOPLAY_MS = 5000
const SLIDE_W = 1200
const SLIDE_H = 515 // 21:9, the wide frame the hero text sits on

/**
 * C1 — auto-playing hero carousel over the curated photo slots. Pauses on
 * hover and focus, respects reduced motion (static first frame, no slides),
 * and always leaves prev/next and dot navigation available.
 */
export default function HeroCarousel({ matchCount = 0, likeStatus = null, onExplore }) {
  const slides = SLOTS.hero
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduced = usePrefersReducedMotion()

  const delay = reduced || paused ? null : AUTOPLAY_MS

  useInterval(() => {
    setIndex((current) => (current + 1) % slides.length)
  }, delay)

  const go = (next) => setIndex(((next % slides.length) + slides.length) % slides.length)

  const hero = discoverCopy.hero
  const chip = matchCount > 0 ? fill(hero.matchChip, { count: matchCount }) : hero.matchChipEmpty

  const likeLabel = likeStatus
    ? likeStatus.unlimited
      ? 'Unlimited likes'
      : `${likeStatus.remaining ?? 0} free likes`
    : ''

  const transition = reduced ? '' : 'transition-opacity duration-500 ease-portal'
  const focusRing =
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent'

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured community photos"
      className="relative overflow-hidden rounded-3xl bg-portal-surface shadow-portal-md ring-1 ring-portal-line"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="relative h-[180px] sm:h-[210px] lg:h-[230px]">
        {slides.map((slide, idx) => (
          <div
            key={slide.id}
            className={`absolute inset-0 ${transition} ${
              idx === index ? 'opacity-100' : 'opacity-0'
            }`}
            aria-hidden={idx !== index}
          >
            <SmartImage
              id={slide.id}
              fallbackId={slide.fallbackId}
              alt={slide.alt}
              w={SLIDE_W}
              h={SLIDE_H}
              eager={idx === 0}
              className="h-full w-full"
              imgClassName="object-cover"
            />
          </div>
        ))}

        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/10"
          aria-hidden="true"
        />

        {likeStatus && (
          <div
            title={
              likeStatus.unlimited
                ? 'Unlimited likes this month'
                : `Like budget — ${likeStatus.price ?? 0} RWF per like after your free quota`
            }
            className="absolute right-4 top-4 z-10 inline-flex items-center gap-2 rounded-full bg-black/35 px-3.5 py-1.5 text-white ring-1 ring-white/20 backdrop-blur"
          >
            <Heart className="h-3.5 w-3.5 fill-rose-400 text-rose-400" aria-hidden="true" />
            <span className="text-xs font-bold">{likeLabel}</span>
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 z-10 p-4 sm:p-5">
          <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white ring-1 ring-white/25 backdrop-blur sm:text-[11px]">
            {chip}
          </span>
          <h1 className="mt-2 max-w-2xl text-xl font-extrabold tracking-tight text-white drop-shadow-sm sm:text-2xl">
            {hero.title}
          </h1>
          <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-white/90 sm:text-sm">
            {hero.subtitle}
          </p>
          <button
            type="button"
            onClick={onExplore}
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-portal-accent px-5 py-2 text-sm font-semibold text-white shadow-portal-glow transition hover:bg-portal-accent-600"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {hero.cta}
          </button>
        </div>

        <button
          type="button"
          onClick={() => go(index - 1)}
          aria-label="Previous image"
          className={`absolute left-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur transition hover:bg-white/35 ${focusRing}`}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => go(index + 1)}
          aria-label="Next image"
          className={`absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur transition hover:bg-white/35 ${focusRing}`}
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <div
          className="absolute bottom-4 right-5 z-10 flex items-center gap-1.5"
          role="tablist"
          aria-label="Choose image"
        >
          {slides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={idx === index}
              aria-label={`Image ${idx + 1} of ${slides.length}`}
              onClick={() => go(idx)}
              className={`h-1.5 rounded-full transition-all ${
                idx === index ? 'w-5 bg-white' : 'w-1.5 bg-white/60 hover:bg-white/80'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  )
}