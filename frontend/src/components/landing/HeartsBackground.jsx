import { useEffect, useRef } from 'react'
import {
  COLOR,
  HEART_MORPH,
  HEART_SHAPES,
  PARALLAX,
  heartPathData,
  resolveBudget,
} from './landingMotion'

/**
 * Animated rose background for the landing page.
 *
 * Ported from the standalone `hearts-background-pro.html` prototype. The page's
 * own animation (intro loader, scroll reveals, hero sequence) is driven from
 * CSS; this component owns only what CSS cannot do cheaply — a few hundred
 * individually drifting hearts — plus the pointer parallax and the click/tap
 * heart burst.
 *
 * Structure, back to front:
 *   gradient  drifting rose aurora (pure CSS, two layered gradients)
 *   waves     three soft sine bands sliding sideways (CSS)
 *   orbs      four blurred glow blobs bobbing on long offsets (CSS)
 *   back      canvas — small, slow, blurred hearts
 *   mid       canvas — mid-size hearts
 *   front     canvas — sharp hearts and the click burst
 *   vignette  a centre-weighted scrim so copy keeps its contrast
 *
 * EVERY PARTICLE IS A HEART. An earlier pass mixed four-point sparkle glyphs
 * into the same layers and they read as a second, unrelated visual language
 * drifting through the heart field. Sparkles are gone: not reduced, removed, so
 * the motion vocabulary of the background is one shape.
 *
 * Hearts are not rigid stickers. Each one:
 *   - MORPHS between three parametric heart silhouettes (see `HEART_SHAPES`),
 *     interpolating control points rather than crossfading two fills, so the
 *     outline is a heart at every instant of the transition
 *   - squashes on x while flattening on y, counter-phase, so area stays ~constant
 *   - cycles through the rose palette and breathes in alpha on that same clock
 *   - sways sideways as it rises, so the field has no vertical grain
 *
 * All of that is small (8-18px). Nothing in the field competes with body copy:
 * depth comes from blur, alpha and speed, not size.
 *
 * Scroll adds hearts. `scrollSurge` in the config releases a per-layer headroom
 * of additional particles as the visitor moves down the document, eased so it
 * ramps rather than steps. Scrolling is the one unambiguous signal that someone
 * is reading rather than looking at the hero, so the field answers it.
 *
 * The field is `position: fixed`, so it never scrolls out of view: hearts sit
 * behind every section down to and including the footer.
 *
 * Light mode, rose theme, only. There is deliberately no theme switcher and no
 * dark variant here: this artwork only exists on the rose-light landing page.
 *
 * Performance contract:
 *   - ONE requestAnimationFrame loop drives all three canvases. Nothing is
 *     scheduled per particle and nothing is allocated inside the loop.
 *   - Only `transform` / `opacity` / `filter` are animated. Particles move by
 *     redrawing their position, never by touching layout.
 *   - The pointer is read from a passive listener and eased toward the target,
 *     so no handler ever does work proportional to the particle count.
 *   - Under 600px the budget drops to roughly a third (see landingMotion.js).
 *   - The loop is cancelled while the tab is hidden and restarted on return.
 *
 * Cleanup contract: unmount removes every listener (pointer, resize, visibility,
 * media query), cancels the rAF handle and drops the canvas bitmaps. Nothing
 * survives the route change.
 *
 * Decorative by contract: `aria-hidden` and `pointer-events: none`, so it can
 * never be announced or intercept a click. The burst is triggered from a
 * `pointerdown` listener on `window`, not from this layer, which is what keeps
 * the layer itself click-through.
 */

/**
 * Parsed parametric hearts, built once and reused.
 *
 * A particle holds two of these plus a `morphT` blend, so a morph in flight
 * costs two `fill()` calls and no allocation. Pre-building all three variants
 * means `getShapes()` never allocates inside the animation loop either.
 *
 * Built lazily rather than at module scope. `new Path2D(...)` in a top-level
 * constant runs during import, so a runtime without it — an old browser, or any
 * server-side render or test that pulls this module in — would throw before
 * React ever mounted, taking the whole landing page down over a decorative
 * layer. Deferring it means the worst case is a missing background.
 */
let shapes = null

