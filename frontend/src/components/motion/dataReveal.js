/**
 * `data-animate` — the opt-in reveal engine.
 *
 * A declarative counterpart to the `<Reveal>` component, for markup you would
 * rather not wrap (list items, headings, images, footer blocks). Any element in
 * the tree can join the animation with two attributes:
 *
 *   <h2 data-animate="blur-in" data-delay="120">…</h2>
 *
 * Supported values for `data-animate`, all transform/opacity-only:
 *   fade-up (default) · fade-down · fade-left · fade-right · zoom-in · blur-in · fade
 *
 * Staggering a group without writing a delay per child:
 *
 *   <div data-animate-stagger data-stagger-step="100"> …children… </div>
 *
 * Progressive enhancement is the important part, and it is enforced in two
 * independent ways because either one alone can strand content:
 *
 *   1. The hiding rules live under `html.rnet-motion-ready`, a class this module
 *      adds only once it has loaded. If JS never runs, the class is never added
 *      and the page renders fully visible.
 *   2. The hiding rules *additionally* require `.rnet-anim` on the element, which
 *      this module adds only to nodes it is actually going to animate. Anything
 *      that mounts later, or that the engine failed to reach, is never hidden in
 *      the first place.
 *
 * (2) matters because the landing page fills in asynchronously: moments,
 * events, hubs and the super-admin copy all arrive after the first render, long
 * after a mount-time scan. Without the claim class those elements would sit at
 * `opacity: 0` forever.
 *
 * Lifecycle: one shared IntersectionObserver serves every element; each target is
 * unobserved the moment it fires (content that has arrived stays put), and
 * `initMotion` returns a teardown that unobserves everything still pending,
 * disconnects the mutation watch, and releases every node it claimed.
 */

export const MOTION_READY_CLASS = 'rnet-motion-ready'

/** Marks a node the engine has taken responsibility for. */
const CLAIM_CLASS = 'rnet-anim'

const REVEAL_SELECTOR = '[data-animate]'
const STAGGER_SELECTOR = '[data-animate-stagger]'

/** Shared across every call to `initMotion`, so N mounts still cost one observer. */
let observer = null
const handlers = new WeakMap()

function getObserver() {
  if (observer || typeof IntersectionObserver === 'undefined') return observer
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        const cb = handlers.get(entry.target)
        if (!cb) return
        /* Fire once, then stop watching: re-animating on every scroll pass reads
           as jitter rather than as polish. */
        observer.unobserve(entry.target)
        handlers.delete(entry.target)
        cb(entry)
      })
    },
    /* Release a little before the element reaches the fold, and only for
       elements actually on screen. */
    { rootMargin: '0px 0px -8% 0px', threshold: 0.06 },
  )
  return observer
}

/** Shared reduced-motion probe. Matches the CSS media query exactly. */
export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** True when the element is already on screen, so it should not wait for a scroll. */
function isOnScreen(node) {
  const rect = node.getBoundingClientRect()
  return rect.top < window.innerHeight * 0.92 && rect.bottom > 0
}

/** Publishes an element in its final state without waiting for the observer. */
function release(node) {
  node.classList.add('is-in')
}

/**
 * Starts the engine for a subtree.
 *
 * @param {ParentNode} root  subtree to scan (usually a ref to a page wrapper)
 * @param {object}  [options]
 * @param {number} [options.staggerStep]  default ms between staggered children
 * @param {number} [options.maxStagger]   cap so long lists never crawl
 * @returns {() => void} teardown — safe to call even if nothing was found
 */
