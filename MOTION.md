# MOTION.md - Motion System Usage

Created: 10/03/2026 12:00:13

## Scope

Everything in this document applies to the marketing landing page only — the
route `/`. `/about`, `/how-it-works`, `/features`, `/safety-center`,
`/experiences` and `/community` are rendered by the same components and keep
their existing behavior.

Two gates enforce the boundary:

- **React:** `src/theme/ThemeProvider.jsx` pins the theme to light on `/`
  (`LIGHT_ONLY_PATHS`) while leaving the stored preference untouched, and exposes
  `lightOnly`. `src/pages/Landing.jsx` sets `isHome` and a `.rnet-landing`
  class on the page root.
- **CSS:** every rule is scoped under `.rnet-landing` and the ready class
  `html.rnet-motion-ready`, so landing styling cannot reach the marketing
  sub-routes even though they share components.

`src/components/landing/LandingMotionContext.jsx` carries the boolean to shared
primitives (`SectionShell`, `TrustStrip`) so they can branch on first render.

## Tokens

The authoritative values live in `src/components/landing/landingMotion.js`
(`TIMING`, `EASE`, `COLOR`, `GLASS`, `PARTICLES`, `PARALLAX`).
`src/styles/landing-motion.css` re-declares the palette as custom properties so
markup can read it without importing JavaScript.

| Token | Value | Used for |
| --- | --- | --- |
| `--rnet-ease` | `cubic-bezier(0.22, 1, 0.36, 1)` (`EASE.enter`) | reveals, glass, hover |
| `--rnet-ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | parallax, float |
| `--rnet-blush` / `--rnet-cream` | `#FFF6F4` / `#FFFBFA` | field, panels |
| `--rnet-plum` / `--rnet-plum-soft` | `#4A2A33` / `#7A5460` | copy on the rose field |
| `--rnet-glass` | `rgba(255,255,255,0.62)` | standard pane |
| `--rnet-glass-thin` / `--rnet-glass-strong` | `0.44` / `0.78` alpha | nested / modal surfaces |
| `--rnet-blur` | `22px` | `backdrop-filter` |
| `--rd-fill*` | remapped to the glass stack | re-skins `bg-white` on `/` |

Durations in `TIMING`: `reveal` 720ms, `revealSlow` 900ms, `revealBrisk` 460ms,
`heroWord` 55ms per word, `intro` 900ms loader veil, `stagger` 100ms per item.

## Reveals

Declarative, opt-in, and progressive. Add the attribute; nothing else changes.

```jsx
<h2 data-animate="fade-up">Heading</h2>
<p data-animate="fade-up" data-delay="120">Sub-copy</p>
<ul data-animate-stagger data-stagger-step="100">...</ul>
```

Supported values: `fade-up` (default), `fade-down`, `fade-left`, `fade-right`,
`zoom-in`, `blur-in`, `fade`. An unknown value falls back to `fade-up`.

Within a stagger container, `data-stagger="off"` on a child gives it a zero
delay so it animates together with the container instead of trailing the
cascade. It does **not** skip the transition — the child still fades in, it just
does not wait its turn. The step is capped at `maxStagger` (12 children) so a
long list never crawls.

The engine (`src/components/motion/dataReveal.js`) is mounted once per page by
`MotionScope`, which also adds `rnet-motion-ready`. Consequences worth knowing:

- **Without JavaScript nothing is hidden.** Two independent locks enforce this:
  the `opacity: 0` rules require `html.rnet-motion-ready`, *and* they require
  `.rnet-anim` on the element, which the engine adds only to nodes it has
  claimed. Either lock alone is sufficient for a no-JS visitor; both together
  also make late arrivals safe.
- **Late arrivals are claimed automatically.** The landing page fills in
  asynchronously — moments, events, hubs and super-admin copy all mount after the
  first render — so a `MutationObserver` claims inserted subtrees. Without it
  those elements would sit at `opacity: 0` forever, which is the one failure mode
  the claim class alone would not catch.
- **Reveals are one-shot.** Elements stay visible once revealed; scrolling back
  up does not replay them.
- **Do not nest.** A `data-animate` element inside a `[data-animate-stagger]`
  container is skipped — the stagger owns its children, and mixing the two
  produces two competing transitions on the same element.
- **Stagger containers must have a box.** `display: contents` gives the element
  no box, so it cannot be measured or observed and the cascade never fires.
- Individual reveals animate `translate`/`scale`, not the `transform` shorthand,
  so they compose with card tilt on the same element instead of overwriting it.
- Under reduced motion (or with no `IntersectionObserver`) every reveal is
  claimed and released in the same pass, so nothing is ever left hidden — the
  cascade is skipped rather than merely shortened. Claiming still happens in
  this path, which is what keeps late-arriving content visible without a
  `MutationObserver`: nothing is withheld, so there is nothing to strand.

