import { useEffect, useState } from 'react'
import { useDark } from '../landing/SectionShell'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion'
import { Heart, Quote } from 'lucide-react'
import roadnetLogo from '../../assets/logo.png'
import LogoTipo from '../LogoTipo'

const SLIDE_MS = 5200

const focalPoint = (slide) => ({
  objectPosition: `${slide?.focalX ?? 50}% ${slide?.focalY ?? 50}%`,
})

export default function AuthPageLayout({
  slides,
  image,
  imageAlt,
  quote,
  quoteAuthor,
  badge,
  children,
  footer,
}) {
  const d = useDark()

  const slidesArr =
    Array.isArray(slides) && slides.length
      ? slides
      : image
        ? [{ img: image, imgAlt: imageAlt, badge, quote, quoteAuthor }]
        : []

  const [idx, setIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    // Clamp when the CMS list shrinks underneath a slide that was selected.
    setIdx((i) => (slidesArr.length ? Math.min(i, slidesArr.length - 1) : 0))
  }, [slidesArr.length])

  useEffect(() => {
    if (slidesArr.length < 2 || paused || reducedMotion) return undefined
    const t = setInterval(() => setIdx((i) => (i + 1) % slidesArr.length), SLIDE_MS)
    return () => clearInterval(t)
  }, [slidesArr.length, paused, reducedMotion])

  const active = slidesArr[idx % slidesArr.length]

  return (
    <div
      className={`relative flex min-h-screen w-full max-w-full overflow-x-hidden ${
        d ? 'bg-night-950' : 'bg-white'
      } lg:h-screen lg:overflow-hidden`}
    >
      {/* Left — emotional image panel, edge to edge (desktop) */}
      <div
        className="relative hidden h-full w-full max-w-[46%] shrink-0 overflow-hidden lg:block"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        {slidesArr.map((s, i) => (
          <img
            key={s.img + i}
            src={s.img}
            srcSet={s.srcSet || undefined}
            sizes={s.sizes || undefined}
            alt={s.imgAlt}
            loading={i === 0 ? 'eager' : 'lazy'}
            decoding={i === 0 ? 'sync' : 'async'}
            draggable={false}
            style={focalPoint(s)}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
              i === idx ? `opacity-100 ${reducedMotion ? '' : 'rd-anim-kenburns'}` : 'opacity-0'
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-night-950/95 via-night-950/25 to-night-950/10" />

        {active?.badge && (
          <div className="rd-anim-pop absolute left-7 top-7 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur">
            <Heart className="h-3.5 w-3.5 text-primary" /> {active.badge}
          </div>
        )}

        <div className="absolute bottom-0 left-0 right-0 p-8 lg:p-12">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-primary shadow-lg shadow-primary/25">
            <Quote className="h-5 w-5" fill="currentColor" />
          </span>
          <p
            key={`q-${idx}`}
            className="rd-anim-slide-up mt-5 font-serif text-2xl font-normal leading-snug tracking-tight text-white drop-shadow lg:text-[1.75rem]"
          >
            {active?.quote}
          </p>
          {active?.quoteAuthor && (
            <p
              key={`a-${idx}`}
              className="rd-anim-slide-up mt-4 flex items-center gap-3 text-sm text-white/85"
              style={{ animationDelay: '90ms' }}
            >
              <span className="h-px w-8 bg-white/40" /> {active.quoteAuthor}
            </p>
          )}

          {slidesArr.length > 1 && (
            <div key={`dots-${idx}`} className="rd-anim-fade-in mt-6 flex items-center gap-2">
              {slidesArr.map((s, i) => (
                <button
                  key={s.img + i}
                  type="button"
                  aria-label={`Show slide ${i + 1}`}
                  onClick={() => setIdx(i)}
                  className={`h-1.5 rounded-full transition-all duration-500 ${
                    i === idx ? 'w-7 bg-accent-gradient' : 'w-2.5 bg-white/40 hover:bg-white/70'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right — form panel, edge to edge */}
      <div
        className={`relative flex min-w-0 flex-1 flex-col overflow-x-hidden ${
          d ? 'bg-night-900' : 'bg-white'
        } lg:h-full lg:flex-1`}
      >
        {/* Mobile image strip */}
        {slidesArr.length > 0 && (
          <div
            className="relative h-48 w-full shrink-0 overflow-hidden sm:h-56 lg:hidden"
            onTouchStart={() => setPaused(true)}
            onTouchEnd={() => setPaused(false)}
          >
            {slidesArr.map((s, i) => (
              <img
                key={s.img + i}
                src={s.img}
                srcSet={s.srcSet || undefined}
                sizes={s.sizes || undefined}
                alt={s.imgAlt}
                loading={i === 0 ? 'eager' : 'lazy'}
                decoding={i === 0 ? 'sync' : 'async'}
                draggable={false}
                style={focalPoint(s)}
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
                  i === idx ? 'opacity-100' : 'opacity-0'
                }`}
              />
            ))}
            <div className="absolute inset-0 bg-gradient-to-t from-night-950/90 via-night-950/40 to-transparent" />
            {active?.badge && (
              <span className="rd-anim-pop absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur">
                <Heart className="h-3 w-3 text-primary" /> {active.badge}
              </span>
            )}
            {active?.quote && (
              <p key={`mq-${idx}`} className="rd-anim-slide-up absolute bottom-3 left-4 right-4 font-serif text-base leading-snug text-white">
                {active.quote}
              </p>
            )}
          </div>
        )}

        {/* Form body */}
        <div className="flex min-h-0 flex-1 items-center justify-center px-6 py-6 sm:px-12 lg:px-16 lg:py-8">
          <div className="w-full max-w-md">
            <img src={roadnetLogo} alt="ROAD.rw" className="h-10 w-auto mb-6" />
            {children}
          </div>
        </div>

        {footer && (
          <div className="shrink-0 px-6 pb-8 sm:px-12 lg:px-16 lg:pb-10">{footer}</div>
        )}
      </div>
    </div>
  )
}