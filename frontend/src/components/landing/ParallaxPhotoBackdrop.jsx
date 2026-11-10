/**
 * Parallax photo backdrop for the landing page.
 *
 * The existing BrandBackdrop is drawn from SVG so it stays crisp and costs no
 * request. This layer adds photographic depth behind it: real city imagery,
 * heavily dimmed and blurred, drifting against the scroll so the page reads as
 * having depth rather than sitting on flat colour.
 *
 * Why dimmed this far: content sits directly on top of this. Anything brighter
 * competes with the text, and the brand washes in BrandBackdrop are tuned for a
 * dark base.
 *
 * Reduced-motion and missing-image cases both degrade to no layer at all rather
 * than to a broken image.
 */
import { useEffect, useState } from 'react'
import useLandingData from './useLandingData'
import { useTheme } from '../../theme/ThemeContext'

/**
 * Love-themed plates.
 *
 * Every image is a local asset already in /assets/images and is chosen because
 * its subject is relational — joined hands, a couple, a bride — rather than
 * generic cityscape. The brief for this backdrop is love, so a skyline would be
 * off-message even though BrandBackdrop already draws roads.
 *
 * Rotates so the backdrop is not always the same photograph.
 */
const PLATES = [
  {
    src: '/assets/images/1494774157365-9e04c6720e47.jpg',
    alt: '',
    position: 'center 40%',
  },
  {
    src: '/assets/images/1529333166437-7750a6dd5a70.jpg',
    alt: '',
    position: 'center 30%',
  },
  {
    src: '/assets/images/1529634597503-139d3726fed5.jpg',
    alt: '',
    position: 'center 55%',
  },
  {
    src: '/assets/images/1519741497674-611481863552.jpg',
    alt: '',
    position: 'center 35%',
  },
]

export default function ParallaxPhotoBackdrop() {
  const { settings } = useLandingData()
  const [plate, setPlate] = useState(0)
  const { theme } = useTheme()

  // An admin-supplied plate wins; otherwise pick one per session so returning
  // visitors are not always shown the same city.
  const adminPlate = settings?.['landing.backgroundImageUrl']

  useEffect(() => {
    if (adminPlate) return undefined
    const pick = Math.floor(Math.random() * PLATES.length)
    setPlate(pick)
    return undefined
  }, [adminPlate])

  const src = adminPlate || PLATES[plate].src
  const position = adminPlate ? 'center' : PLATES[plate].position
  const isDark = theme === 'dark'
  if (!isDark) return null

  return (
    <div className="rd-par-bg" aria-hidden="true">
      {/* Two layers moving at different rates. The single shared --rd-par
          variable is written by useScrollParallax() in Landing.jsx; each layer
          reads it with its own amplitude via --rd-par-amp, so no extra scroll
          listeners are needed. */}
      <div
        className="rd-parallax absolute inset-[-14%]"
        style={{ '--rd-par-amp': '70px' }}
      >
        <img
          key={src}
          src={src}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          onError={(e) => { e.currentTarget.style.display = 'none' }}
          className="h-full w-full object-cover"
          style={{ objectPosition: position }}
        />
      </div>

      {/* Scrims.
          Deliberately light: the glass surfaces sit on top of this and need to
          see something, so the old near-opaque white wash is gone. What remains
          is a soft white lift for the light theme and a near-black one for dark,
          both pulled toward the brand red so the photograph reads warm instead of
          clinical. Body copy legibility is now carried by the glass blur, not by
          hiding the image. */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/62 via-white/48 to-white/68 dark:from-night-950/72 dark:via-night-950/58 dark:to-night-950/76" />
      {/* Brand-red tint, low opacity, to bind the photo to the palette. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_28%,rgba(217, 38, 56,0.14),transparent_65%)]" />
      {/* Vignette to stop the plate edges competing with the centre column. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_38%,transparent_38%,rgba(13,5,7,0.28)_100%)]" />
    </div>
  )
}