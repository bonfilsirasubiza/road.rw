/**
 * Single source of truth for the landing page's motion + rose-light look.
 *
 * Everything tunable lives here so the whole experience can be re-graded from one
 * screen: durations, easings, stagger steps, the rose palette, glass alphas and
 * the particle budget per breakpoint. CSS reads the colours through custom
 * properties declared in `src/styles/landing-motion.css`, which imports the same
 * values via `--rnet-*`, so JS and CSS never drift apart.
 *
 * Anything in here is presentation only — no content, copy or branding lives in
 * this file.
 */

/* ------------------------------------------------------------------ *
 * Timing
 * ------------------------------------------------------------------ */
export const TIMING = {
  /** Reveal duration for a standard scroll-triggered entrance. */
  reveal: 720,
  /** Slow, cinematic variant used for large blocks (hero media, footers). */
  revealSlow: 900,
  /** Quick variant for small chips and badges. */
  revealBrisk: 460,
  /** Gap between staggered grid / list children (spec: 80–120ms). */
  stagger: 100,
  /** Extra delay between the hero eyebrow, headline, subtext and buttons. */
  heroStep: 120,
  /** Per-word delay inside the hero headline. */
  heroWord: 55,
  /** How long the intro loader veil stays up before it fades out. */
  intro: 900,
  /**
   * Total time the hero waits after the loader starts clearing, before
   * `.rnet-hero-ready` is added and the headline cascade is allowed to run.
   * Must cover the loader's own exit so the two gestures do not overlap.
   */
  heroStagger: 1180,
  /** Ambient drift period for the decorative wave bands. */
  wave: 26,
  /** Ambient drift period for the glow orbs. */
  orb: 34,
  /** Idle bob applied to decorative icons. */
  float: 6,
}

export const EASE = {
  /** Standard entrance: quick out, long settle. */
  enter: 'cubic-bezier(0.22, 1, 0.36, 1)',
  /** Slight overshoot, used for cards lifting and icons popping. */
  spring: 'cubic-bezier(0.34, 1.46, 0.64, 1)',
  /** Linear, for anything that must not accelerate (waves, marquees). */
  linear: 'linear',
}

/* ------------------------------------------------------------------ *
 * Rose light palette
 * ------------------------------------------------------------------ */
export const COLOR = {
  /** Page headings — near-black with a rose cast. */
  heading: '#4C0519',
  /** Secondary / supporting copy. AA on every glass alpha below. */
  body: '#9A1522',
  /** Quietest copy that still has to be read (labels, meta). */
  muted: '#8C2F4E',
  /** Brand accent for CTAs, underlines, active states. */
  accent: '#B71C2C',
  /** Bright accent, gradients and the scroll bar. */
  accentBright: '#E11D2E',
  /** Soft rose used for heart fills and glow orbs. */
  heart: '#E11D2E',
  heartSoft: '#FB7185',
  heartDeep: '#9A1522',
  /** Translucent white borders on glass. */
  border: 'rgba(255, 255, 255, 0.55)',
}

/**
 * Glass recipe. `fill` sits inside the requested 0.35–0.55 window so the
 * animated background is always clearly visible behind every surface.
 */
export const GLASS = {
  fill: 'rgba(255, 255, 255, 0.45)',
  fillStrong: 'rgba(255, 255, 255, 0.58)',
  fillSoft: 'rgba(255, 255, 255, 0.34)',
  fillHover: 'rgba(255, 255, 255, 0.62)',
  blur: 16,
  blurBar: 20,
  saturate: 1.18,
  /** Soft rose-tinted drop shadow for cards. */
  shadow: '0 18px 46px -22px rgba(76, 5, 25, 0.45)',
  shadowHover: '0 30px 64px -24px rgba(76, 5, 25, 0.55)',
}

/* ------------------------------------------------------------------ *
 * Particles
 * ------------------------------------------------------------------ */