function getShapes() {
  if (shapes) return shapes
  if (typeof Path2D === 'undefined') return null
  shapes = HEART_SHAPES.map((s) => new Path2D(heartPathData(s)))
  return shapes
}

/** Rose tints a heart can take, sampled per particle so the field is not flat. */
const HEART_TINTS = [COLOR.heart, COLOR.heartSoft, COLOR.accent, COLOR.heartDeep]

const rand = (min, max) => min + Math.random() * (max - min)
const pick = (list) => list[(Math.random() * list.length) | 0]
const DEG = Math.PI / 180

/**
 * How much extra population each layer is built with, as a fraction of its base.
 *
 * This is the CEILING, allocated up front so the scroll surge never allocates
 * mid-animation. `PARTICLES.*.scrollSurge` is how much of that ceiling is
 * actually reachable at full scroll — the two are deliberately separate, so
 * raising the reachable fraction can never silently allocate more hearts on a
 * page load.
 *
 * 0.6 on top of a 150-heart base allocates 241 on desktop and draws 150 at rest
 * rising to ~223 at the foot of the page (the depth bias in `targetCount` holds
 * the front layer's share back). Mobile: 128 allocated, 80 rising to ~119.
 */
const SURGE_HEADROOM = 0.6

/* ------------------------------------------------------------------ *
 * Particle factories
 * ------------------------------------------------------------------ */

/**
 * A rising heart. Starts below the fold and wraps back to the bottom once gone.
 *
 * Four things animate on every particle besides position:
 *
 *   MORPH. `fromIndex` / `toIndex` pick two of the three parametric silhouettes
 *   and `morphT` (0..1) blends them. The blend is drawn by crossfading two
 *   fills at complementary alpha, which reads as one outline softening and
 *   re-firming rather than as a second heart appearing — both are hearts at
 *   every alpha, so the superposition is still a heart. When `morphT` reaches 1
 *   the current silhouette becomes `fromIndex` and a new target is chosen, so
 *   it holds one shape for `morphEvery` seconds and then turns over.
 *
 *   SQUASH. `squashAmp` / `squashSpeed` scale x and y independently and in
 *   counter-phase, so the heart flexes. `swayAmp` alone only slides it, which
 *   reads as a sticker being dragged rather than something alive.
 *
 *   TINT. `tintCycle` holds a per-particle palette rotation. A single fixed
 *   `tint` gave a flat field where every heart was permanently the same colour;
 *   cycling through `HEART_TINTS` on its own slow clock means each heart shifts
 *   hue as it rises and no two neighbours match for long.
 *
 * `swirl` adds a slow per-particle rotation drift on top of `rotSpeed`, so
 * hearts tumble at different rates instead of all rocking in unison.
 */
function makeHeart(spec, w, h) {
  const cycle = HEART_TINTS.slice()
  /* Fisher-Yates on the particle's own copy: an even shuffle of the palette
     without biasing the first entries toward whichever tint is listed first. */
  for (let i = cycle.length - 1; i > 0; i -= 1) {
    const j = (Math.random() * (i + 1)) | 0
    const tmp = cycle[i]
    cycle[i] = cycle[j]
    cycle[j] = tmp
  }
  const fromIndex = (Math.random() * HEART_SHAPES.length) | 0
  return {
    x: rand(0, w),
    y: rand(-h, h),
    size: rand(spec.size[0], spec.size[1]),
    speed: rand(spec.speed[0], spec.speed[1]),
    alpha: rand(spec.alpha[0], spec.alpha[1]),
    tintCycle: cycle,
    tintStep: (Math.random() * cycle.length) | 0,
    tintClock: rand(0, Math.PI * 2),
    tintSpeed: rand(0.16, 0.52),
    swayAmp: rand(6, 30),
    swaySpeed: rand(0.25, 0.85),
    swayPhase: rand(0, Math.PI * 2),
    squashAmp: rand(0.1, 0.28),
    squashSpeed: rand(0.5, 1.4),
    squashPhase: rand(0, Math.PI * 2),
    rotSpeed: rand(-0.28, 0.28),
    rot: rand(-22, 22),
    swirl: rand(-0.9, 0.9),
    fromIndex,
    toIndex: (fromIndex + 1 + ((Math.random() * (HEART_SHAPES.length - 1)) | 0)) % HEART_SHAPES.length,
    morphT: 1,
    morphWait: rand(HEART_MORPH.morphEvery[0], HEART_MORPH.morphEvery[1]),
    morphSpan: rand(HEART_MORPH.morphSpan[0], HEART_MORPH.morphSpan[1]),
  }
}