## Components

```jsx
// Init once, as high in the tree as possible.
<MotionScope className="...">...</MotionScope>

// Scroll progress bar (transform-only, so it does not trigger layout).
<ScrollProgressBar className="fixed top-0 left-0 z-[60] h-[3px] w-full" />

// Animated number. Starts when scrolled into view; honours reduced motion.
<CountUp to={stats.members} format="compact" />

// Delegates pointer behavior for a whole subtree: one listener per hook,
// not one per card.
const ref = useCardTilt({ selector: '.rnet-tilt, .glass-card' })
const hostRef = useClickRipple() // matching container gets .rnet-ripple
```

### Legacy

`Reveal` / `RevealGroup` still drive `Reveal.jsx` on the marketing sub-routes
(`SectionShell`'s non-landing branch) and on the auth layouts. Nothing visible
on `/` uses it any more. New landing markup should use `data-animate`.

## Interaction classes

| Class | Effect |
| --- | --- |
| `rnet-glass` / `rnet-glass-strong` | frosted pane on the rose field |
| `rnet-ripple` | click/tap ripple (delegated) |
| `rnet-shine` | light sweep on hover/focus |
| `rnet-underline` | animated nav/CTA underline |
| `rnet-tilt` / `.glass-card` | pointer tilt, disabled on touch |
| `rnet-float` | idle drift, uses `translate` so it composes with tilt |
| `rnet-press` | tactile active state |

On the landing route `.glass-card` is re-skinned automatically, so existing
cards get the glass treatment and tilt without a markup change.

Three traps in this stylesheet, all of which have already bitten once:

- **`.glass-card.glass-card` is a deliberate doubling.** It lifts the tilt
  `transform` to (0,3,0) so it outranks Tailwind's `transform` utilities
  (0,2,0) — including the `hover:-translate-y-1` on `.glass-card-hover`. Those
  compile to `transform: translate(...)`, so at equal specificity the winner
  depends on stylesheet order, and in the built bundle Tailwind lands ~104KB
  later. Without the bump, every tiltable card jumps to a flat lift with no
  perspective the instant the cursor arrives, then snaps into tilt. Because
  tilt now owns `transform` outright, the hover lift comes from `--rnet-lift`.
- **`.is-tilting` replaces the whole `transition` shorthand.** The resting and
  tilting rules therefore both restate `background`, `border-color` and
  `box-shadow`. Leaving them out drops the hover easing for the entire duration
  of the hover — which, since tilt is hover-driven, is always.
- **`.rnet-ripple > .rnet-ripple__dot` needs the child qualifier.** The dot is
  injected as a direct child of its target, so a bare `.rnet-ripple__dot` rule
  ties with the generic `.rnet-ripple > *` rule at (0,2,0) and loses on source
  order, which would replace its `position: absolute` with `relative` and drop
  every ripple out of its button.

`rnet-float` is on the hero stat badge and the closing CTA icon. It animates
`translate`, which is an independent property, so it composes with the `scale`
entrance on those elements. Do not put it on a stagger child: that child is
already animating `translate`, and the animation would win over the transition.

## Background

`HeartsBackground` renders two gradients, three wave bands, four orbs, three
canvas depths of hearts, and a click burst. Budgets scale by viewport via
`resolveBudget()` (`landingMotion.js`).

### Hearts and only hearts

Every particle in the field is a heart. Sparkles were removed outright — the
`sparkles` and `burstSparkles` keys remain in the config but are pinned to `0`
and `SPARKLE` is flagged `deprecated`, so the reason is recorded rather than
erased and any code still reading those keys gets a defined `0` instead of
`undefined`. Do not reintroduce a second glyph family into these layers; a
four-point sparkle drifting through the same space reads as an unrelated visual
language, which was the whole reason it went.

Hearts **morph between three parametric silhouettes** (`HEART_SHAPES` in
`landingMotion.js`, built by `heartPathData()`). The request was for hearts
whose *shape* animates, and a single glyph that only translates and squashes
reads as a sticker. The three variants differ in lobe radius, top-dip depth and
tip point; all three are unmistakably hearts, so the field never contains a
non-heart at any point in a transition. All four cubic segments share the same
structure across variants, which is what makes them blendable.

`stamp()` blends two silhouettes by drawing one at `blend` and the other at
`1 - blend` rather than by interpolating path data. This only works *because*
both shapes are hearts — the superposition of two heart outlines is still a
heart. Do not add a non-heart variant to `HEART_SHAPES`; it would break that
invariant and mid-transition frames would show a shape that is not a heart.

### Scroll adds hearts

`scrollSurge` releases extra hearts as the visitor scrolls, ramped over the
first 80% of the document and eased per frame so density never steps. Scrolling
is the only unambiguous signal that someone is reading rather than looking at
the hero, so the field answers it.

The headroom is allocated on mount (`SURGE_HEADROOM`, 60% on top of each layer's
base) and parked in `layer.reserve`. `targetCount()` scales that headroom by
progress and `scrollSurge`, and the paint loop draws only a **prefix** of
`layer.hearts` — so scrolling never allocates inside the frame loop. The two
fractions are deliberately separate: `SURGE_HEADROOM` is the ceiling allocated,
`scrollSurge` is how much of it is reachable. Raising the reachable fraction can
never silently allocate more hearts on page load.

Deep layers gain more than the front one (bias `1 - parallax * 0.45`), because
new hearts on the nearest layer land on top of the copy rather than reading as
depth filling in.

Current numbers: desktop 150 at rest → ~223 at the foot of the page (241
allocated). Mobile 80 → ~119 (128 allocated). All hearts are 8–18px.

Reaching `SURGE_HEADROOM` exactly is intentional and the count is still bounded
by it. The eased `layer.active` only approaches the target, so the painted count
rounds to slightly under it in practice — 223 and 119 are the ceilings, not a
mid-page observation.

### Page-wide, not hero-only

`.rnet-bg` is `position: fixed; inset: 0`, so the hearts, aurora, waves and orbs
are the backdrop for the **entire** landing page, not a hero panel. Two rules
keep it that way:

- **No ancestor may establish a containing block for fixed elements.** A
  `transform`, `filter`, `backdrop-filter` or `will-change: transform` on any
  wrapper between `MotionScope` and `.rnet-bg` would anchor the background to
  that box and make it scroll away with the content.
- **No opaque section backgrounds.** Sections use `glass-card` / `rnet-glass`,
  which are translucent by design. A hard `bg-white` or `bg-slate-100` on a
  full-width section punches a slab through the field and reads as a bug.

### Scroll depth

The background drifts against the scroll, so the motion reads as a property of
the page rather than of the hero:

- CSS layers (`.rnet-bg__aurora`, `__waves`, `__orbs`) translate on
  `--rd-par`, the -1..1 document scroll progress written by `useScrollParallax`.
  Amplitudes are 70 / 118 / 164px — deliberately graded so the field has depth
  instead of moving as one rigid sheet.
- The canvas particle field applies the same idea inside the existing rAF loop,
  eased toward `scrollTarget.y` at `PARALLAX.scrollSmoothing`.
- Pointer parallax stays on the X axis and scroll depth on Y, so the two
  gestures never compound into a diagonal lurch.
- Travel is much larger than the pointer's `maxShift`: a scroll crosses the
  whole document, so a pointer-sized amplitude would be invisible.

Two traps worth knowing before editing this:

- **The gradients cannot be parallaxed directly.** Each animates `transform` in
  its own keyframes, and a CSS animation beats a normal declaration on the same
  property, so a parallax transform on `.rnet-bg__gradient` is silently ignored.
  That is why `.rnet-bg__aurora` wraps them.
- **Parallaxed boxes need oversize.** `.rnet-bg__waves` and `__orbs` are inset
  well beyond the viewport (`-20%`, `-26%`) to give the vertical travel room to
  move without uncovering an edge.

### Loop and lifecycle

- One rAF loop for all layers; DPR capped at 2.
- `visibilitychange` pauses the loop when the tab is hidden.
- Every canvas is cleared, then `ctx.save()`/`ctx.restore()` brackets each
  particle — a single canvas transform would otherwise accumulate and run the
  hearts off-screen.
- Particles are preallocated per layer, including the scroll-surge headroom, so
  the loop does not allocate per frame. `layer.reserve` is a slice of
  `layer.hearts`, not a separate population.
- Shape morphing does not allocate either: the three `Path2D` objects are built
  once in `getShapes()`, and a morph in flight costs two `fill()` calls.
- Scroll progress is computed in JS rather than read back from the computed
  `--rd-par` custom property, which would force a style recalc every frame.
- Torn down on unmount, including the scroll listener.

## Accessibility

- `prefers-reduced-motion` is checked at mount and on change: the canvas never
  starts, reveals are skipped, and the loader is bypassed. Scroll depth is
  pinned off in both the canvas (`scrollTarget`/`scroll` reset to 0) and CSS
  (`transform: none`), so it cannot survive a mid-session settings change.
- `backdrop-filter` has a `@supports` fallback using a more opaque tint.
- All interactive surfaces keep a visible focus ring and meet 44px targets.
- The scroll progress bar is decorative and hidden from assistive technology.