/**
 * The heart field. Three depth layers, drawn into the page-level fixed canvas so
 * every heart sits behind every section down to the footer.
 *
 * Every particle is a HEART. There are no stars, sparkles, dots or blobs in the
 * field any more — an earlier pass mixed in four-point sparkle glyphs and they
 * read as a completely different visual language drifting through the same
 * space, so the field is now hearts and only hearts. `sparkles` is retained as
 * 0 purely so anything still reading the key does not get `undefined`.
 *
 * Sizes are CSS pixels on the widest viewport, capped at 18px in every layer.
 * Large hearts are deliberately not offered: at 46-78px the shapes stopped
 * reading as a drifting field and started competing with the headline.
 *
 * `parallax` is the fraction of the pointer and scroll offset the layer reacts
 * with, which is what sells the depth. Because size barely separates the layers,
 * that fraction carries the separation on its own.
 *
 * Counts are per layer and sum to `heartsTotal`, which is exported so callers
 * and tests can assert the field size without re-adding the layers.
 *
 * `mobile` is the reduced budget used under 600px — see `resolveBudget`.
 */
const HEART_LAYERS = [
  { name: 'back', hearts: 66, size: [8, 13], speed: [5, 10], alpha: [0.1, 0.17], parallax: 0.18, blur: 2.6 },
  { name: 'mid', hearts: 48, size: [8, 15], speed: [8, 15], alpha: [0.12, 0.22], parallax: 0.45, blur: 1.1 },
  { name: 'front', hearts: 36, size: [9, 18], speed: [12, 20], alpha: [0.15, 0.26], parallax: 0.9, blur: 0 },
]

const HEART_LAYERS_MOBILE = [
  { name: 'back', hearts: 40, size: [8, 12], speed: [5, 9], alpha: [0.1, 0.17], parallax: 0.18, blur: 2.2 },
  { name: 'mid', hearts: 24, size: [8, 14], speed: [7, 13], alpha: [0.12, 0.22], parallax: 0.45, blur: 1 },
  { name: 'front', hearts: 16, size: [8, 16], speed: [10, 17], alpha: [0.15, 0.26], parallax: 0.9, blur: 0 },
]

export const PARTICLES = {
  desktop: {
    layers: HEART_LAYERS,
    /** Total hearts at rest, before the scroll surge. 66 + 48 + 36. */
    heartsTotal: HEART_LAYERS.reduce((n, l) => n + l.hearts, 0),
    /**
     * Extra hearts released per layer as the visitor scrolls down, as a
     * multiplier on that layer's resting count (0..1 of the headroom).
     *
     * Scrolling is the strongest available signal that someone is actually
     * reading the page rather than looking at the hero, so the field answers
     * it: the longer you scroll, the more of the field wakes up. Without this
     * the background is a fixed decorative wallpaper whose density never
     * responds to anything.
     *
     * 1.0 means the full allocated headroom is *reachable* at the bottom of the
     * page, so the surge can never exceed the ceiling `SURGE_HEADROOM` set on
     * mount. Desktop allocates 241 (150 + 60% headroom) but the depth bias in
     * `targetCount` holds the front layer back, so 150 at rest rise to ~223.
     */
    scrollSurge: 1,
    /**
     * DEPRECATED and permanently 0. The field is hearts only. Kept as a named
     * zero rather than deleted so the reason survives: sparkle glyphs were tried
     * here and removed because they read as a different visual language drifting
     * through the heart field.
     */
    sparkles: 0,
    /** Hearts thrown per click / tap. All hearts — no sparkle glyphs. */
    burst: 10,
    burstSparkles: 0,
  },
  mobile: {
    layers: HEART_LAYERS_MOBILE,
    /** Total hearts at rest, before the scroll surge. 40 + 24 + 16. */
    heartsTotal: HEART_LAYERS_MOBILE.reduce((n, l) => n + l.hearts, 0),
    scrollSurge: 1,
    sparkles: 0,
    burst: 6,
    burstSparkles: 0,
  },
}

/**
 * Heart silhouettes.
 *
 * The field is built from three parametric hearts rather than one hand-written
 * path, because the request was for hearts whose *shape* animates — a single
 * glyph that merely translates and squashes reads as a sticker. Each variant is
 * still unmistakably a heart; what changes between them is the lobe radius, how
 * deep the top dip is, and how pointed the base is.
 *
 * Built from cubic segments in a 24x24 box so `stamp()` can scale any of them by
 * `size / 24` unchanged.
 */