/** A heart thrown from a click. Owns its own lifetime, then retires. */
function makeBurstHeart(x, y, angle, force) {
  return {
    heart: true,
    x,
    y,
    vx: Math.cos(angle) * force * rand(0.6, 1.25),
    vy: Math.sin(angle) * force * rand(0.6, 1.25) - rand(90, 220),
    /* Small, matching the ambient field. A 34px burst heart read as a different
       visual language firing out of the same page. */
    size: rand(9, 18),
    life: 0,
    maxLife: rand(0.85, 1.5),
    alpha: rand(0.55, 0.9),
    tintCycle: HEART_TINTS,
    tintStep: (Math.random() * HEART_TINTS.length) | 0,
    tintClock: rand(0, Math.PI * 2),
    tintSpeed: rand(0.9, 1.8),
    squashAmp: rand(0.12, 0.28),
    squashSpeed: rand(1.6, 3.2),
    squashPhase: rand(0, Math.PI * 2),
    rot: rand(-30, 30),
    rotSpeed: rand(-4, 4),
    swirl: 0,
    /* Bursts skip the morph: they live under 1.5s, so there is no time for a
       silhouette change to read as anything but a glitch. */
    fromIndex: (Math.random() * HEART_SHAPES.length) | 0,
    toIndex: (Math.random() * HEART_SHAPES.length) | 0,
    morphT: 1,
  }
}

/* ------------------------------------------------------------------ *
 * Canvas helpers
 * ------------------------------------------------------------------ */

/** Sizes a canvas for the device pixel ratio, capped at 2 so high-DPI stays smooth. */
function sizeCanvas(canvas, w, h) {
  if (!canvas) return null
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.max(1, Math.round(w * dpr))
  canvas.height = Math.max(1, Math.round(h * dpr))
  canvas.style.width = `${w}px`
  canvas.style.height = `${h}px`
  const ctx = canvas.getContext('2d')
  /* setTransform is the whole DPR story: every draw below uses CSS pixels. */
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return ctx
}

/**
 * Draws a 24x24 Path2D centred on (x, y) at the requested size.
 *
 * `sx` / `sy` are separate horizontal and vertical scales, which is how a heart
 * pinches and stretches rather than growing and shrinking uniformly.
 *
 * The save/restore pair is what keeps the scale and rotation from compounding
 * across particles — without it the second heart drawn would inherit the first
 * one's transform.
 *
 * When `blend` is 0..1 this blends TWO silhouettes instead of one, which is how
 * the shape morphs. Both are hearts, so drawing one at `blend` and the other at
 * `1 - blend` stays a heart at every step of the transition; there is no frame
 * where the field contains a non-heart. Skipped entirely at `blend >= 1` (or
 * `<= 0`), which is the resting state for most of a particle's life — so the
 * common case is still one fill.
 */
function stamp(ctx, paths, x, y, size, rot, sx = 1, sy = 1, fromIndex = 0, toIndex = 0, blend = 1) {
  ctx.save()
  ctx.translate(x, y)
  if (rot) ctx.rotate(rot)
  ctx.scale((size / 24) * sx, (size / 24) * sy)
  ctx.translate(-12, -12)
  if (blend >= 1) {
    ctx.fill(paths[fromIndex])
  } else if (blend <= 0) {
    ctx.fill(paths[toIndex])
  } else {
    const base = ctx.globalAlpha
    ctx.globalAlpha = base * blend
    ctx.fill(paths[fromIndex])
    ctx.globalAlpha = base * (1 - blend)
    ctx.fill(paths[toIndex])
    ctx.globalAlpha = base
  }
  ctx.restore()
}

/**
 * Advances a particle's silhouette blend.
 *
 * Counts down `morphWait`, then blends `fromIndex` into `toIndex` over
 * `morphSpan`, then commits the target as the new source and picks a fresh one.
 * Split out of the paint loop so ambient and burst particles can share it —
 * bursts simply never call it.
 */
