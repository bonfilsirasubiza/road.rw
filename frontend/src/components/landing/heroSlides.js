/**
 * Landing hero slides.
 *
 * Exactly three photographs ship with the app, all self-hosted and compressed.
 * They are the fallback when the public CMS is unreachable; when it responds,
 * `resolveHeroSlides` replaces them with the up-to-three active images managed
 * by a SuperAdmin and pairs each one with the published slide copy.
 *
 * Copy travels with the image so the headline, paragraph and call to action
 * always crossfade as one unit. `headline` keeps a `/` where the accent line
 * starts; the words after it are rendered in the brand red.
 */
export const HERO_IMAGE_LIMIT = 3
export const INTERVAL_MS = 4000

const RESPONSIVE_WIDTHS = [800, 1200, 1600]

function responsiveSrcSet(path) {
  if (!/^\/assets\/images\/.+\.jpe?g$/i.test(path)) return undefined
  return RESPONSIVE_WIDTHS.map((width) => {
    const variant = width === 1600 ? path : path.replace(/\.jpe?g$/i, `-${width}.jpg`)
    return `${variant} ${width}w`
  }).join(', ')
}

function heroImage(path, alt, caption, sourceAlt) {
  return {
    src: path,
    srcSet: responsiveSrcSet(path),
    sizes: '100vw',
    alt: alt || sourceAlt,
    caption,
    focalPointX: 50,
    focalPointY: 30,
  }
}

const fallbackSlides = [
  {
    id: 'welcome',
    name: 'Welcome',
    ...heroImage(
      '/assets/images/1529156069898-49953e39b3ac.jpg',
      'A diverse group of friends laughing together outdoors in warm light',
      'Real people, real moments',
    ),
    headline: 'Meet ROAD.rw: / a more human way to connect',
    text: 'A place to find friendship, companionship or love, with real people who are looking for the same thing you are.',
    button: 'See how it works',
    ctaTo: '/how-it-works',
  },
  {
    id: 'audience',
    name: "Who it's for",
    ...heroImage(
      '/assets/images/1543269865-cbf427effbad.jpg',
      'Friends sharing a warm embrace outdoors',
      'Connect beyond your usual circles',
    ),
    headline: 'Made for people / who want more than a swipe',
    text: 'Whether you want a friend, a partner or someone to share new experiences with, you can say so honestly and be matched on what matters to you.',
    button: 'Find your people',
    ctaTo: '/register',
  },
  {
    id: 'verified',
    name: 'Real people',
    ...heroImage(
      '/assets/images/1531545514256-b1400bc00f31.jpg',
      'People meeting and talking together in a bright city',
      'Find your people wherever you are',
    ),
    headline: 'Every profile / is identity-checked',
    text: 'You can only message verified members, so your first hello goes to a real person.',
    button: 'Meet verified people',
    ctaTo: '/discover',
  },
]

export const heroSlides = fallbackSlides

function validImage(row) {
  return row && typeof row.imagePath === 'string' && row.imagePath.trim()
}

function validCopy(row) {
  return row && typeof row.title === 'string' && row.title.trim()
}

/**
 * Builds the displayed slides from the public CMS payload.
 *
 * The public API already filters inactive/deleted rows and orders them by
 * display order, but the cap is enforced here too: even a malformed payload can
 * never make the hero render a fourth image. Empty or unreachable CMS data
 * leaves the three bundled slides in place.
 */
export function resolveHeroSlides(heroImages, copySlides) {
  const images = (Array.isArray(heroImages) ? heroImages : [])
    .filter(validImage)
    .slice(0, HERO_IMAGE_LIMIT)
  const copies = (Array.isArray(copySlides) ? copySlides : []).filter(validCopy)
  const rows = images.length ? images : fallbackSlides

  return rows.slice(0, HERO_IMAGE_LIMIT).map((row, index) => {
    const fallback = fallbackSlides[index] || fallbackSlides[0]
    const copy = copies[index]
    const imagePath = images.length ? row.imagePath.trim() : row.src
    const focalPointX = Number(row.focalPointX)
    const focalPointY = Number(row.focalPointY)

    return {
      ...fallback,
      id: images.length ? `cms-hero-${row.id ?? index}` : fallback.id,
      name: (images.length && row.caption) || fallback.name,
      src: imagePath,
      srcSet: images.length ? responsiveSrcSet(imagePath) : fallback.srcSet,
      alt: (images.length && row.alt) || fallback.alt,
      focalPointX: Number.isFinite(focalPointX) ? focalPointX : fallback.focalPointX,
      focalPointY: Number.isFinite(focalPointY) ? focalPointY : fallback.focalPointY,
      headline: copy ? copy.title.trim() : fallback.headline,
      text: copy?.subtitle?.trim() || fallback.text,
      button: fallback.button,
      ctaTo: fallback.ctaTo,
    }
  })
}