export const HEART_SHAPES = [
  { id: 'classic', lobe: 5.5, dip: 6.1, waist: 8.5, tip: 21 },
  { id: 'puffy', lobe: 6.6, dip: 5.1, waist: 8.1, tip: 21.4 },
  { id: 'slim', lobe: 4.7, dip: 6.9, waist: 8.9, tip: 21.6 },
]

/**
 * Writes the SVG path data for one parametric heart.
 *
 * Built from four cubic segments: out of the tip, around the right lobe, down
 * into the central dip, and mirrored back up the left side. Every variant shares
 * this exact segment structure, which is what lets `morphTo` interpolate between
 * any two of them — the control points line up index for index.
 */
export function heartPathData({ lobe, dip, waist, tip }) {
  const cx = 12
  const halfLobe = lobe
  const right = cx + halfLobe
  const left = cx - halfLobe
  return [
    /* Tip, then up the right flank to the widest point. */
    `M${cx} ${tip}`,
    `C${right} ${tip - 5.4} ${right} ${waist} ${right} ${waist}`,
    /* Right lobe, over the top and down into the central dip. */
    `C${right} ${waist - halfLobe * 0.62} ${cx + halfLobe * 0.46} ${dip} ${cx} ${dip}`,
    /* Mirrored: left lobe out to the left flank. */
    `C${cx - halfLobe * 0.46} ${dip} ${left} ${waist - halfLobe * 0.62} ${left} ${waist}`,
    /* Back to the tip. Control points mirror the opening segment exactly, so the
       outline leaves and re-enters the tip on the same tangent and the point
       reads as a point rather than a clipped corner. */
    `C${left} ${waist} ${left} ${tip - 5.4} ${cx} ${tip}`,
    'Z',
  ].join(' ')
}

/**
 * Per-particle shape-morph timings.
 *
 * `morphEvery` is seconds between shape changes and `morphSpan` is how long a
 * single change takes. The span is deliberately short relative to the interval:
 * a heart is holding one shape for most of its life and morphs quickly through
 * the change, which is what reads as the shape "turning over" rather than as a
 * slow liquid wobble.
 */
export const HEART_MORPH = {
  morphEvery: [7, 15],
  morphSpan: [0.9, 1.9],
}

/** Viewport width (px) below which the mobile budget applies. */
export const MOBILE_BREAKPOINT = 600

/** Sparkle / heart resting values shared by the canvas painter. */
export const SPARKLE = {
  size: [1.5, 4.5],
  /** Seconds for one full twinkle cycle. */
  twinkle: [1.6, 4.2],
  alpha: [0.25, 0.85],
  /**
   * DEPRECATED. The field is hearts only; nothing reads this any more. Kept so
   * the exported surface does not break, and so the value is documented rather
   * than silently deleted.
   */
  deprecated: true,
}

/** Pointer parallax. Values are normalised (-1..1) then smoothed. */
export const PARALLAX = {
  /** px the deepest layer travels at full pointer deflection. */
  maxShift: 34,
  /** 0..1 lerp factor per frame - low enough to feel like inertia. */
  smoothing: 0.06,
  /**
   * px the deepest layer travels across the whole document, driven by scroll.
   *
   * Deliberately much larger than `maxShift`: the pointer moves a few dozen
   * pixels while a scroll crosses the entire page, so a pointer-sized amplitude
   * would be invisible here. Each layer still scales this by its own `parallax`
   * fraction, which is what keeps the layers separated in depth.
   */
  scrollShift: 96,
  /** Lerp factor for the scroll value. Slower than the pointer for the same
   *  reason the amplitude is larger — it reads as mass, not as a glitch. */
  scrollSmoothing: 0.08,
}

export const LANDING_MOTION = {
  TIMING,
  EASE,
  COLOR,
  GLASS,
  PARTICLES,
  SPARKLE,
  PARALLAX,
  MOBILE_BREAKPOINT,
}

/** Picks the desktop or mobile particle budget for the current viewport. */
export function resolveBudget(width = typeof window === 'undefined' ? 1280 : window.innerWidth) {
  return width < MOBILE_BREAKPOINT ? PARTICLES.mobile : PARTICLES.desktop
}

export default LANDING_MOTION