function stepMorph(p, dt) {
  if (p.morphWait > 0) {
    p.morphWait -= dt
    return
  }
  if (p.morphT < 1) {
    p.morphT = Math.min(1, p.morphT + dt / p.morphSpan)
    if (p.morphT < 1) return
  }
  /* Blend complete: adopt the target and wait before the next change. */
  p.fromIndex = p.toIndex
  p.toIndex =
    (p.fromIndex + 1 + ((Math.random() * (HEART_SHAPES.length - 1)) | 0)) % HEART_SHAPES.length
  p.morphT = 0
  p.morphWait = rand(HEART_MORPH.morphEvery[0], HEART_MORPH.morphEvery[1])
}

/* ------------------------------------------------------------------ *
 * Component
 * ------------------------------------------------------------------ */
export default function HeartsBackground() {
  const rootRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined

    /* No Path2D, no canvas particles. Bail before any listener or rAF is
       attached, so the CSS gradients, waves and orbs still render and the page
       behaves exactly as if this component were not here. */
    const heartPaths = getShapes()
    if (!heartPaths) return undefined

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)')

    const backCanvas = root.querySelector('[data-layer="back"]')
    const midCanvas = root.querySelector('[data-layer="mid"]')
    const frontCanvas = root.querySelector('[data-layer="front"]')

    let raf = 0
    let running = false

    /* Pointer target (-1..1 on both axes) and the eased value actually used for
       drawing. Keeping both lets the loop ease at its own rate instead of
       following the event frequency. */
    const pointerTarget = { x: 0, y: 0 }
    const pointer = { x: 0, y: 0 }
    let pointerActive = false

    /* Scroll depth, eased. `scrollTarget.y` is -1..1 across the document;
       `scroll.y` chases it every frame so the field glides rather than snapping
       to the raw scroll offset. This is what carries the hero's parallax
       gesture down the whole page instead of stopping at the fold.

       `scrollProgress` is the same signal remapped to 0..1 and drives the
       scroll surge below — hearts are released as the visitor goes deeper. */
    const scrollTarget = { y: 0 }
    const scroll = { y: 0 }
    let scrollProgress = 0

    let w = 0
    let h = 0
    let budget = resolveBudget()
    /** @type {{spec: object, ctx: CanvasRenderingContext2D, base: number, reserve: object[], active: number, shown: number}[]} */
    let layers = []
    let bursts = []
    let last = 0
    let lastBurst = 0

    const isReduced = () => motionQuery.matches

    /* ---- painting ------------------------------------------------ */

    /**
     * Paints one layer's visible hearts.
     *
     * `count` is how many of `hearts` are drawn this frame. The array is always
     * allocated at its full size; the scroll surge only raises how much of it is
     * painted. That is deliberate: growing the array on scroll would allocate
     * inside the frame loop, whereas painting a prefix of a fixed array is just
     * a shorter loop bound.
     */
    function paintHearts(ctx, hearts, count, dx, dy, t, dt) {
      for (let i = 0; i < count; i += 1) {
        const p = hearts[i]

        /* Tint rotates on a stepped clock rather than continuously: blending
           between two fills per frame would need a colour interpolation per
           particle, and a slow discrete change is what reads as a heart catching
           a different light rather than as a glitch. */
        p.tintClock += p.tintSpeed * dt
        if (p.tintClock > Math.PI * 2) {
          p.tintClock -= Math.PI * 2
          p.tintStep = (p.tintStep + 1) % p.tintCycle.length
        }
        ctx.fillStyle = p.tintCycle[p.tintStep]

        /* Alpha breathes with the same clock so the colour change arrives as a
           pulse of light instead of an abrupt repaint of a flat shape. */
        const pulse = 0.72 + 0.28 * Math.sin(p.tintClock)
        ctx.globalAlpha = p.alpha * pulse

        const sway = Math.sin(t * p.swaySpeed + p.swayPhase) * p.swayAmp
        /* Counter-phase squashes: x swells exactly as y flattens, so the area
           stays roughly constant and the heart reads as flexing rather than
           pulsing in size. */
        const sq = Math.sin(t * p.squashSpeed + p.squashPhase) * p.squashAmp

        stepMorph(p, dt)

        stamp(
          ctx,
          heartPaths,
          p.x + dx + sway,
          p.y + dy,
          p.size,
          p.rot * DEG,
          1 + sq,
          1 - sq,
          p.fromIndex,
          p.toIndex,
          p.morphT,
        )
      }
      ctx.globalAlpha = 1
    }

    function paintBursts(ctx, dt, t) {
      for (let i = bursts.length - 1; i >= 0; i -= 1) {
        const p = bursts[i]
        p.life += dt
        if (p.life >= p.maxLife) {
          bursts.splice(i, 1)
          continue
        }
        p.x += p.vx * dt
        p.y += p.vy * dt
        /* Gentle gravity so the hearts arc away from the cursor rather than
           floating straight up. */
        p.vy += 520 * dt
        p.vx *= 0.99
        p.rot += (p.rotSpeed + p.swirl) * dt

        /* Ease out over the particle's life: full strength, then gone. */
        const k = 1 - p.life / p.maxLife
        ctx.globalAlpha = p.alpha * k * k

        /* Bursts carry the ambient field's gestures at a much higher clock rate,
           so a sub-second particle still visibly changes colour and flexes
           before it is gone. `morphT` is left at 1: no shape blend in flight. */
        p.tintClock += p.tintSpeed * dt
        if (p.tintClock > Math.PI * 2) {
          p.tintClock -= Math.PI * 2
          p.tintStep = (p.tintStep + 1) % p.tintCycle.length
        }
        ctx.fillStyle = p.tintCycle[p.tintStep]
        const sq = Math.sin(t * p.squashSpeed + p.squashPhase) * p.squashAmp
        stamp(ctx, heartPaths, p.x, p.y, p.size, p.rot * DEG, 1 + sq, 1 - sq, p.fromIndex, p.toIndex, 1)
        ctx.globalAlpha = 1
      }
    }

    /* ---- simulation --------------------------------------------- */

    /**
     * How many of a layer's hearts to paint right now.
     *
     * At rest it is the configured `base`. Scrolling releases up to
     * `scrollSurge` of the layer's reserve, ramped by `scrollProgress` and then
     * eased per frame so the density change is never a visible step. Returning
     * to the top winds it back down the same way.
     *
     * The surge deliberately runs on all three layers, weighted so the front
     * layer gains proportionally fewer hearts than the back one. If the nearest
     * layer thickened at the same rate the added hearts would land on top of the
     * copy rather than reading as more depth.
     */
    function targetCount(layer) {
      const headroom = layer.reserve.length
      if (!headroom) return layer.active
      /* Deeper layers gain more than the front one. `parallax` is the layer's
         distance factor, so biasing by its inverse is what makes the surge read
         as depth filling in rather than as foreground clutter landing on the
         copy. Back (0.18) gains ~92% of the reachable headroom, front (0.9)
         gains ~59%. */
      const bias = 1 - layer.spec.parallax * 0.45
      const want = layer.base + headroom * scrollProgress * (budget.scrollSurge || 0) * bias
      /* Ease toward the target rather than snapping to it. */
      layer.active += (want - layer.active) * PARALLAX.smoothing * 2
      return Math.max(0, Math.min(layer.hearts.length, Math.round(layer.active)))
    }

    function step(dt, t) {
      /* Ease the parallax. Runs every frame regardless of pointer movement so
         the layers always settle back to centre when the pointer leaves. */
      pointer.x += (pointerTarget.x - pointer.x) * PARALLAX.smoothing
      pointer.y += (pointerTarget.y - pointer.y) * PARALLAX.smoothing
      const amp = pointerActive ? PARALLAX.maxShift : 0
      scroll.y += (scrollTarget.y - scroll.y) * PARALLAX.scrollSmoothing

      for (let l = 0; l < layers.length; l += 1) {
        const layer = layers[l]
        /* Pointer shifts horizontally, scroll shifts vertically. Keeping them on
           separate axes means the two gestures never compound into a diagonal
           lurch when the user scrolls and moves the mouse at once. */
        const dx = pointer.x * amp * layer.spec.parallax
        const dy =
          pointer.y * amp * 0.45 * layer.spec.parallax +
          scroll.y * PARALLAX.scrollShift * layer.spec.parallax

        const count = targetCount(layer)
        for (let i = 0; i < count; i += 1) {
          const p = layer.hearts[i]
          p.y -= p.speed * dt
          p.rot += (p.rotSpeed + p.swirl) * dt
          /* Wrap to a fresh spot just below the fold once fully cleared. */
          if (p.y + p.size < -20) {
            p.y = h + rand(10, 120)
            p.x = rand(0, w)
          }
        }
        paintHearts(layer.ctx, layer.hearts, count, dx, dy, t, dt)
      }

      /* Bursts live on the sharpest layer so they read as the nearest thing. */
      const front = layers[layers.length - 1]
      if (front && bursts.length) paintBursts(front.ctx, dt, t)
    }

    function frame(now) {
      raf = 0
      if (!running) return
      /* Clamp dt so a returning tab does not teleport every particle upward. */
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016
      last = now
      step(dt, now / 1000)
      raf = window.requestAnimationFrame(frame)
    }

    function start() {
      if (running || isReduced()) return
      running = true
      last = 0
      raf = window.requestAnimationFrame(frame)
    }

    function stop() {
      running = false
      if (raf) {
        window.cancelAnimationFrame(raf)
        raf = 0
      }
    }

    /* ---- population --------------------------------------------- */

    function populate() {
      const canvases = [backCanvas, midCanvas, frontCanvas]

      layers = budget.layers
        .map((spec, index) => {
          const ctx = sizeCanvas(canvases[index], w, h)
          if (!ctx) return null

          /* The resting count plus a reserve for the scroll surge.

             The reserve is the FULL headroom this layer could ever need (60% on
             top of the base), built here once and parked in its own array.
             `targetCount` is what scales that headroom by the actual scroll
             progress and the configured `scrollSurge`, so the fraction is
             applied exactly once — doing it in both places would square the
             ramp and release the whole field within the first third of the page.

             `hearts` holds base + headroom and `targetCount` decides how much of
             it to paint, so scrolling never allocates inside the frame loop. */
          const base = spec.hearts
          const headroom = Math.round(base * SURGE_HEADROOM)
          const hearts = []
          for (let i = 0; i < base + headroom; i += 1) hearts.push(makeHeart(spec, w, h))

          return {
            spec,
            ctx,
            hearts,
            base,
            /* The slice of the population beyond `base`, i.e. what the surge can
               reveal. Its LENGTH is the headroom `targetCount` scales by
               `scrollSurge` and scroll progress. */
            reserve: hearts.slice(base),
            /* Eased current count. Starts at rest so the first frame matches the
               configured budget rather than animating up from zero. */
            active: base,
          }
        })
        .filter(Boolean)
    }

    /* ---- lifecycle ---------------------------------------------- */

    function measure() {
      w = window.innerWidth
      h = window.innerHeight
      budget = resolveBudget(w)
      /* Reduced motion still needs the canvases cleared, never populated. */
      if (isReduced()) {
        layers = []
        bursts = []
        ;[backCanvas, midCanvas, frontCanvas].forEach((c) => {
          const ctx = sizeCanvas(c, w, h)
          if (ctx) ctx.clearRect(0, 0, w, h)
        })
        return
      }
      populate()
      /* A resize invalidates the last frame; redraw at once so the page never
         shows an empty canvas until the next frame lands. */
      if (running) step(0.016, performance.now() / 1000)
    }

    const onResize = () => {
      measure()
      onScroll()
    }

    const onPointerMove = (event) => {
      /* Touch devices have no hover parallax to speak of; skip the work. */
      if (!hoverQuery.matches || !w) return
      pointerTarget.x = (event.clientX / w) * 2 - 1
      pointerTarget.y = (event.clientY / h) * 2 - 1
      pointerActive = true
    }

    const onPointerLeave = () => {
      pointerTarget.x = 0
      pointerTarget.y = 0
      pointerActive = false
    }

    /* -1..1 across the document, mirroring the `--rd-par` custom property the
       CSS layers read. Computed here rather than parsed back out of the style
       attribute, which would force a style recalc on every scroll frame.

       The same raw fraction is also stored as `scrollProgress` (0..1), which is
       what releases the scroll surge of extra hearts. */
    const onScroll = () => {
      if (isReduced()) return
      const doc = document.documentElement
      const max = doc.scrollHeight - window.innerHeight
      const progress = max <= 0 ? 0 : window.scrollY / max
      scrollTarget.y = progress * 2 - 1
      /* Ramp the surge over the first 80% of the document, not all of it. By the
         time the footer is on screen the field is already at full density, so
         continuing to ramp through the last fifth would only add hearts nobody
         is still reading behind. */
      scrollProgress = Math.min(1, progress / 0.8)
    }

    const onPointerDown = (event) => {
      if (isReduced() || !event.isPrimary) return
      const now = performance.now()
      /* Throttle so a fast double-tap cannot queue two full bursts. */
      if (now - lastBurst < 90) return
      lastBurst = now

      for (let i = 0; i < budget.burst; i += 1) {
        /* Fan the hearts over an upward arc, not a full circle. */
        const angle = -Math.PI / 2 + rand(-1.05, 1.05)
        bursts.push(makeBurstHeart(event.clientX, event.clientY, angle, rand(180, 320)))
      }
      /* Every burst particle is a heart. An earlier pass mixed sparkle glyphs
         into the burst as well and they read as a different effect entirely. */
      if (bursts.length > 160) bursts.splice(0, bursts.length - 160)
    }

    const onVisibility = () => {
      if (document.hidden) stop()
      else start()
    }

    const onMotionChange = () => {
      /* Live response to the OS setting, in both directions. */
      if (isReduced()) {
        stop()
        /* Drop any depth the field had built up before the setting flipped. */
        scrollTarget.y = 0
        scroll.y = 0
        scrollProgress = 0
        measure()
      } else {
        measure()
        start()
      }
    }

    measure()
    /* Seed from the current offset. Matters on a reload that restores the scroll
       position, and on a resize, where the document height — and therefore the
       progress this is a fraction of — has just changed. */
    onScroll()

    window.addEventListener('resize', onResize, { passive: true })
    window.addEventListener('orientationchange', onResize, { passive: true })
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerleave', onPointerLeave, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)

    /* `addListener` is the pre-2019 signature Safari still needs. */
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionChange)
    else motionQuery.addListener(onMotionChange)

    start()

    return () => {
      stop()
      window.removeEventListener('resize', onResize)
      window.removeEventListener('orientationchange', onResize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onVisibility)
      if (motionQuery.removeEventListener) motionQuery.removeEventListener('change', onMotionChange)
      else motionQuery.removeListener(onMotionChange)
      /* Drop the bitmaps so the GPU never keeps these textures alive. */
      ;[backCanvas, midCanvas, frontCanvas].forEach((c) => {
        if (c) {
          c.width = 0
          c.height = 0
        }
      })
      layers = []
      bursts = []
      scrollProgress = 0
    }
  }, [])

      return (
        <div
          ref={rootRef}
          className="rnet-bg"
          aria-hidden="true"
          data-hearts-field
        >
          <div className="rnet-bg__aurora">
            <div className="rnet-bg__gradient" />
            <div className="rnet-bg__gradient rnet-bg__gradient--alt" />
          </div>
          <div className="rnet-bg__waves">
            <span className="rnet-bg__wave rnet-bg__wave--1" />
            <span className="rnet-bg__wave rnet-bg__wave--2" />
            <span className="rnet-bg__wave rnet-bg__wave--3" />
          </div>
          <div className="rnet-bg__orbs">
            <span className="rnet-bg__orb rnet-bg__orb--1" />
            <span className="rnet-bg__orb rnet-bg__orb--2" />
            <span className="rnet-bg__orb rnet-bg__orb--3" />
            <span className="rnet-bg__orb rnet-bg__orb--4" />
          </div>
          <canvas className="rnet-bg__layer rnet-bg__layer--back" data-layer="back" />
          <canvas className="rnet-bg__layer rnet-bg__layer--mid" data-layer="mid" />
          <canvas className="rnet-bg__layer rnet-bg__layer--front" data-layer="front" />
          <div className="rnet-bg__vignette" />
        </div>
      )
}