export default function initMotion(root, options = {}) {
  const { staggerStep = 100, maxStagger = 12 } = options
  if (!root) return () => {}

  /* The hiding rules are gated on this class, so adding it is the exact moment
     the page becomes safe to animate. */
  document.documentElement.classList.add(MOTION_READY_CLASS)

  const reduced = prefersReducedMotion()
  const io = getObserver()
  const claimed = new Set()
  /* Nodes still waiting on the observer. The scroll sweep below is a second
     line of defence: an IntersectionObserver delivery can be skipped when the
     viewport is jumped past an element in a single frame (scrollbar drag,
     anchor jump, programmatic scroll), and content that stays at `opacity: 0`
     is worse than content that appears without its entrance. Anything claimed
     and now on screen is published on the next frame regardless. */
  const pending = new Set()
  let sweepRaf = 0

  function watch(node) {
    handlers.set(node, () => {
      pending.delete(node)
      release(node)
    })
    pending.add(node)
    io.observe(node)
  }

  function sweep() {
    if (sweepRaf) return
    sweepRaf = requestAnimationFrame(() => {
      sweepRaf = 0
      /* Read every rect before writing any class. Interleaving the two forces a
         synchronous layout per node — measured at ~29ms each on the landing, so
         the first paint paid ~1.6s across ~57 reads. One batched read instead. */
      const toRelease = []
      pending.forEach((node) => {
        if (node.classList.contains('is-in')) {
          pending.delete(node)
          return
        }
        if (isOnScreen(node)) toRelease.push(node)
      })
      toRelease.forEach((node) => {
        pending.delete(node)
        io.unobserve(node)
        handlers.delete(node)
        release(node)
      })
    })
  }

  /* Publishes a freshly-claimed batch: one layout read for the whole set, then
     the writes. Called from the initial pass and the mutation watch, never per
     node — see the note in `sweep`. */
  function settle(nodes) {
    if (!nodes.length) return
    const onScreen = []
    const offScreen = []
    for (const node of nodes) {
      if (!node.isConnected) continue
      ;(isOnScreen(node) ? onScreen : offScreen).push(node)
    }
    onScreen.forEach(release)
    offScreen.forEach(watch)
  }

  /* ---- claiming -------------------------------------------------- */

  function claimReveal(node) {
    /* Already owned: either a previous pass, or a node that is also inside a
       stagger container (which its container drives instead). */
    if (claimed.has(node)) return null
    if (node.closest(STAGGER_SELECTOR)) return null

    claimed.add(node)
    node.classList.add(CLAIM_CLASS)

    const delay = Number(node.getAttribute('data-delay'))
    if (Number.isFinite(delay) && delay > 0) node.style.setProperty('--rnet-delay', `${delay}ms`)

    /* Writes only: the on-screen read is batched by `settle` so it cannot force
       a layout while the styles above are still invalidating. */
    return node
  }

  function claimStagger(node) {
    if (claimed.has(node)) return null

    claimed.add(node)
    node.classList.add(CLAIM_CLASS)

    const stepAttr = Number(node.getAttribute('data-stagger-step'))
    const step = Number.isFinite(stepAttr) && stepAttr > 0 ? stepAttr : staggerStep
    node.style.setProperty('--rnet-stagger-step', `${step}ms`)

    /* Index each child in DOM order. `data-stagger="off"` lets a caller opt a
       particular child out of the cascade. Children are claimed too: without
       that, a staggered child added later would not be hidden by the CSS and
       would simply appear without animating.

       A child that is itself a stagger container is the one exception. It takes
       an index (so it still cascades with its siblings) but is left for its own
       `claimStagger` pass to claim — otherwise the early return above would cut
       its walk short, its `--rnet-stagger-step` would never be set and its own
       children would never be indexed or observed, stranding them at
       `opacity: 0` forever. */
    Array.from(node.children).forEach((child, index) => {
      child.style.setProperty(
        '--rnet-stagger-i',
        child.getAttribute('data-stagger') === 'off' ? '0' : String(Math.min(index, maxStagger)),
      )
      if (child.matches(STAGGER_SELECTOR)) return
      claimed.add(child)
      child.classList.add(CLAIM_CLASS)
    })

    /* Writes only: `settle` batches the on-screen read for the whole pass. */
    return node
  }

  /* Reduced motion: publish everything immediately. Content is never withheld
     from a visitor who asked for stillness. */
  if (reduced || !io) {
    const revealAll = (node) => {
      node.classList.add(CLAIM_CLASS)
      release(node)
    }
    root.querySelectorAll(REVEAL_SELECTOR).forEach(revealAll)
    root.querySelectorAll(STAGGER_SELECTOR).forEach(revealAll)
    return () => {}
  }

  /* Observer-backed, plus a scroll/resize sweep that catches anything the
     observer skipped. Registered here so the reduced-motion path above never
     leaves listeners behind. */
  window.addEventListener('scroll', sweep, { passive: true })
  window.addEventListener('resize', sweep)
  sweep()

  /* ---- initial pass --------------------------------------------- */
  /* Every claim writes first (classes, `--rnet-delay`, `--rnet-stagger-i`) and
     the on-screen reads happen once in `settle`, so N nodes cost one forced
     layout instead of N. */
  const initial = []
  root.querySelectorAll(REVEAL_SELECTOR).forEach((node) => {
    const next = claimReveal(node)
    if (next) initial.push(next)
  })
  root.querySelectorAll(STAGGER_SELECTOR).forEach((node) => {
    const next = claimStagger(node)
    if (next) initial.push(next)
  })
  settle(initial)

  /* ---- late arrivals -------------------------------------------- */
  /* MutationObserver callbacks run at the end of the current microtask
     checkpoint, i.e. before the browser paints, so a section that mounts with
     data already loaded is claimed and hidden in the same frame. */
  const mo = new MutationObserver((records) => {
    const arrived = []
    const takeReveal = (node) => {
      const next = claimReveal(node)
      if (next) arrived.push(next)
    }
    const takeStagger = (node) => {
      const next = claimStagger(node)
      if (next) arrived.push(next)
    }
    records.forEach((record) => {
      record.addedNodes.forEach((node) => {
        if (node.nodeType !== 1 || claimed.has(node)) return
        /* A subtree can be added whole, so walk it rather than just the root of
           the insertion — an FAQ panel may contain its own animated children. */
        if (node.matches(REVEAL_SELECTOR)) takeReveal(node)
        node.querySelectorAll(REVEAL_SELECTOR).forEach(takeReveal)
        if (node.matches(STAGGER_SELECTOR)) takeStagger(node)
        node.querySelectorAll(STAGGER_SELECTOR).forEach(takeStagger)
      })
    })
    /* One batched on-screen read for every node this mutation batch added. */
    settle(arrived)
  })
  mo.observe(root, { childList: true, subtree: true })

  /* ---- teardown -------------------------------------------------- */
  return () => {
    mo.disconnect()
    window.removeEventListener('scroll', sweep)
    window.removeEventListener('resize', sweep)
    if (sweepRaf) cancelAnimationFrame(sweepRaf)
    sweepRaf = 0
    claimed.forEach((node) => {
      io.unobserve(node)
      handlers.delete(node)
      pending.delete(node)
      /* Drop the claim so a mid-flight unmount never strands content in its
         hidden state (the hiding rules need `.rnet-anim`, so removing it is
         enough to unhide). `is-in` goes too: React StrictMode mounts, cleans up
         and mounts again in one tick, and a node that kept `is-in` across that
         round trip would be released permanently — the cascade rule for
         `.is-in` outranks the hide rule, so the second pass could never hide
         it again and the reveal would silently stop working. */
      node.classList.remove(CLAIM_CLASS, 'is-in')
      node.style.removeProperty('--rnet-delay')
      node.style.removeProperty('--rnet-stagger-step')
      Array.from(node.children).forEach((child) => child.style.removeProperty('--rnet-stagger-i'))
    })
    claimed.clear()
  }
}