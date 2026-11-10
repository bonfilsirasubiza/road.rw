import { useState, useEffect, useRef, useCallback } from 'react'
import { Heart, ChevronDown } from 'lucide-react'

/* ==========================================================================
 * MOTION SYSTEM for ROAD.rw marketing pages.
 * Everything here is additive to MKP_CSS (MarketingPages.jsx):
 *  - Reveal variants are opt-in and only hide content once JS has mounted
 *    (.mkp-ready), so nothing is ever stuck invisible.
 *  - prefers-reduced-motion: content shows immediately, decoration is removed.
 *  - One delegated pointer handler set (tilt, magnetic, parallax, ripple).
 * ======================================================================== */

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export const MOTION_CSS = `
@keyframes mkp-page-in { from { opacity: 0; } to { opacity: 1; } }
.mkp { animation: mkp-page-in .5s ease both; }

/* Reveal variants (class toggled by IntersectionObserver) */
.mkp-ready .mkp-rv { transition: opacity .85s cubic-bezier(.2,.7,.2,1) var(--d,0ms), transform .85s cubic-bezier(.2,.7,.2,1) var(--d,0ms), filter .85s ease var(--d,0ms), clip-path 1s cubic-bezier(.2,.7,.2,1) var(--d,0ms); }
.mkp-ready .mkp-rv:not(.is-in) { opacity: 0; }
.mkp-ready .mkp-rv-up:not(.is-in) { transform: translate3d(0,28px,0); }
.mkp-ready .mkp-rv-down:not(.is-in) { transform: translate3d(0,-24px,0); }
.mkp-ready .mkp-rv-left:not(.is-in) { transform: translate3d(-40px,0,0); }
.mkp-ready .mkp-rv-right:not(.is-in) { transform: translate3d(40px,0,0); }
.mkp-ready .mkp-rv-scale:not(.is-in) { transform: scale(.92); }
.mkp-ready .mkp-rv-blur:not(.is-in) { filter: blur(14px); transform: scale(.98); }
.mkp-ready .mkp-rv-rotate:not(.is-in) { transform: perspective(900px) rotateX(-16deg) translateY(22px); transform-origin: top center; }
.mkp-ready .mkp-rv-clip:not(.is-in) { opacity: 1; clip-path: inset(0 0 100% 0 round 1.5rem); }
.mkp-ready .mkp-rv-clip.is-in { clip-path: inset(0 0 0 0 round 0); }

/* Staggered headline words */
@keyframes mkp-word { from { opacity: 0; transform: translate3d(0,.55em,0) rotateX(-40deg); filter: blur(6px); } to { opacity: 1; transform: none; filter: none; } }
.mkp .mkp-w { display: inline-block; transform-origin: 50% 100%; animation: mkp-word .85s cubic-bezier(.2,.7,.2,1) both; animation-delay: calc(var(--i) * 75ms + 160ms); }

/* Rising hearts */
@keyframes mkp-rise { 0% { transform: translate3d(0,0,0) scale(.6); opacity: 0; } 15% { opacity: .55; } 100% { transform: translate3d(var(--dx,20px),-340px,0) scale(1.05); opacity: 0; } }
.mkp .mkp-rise { position: absolute; bottom: -18px; pointer-events: none; color: #D80F45; animation: mkp-rise var(--dur,10s) ease-in infinite; animation-delay: var(--dl,0s); }

/* Parallax chips (driven by --px / --py on .mkp-frame) */
.mkp .mkp-par { translate: calc(var(--px,0) * 12px) calc(var(--py,0) * 9px); transition: translate .35s ease-out; }
.mkp .mkp-par-2 { translate: calc(var(--px,0) * -14px) calc(var(--py,0) * -10px); transition: translate .35s ease-out; }

/* Magnetic buttons (individual transform property, no clash with Tailwind hover lift) */
.mkp .mkp-magnetic { translate: var(--tx,0px) var(--ty,0px); transition: translate .25s cubic-bezier(.2,.7,.2,1); }

/* Ripple */
@keyframes mkp-rip { to { transform: scale(2.6); opacity: 0; } }
.mkp .mkp-ripple { position: absolute; z-index: -1; border-radius: 9999px; background: currentColor; opacity: .28; transform: scale(0); animation: mkp-rip .65s ease-out forwards; pointer-events: none; }

/* Scroll cue */
@keyframes mkp-cue { 0% { opacity: 0; transform: translateY(0); } 30% { opacity: 1; } 100% { opacity: 0; transform: translateY(11px); } }
.mkp .mkp-cue { position: relative; width: 20px; height: 32px; border: 2px solid rgba(216,15,69,.45); border-radius: 12px; }
.mkp .mkp-cue::after { content: ''; position: absolute; left: 50%; top: 6px; width: 3px; height: 6px; margin-left: -1.5px; border-radius: 2px; background: #D80F45; animation: mkp-cue 1.8s ease-in-out infinite; }

/* Skeleton + image fade-in */
@keyframes mkp-shimmer { to { background-position: -200% 0; } }
.mkp .mkp-skel { background: linear-gradient(100deg,#FFF0F4 30%,#fff 50%,#FFF0F4 70%) 0 0 / 200% 100%; animation: mkp-shimmer 1.4s linear infinite; pointer-events: none; }
.mkp img[data-ld="0"] { opacity: 0; }
.mkp img[data-ld="1"] { opacity: 1; }
.mkp .mkp-fadeimg { transition: opacity .7s ease; }

/* Tabs, panels, toast, messages */
@keyframes mkp-panel { from { opacity: 0; transform: translate3d(0,16px,0) scale(.985); } to { opacity: 1; transform: none; } }
.mkp .mkp-panel-in { animation: mkp-panel .55s cubic-bezier(.2,.7,.2,1) both; }
@keyframes mkp-msg { from { opacity: 0; transform: translate3d(0,10px,0) scale(.95); } to { opacity: 1; transform: none; } }
.mkp .mkp-msg-in { animation: mkp-msg .45s cubic-bezier(.2,.7,.2,1) both; }
@keyframes mkp-toast { 0% { opacity: 0; transform: translate3d(-50%,16px,0) scale(.9); } 12%,85% { opacity: 1; transform: translate3d(-50%,0,0) scale(1); } 100% { opacity: 0; transform: translate3d(-50%,8px,0) scale(.97); } }
.mkp .mkp-toast { position: fixed; left: 50%; bottom: 24px; z-index: 60; animation: mkp-toast 1.8s ease both; }
@keyframes mkp-dot { 0%,60%,100% { transform: translateY(0); opacity: .45; } 30% { transform: translateY(-4px); opacity: 1; } }
.mkp .mkp-dot { display: inline-block; height: 6px; width: 6px; border-radius: 9999px; background: #D80F45; animation: mkp-dot 1.1s ease-in-out infinite; }
@keyframes mkp-popin { 0% { transform: scale(0) rotate(-20deg); opacity: 0; } 60% { transform: scale(1.25) rotate(6deg); opacity: 1; } 100% { transform: scale(1) rotate(0); opacity: 1; } }
.mkp .mkp-popin { animation: mkp-popin .6s cubic-bezier(.2,.7,.2,1) both; }
@keyframes mkp-bar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.mkp .mkp-bar { transform-origin: left; animation: mkp-bar 5s linear forwards; }
@keyframes mkp-ring { from { stroke-dashoffset: var(--c); } to { stroke-dashoffset: 0; } }
.mkp .mkp-ring-go { animation: mkp-ring 5s linear forwards; }

/* 3D flip cards */
.mkp .mkp-flip { perspective: 1000px; }
.mkp .mkp-flip-in { position: relative; height: 100%; transform-style: preserve-3d; transition: transform .75s cubic-bezier(.2,.7,.2,1); }
.mkp .mkp-flip[data-flipped="true"] .mkp-flip-in { transform: rotateY(180deg); }
@media (hover: hover) and (pointer: fine) { .mkp .mkp-flip:hover .mkp-flip-in { transform: rotateY(180deg); } }
.mkp .mkp-face { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.mkp .mkp-face-back { transform: rotateY(180deg); }

/* Accordion */
.mkp .mkp-acc { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .45s cubic-bezier(.2,.7,.2,1); }
.mkp .mkp-acc[data-open="true"] { grid-template-rows: 1fr; }
.mkp .mkp-acc > div { overflow: hidden; visibility: hidden; transition: visibility .45s; }
.mkp .mkp-acc[data-open="true"] > div { visibility: visible; }

/* Animated underline for tabs/links */
.mkp .mkp-underline { background: linear-gradient(#D80F45,#D80F45) 0 100% / 0 2px no-repeat; transition: background-size .35s ease; }
.mkp .mkp-underline:hover, .mkp .mkp-underline:focus-visible { background-size: 100% 2px; }

@media (prefers-reduced-motion: reduce) {
  .mkp .mkp-rv, .mkp-ready .mkp-rv { opacity: 1 !important; transform: none !important; filter: none !important; clip-path: none !important; }
  .mkp .mkp-rise, .mkp .mkp-cue { display: none; }
  .mkp .mkp-steps > .mkp-card-wrap::after { transform: none !important; }
  .mkp .mkp-par, .mkp .mkp-par-2, .mkp .mkp-magnetic { translate: none !important; }
  .mkp .mkp-toast { animation: none; opacity: 1; transform: translateX(-50%); }
}
`

/* ------------------------------------------------------------------ hooks */

/* True once the element has been seen (stays true). Reduced motion: true at once. */
export function useInView({ threshold = 0.3, rootMargin = '0px' } = {}) {
  const ref = useRef(null)
  const [inView, setInView] = useState(
    () => typeof IntersectionObserver === 'undefined' || prefersReducedMotion(),
  )
  useEffect(() => {
    if (inView) return undefined
    const el = ref.current
    if (!el) return undefined
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setInView(true); io.disconnect() }
    }, { threshold, rootMargin })
    io.observe(el)
    return () => io.disconnect()
  }, [inView, threshold, rootMargin])
  return [ref, inView]
}

/* Marks the page root ready before first paint so Reveal can hide safely. */
export function useReady() {
  // Callback ref: adds the class on mount, before first paint, without a state update.
  return useCallback((el) => { if (el) el.classList.add('mkp-ready') }, [])
}

/* One delegated handler set for the whole page: tilt, magnetic, parallax, ripple. */
export function usePointerFx() {
  const onPointerMove = useCallback((e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return
    const t = e.target
    if (!t?.closest) return

    const card = t.closest('.mkp-card-3d')
    if (card) {
      const r = card.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width
      const py = (e.clientY - r.top) / r.height
      const MAX = r.width > 640 ? 3 : 7
      card.style.setProperty('--ry', `${((px - 0.5) * 2 * MAX).toFixed(2)}deg`)
      card.style.setProperty('--rx', `${((0.5 - py) * 2 * MAX).toFixed(2)}deg`)
      card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
      card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
    }

    const mag = t.closest('.mkp-magnetic')
    if (mag) {
      const r = mag.getBoundingClientRect()
      const dx = Math.max(-8, Math.min(8, (e.clientX - (r.left + r.width / 2)) * 0.16))
      const dy = Math.max(-6, Math.min(6, (e.clientY - (r.top + r.height / 2)) * 0.2))
      mag.style.setProperty('--tx', `${dx.toFixed(1)}px`)
      mag.style.setProperty('--ty', `${dy.toFixed(1)}px`)
    }

    const frame = t.closest('.mkp-frame')
    if (frame) {
      const r = frame.getBoundingClientRect()
      frame.style.setProperty('--px', (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(2))
      frame.style.setProperty('--py', (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(2))
    }
  }, [])

  const onPointerOut = useCallback((e) => {
    const t = e.target
    if (!t?.closest) return
    const leave = (el) => !el || el.contains(e.relatedTarget)

    const card = t.closest('.mkp-card-3d')
    if (!leave(card)) {
      card.style.setProperty('--rx', '0deg')
      card.style.setProperty('--ry', '0deg')
    }
    const mag = t.closest('.mkp-magnetic')
    if (!leave(mag)) { mag.style.setProperty('--tx', '0px'); mag.style.setProperty('--ty', '0px') }
    const frame = t.closest('.mkp-frame')
    if (!leave(frame)) { frame.style.setProperty('--px', '0'); frame.style.setProperty('--py', '0') }
  }, [])

  const onPointerDown = useCallback((e) => {
    if (prefersReducedMotion()) return
    const btn = e.target?.closest?.('.mkp-btn')
    if (!btn) return
    const r = btn.getBoundingClientRect()
    const size = Math.max(r.width, r.height)
    const dot = document.createElement('span')
    dot.className = 'mkp-ripple'
    dot.setAttribute('aria-hidden', 'true')
    dot.style.width = dot.style.height = `${size}px`
    dot.style.left = `${e.clientX - r.left - size / 2}px`
    dot.style.top = `${e.clientY - r.top - size / 2}px`
    dot.addEventListener('animationend', () => dot.remove(), { once: true })
    btn.appendChild(dot)
  }, [])

  return { onPointerMove, onPointerOut, onPointerDown }
}

/* -------------------------------------------------------------- components */

/* Scroll reveal. variant: up | down | left | right | scale | blur | rotate | clip */
export function Reveal({ as: Tag = 'div', variant = 'up', delay = 0, className = '', children, ...rest }) {
  const [ref, inView] = useInView({ threshold: 0.15, rootMargin: '0px 0px -6% 0px' })
  return (
    <Tag ref={ref} style={{ '--d': `${delay}ms` }} className={`mkp-rv mkp-rv-${variant} ${inView ? 'is-in' : ''} ${className}`} {...rest}>
      {children}
    </Tag>
  )
}

/* Staggered word-by-word headline text. `start` offsets the stagger index. */
export function Words({ text, start = 0 }) {
  return text.split(' ').map((w, i) => (
    <span key={`${w}-${i}`}>
      {i > 0 && ' '}
      <span className="mkp-w" style={{ '--i': start + i }}>{w}</span>
    </span>
  ))
}

const RISE = [[8, 12, 0, 10], [22, 9, 3, 12], [36, 14, 6, 11], [52, 10, 1.5, 13], [70, 12, 4.5, 10], [88, 9, 7, 12]]
export function HeartStream({ className = '' }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 z-0 overflow-hidden ${className}`}>
      {RISE.map(([left, size, delay, dur], i) => (
        <Heart key={i} size={size} fill="currentColor" className={`mkp-rise ${i > 2 ? 'max-md:hidden' : ''}`}
          style={{ left: `${left}%`, '--dl': `${delay}s`, '--dur': `${dur}s`, '--dx': `${i % 2 ? -26 : 26}px` }} />
      ))}
    </div>
  )
}

/* Image with skeleton shimmer and fade-in. Parent must be relative with a fixed aspect. */
export function SmartImg({ src, alt, className = '', eager = false }) {
  const ref = useRef(null)
  const [ok, setOk] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (el?.complete && el.naturalWidth) setOk(true)
  }, [src])
  return (
    <>
      <span aria-hidden="true" className={`mkp-skel absolute inset-0 ${ok ? 'hidden' : ''}`} />
      <img ref={ref} src={src} alt={alt} data-ld={ok ? '1' : '0'} loading={eager ? 'eager' : 'lazy'} decoding="async"
        onLoad={() => setOk(true)} onError={() => setOk(true)} className={`mkp-fadeimg ${className}`} />
    </>
  )
}

/* Number that counts up when scrolled into view. Handles '48', '120K+', '9,500+'. */
export function CountUp({ value }) {
  const m = String(value).match(/^([\d,]+)(.*)$/)
  const target = m ? parseInt(m[1].replace(/,/g, ''), 10) : null
  const suffix = m ? m[2] : ''
  const commas = !!m && m[1].includes(',')
  const [ref, inView] = useInView({ threshold: 0.5 })
  const [n, setN] = useState(() => (target == null || prefersReducedMotion() ? target : 0))
  useEffect(() => {
    if (target == null || !inView || prefersReducedMotion()) return undefined
    let raf
    const t0 = performance.now()
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / 1400)
      setN(Math.round(target * (1 - (1 - p) ** 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, target])
  if (target == null) return <span>{value}</span>
  const shown = commas ? n.toLocaleString('en-US') : n
  return (
    <span ref={ref}>
      <span aria-hidden="true">{shown}{suffix}</span>
      <span className="sr-only">{value}</span>
    </span>
  )
}

/* Accessible accordion with animated height. */
export function Accordion({ items, initial = 0 }) {
  const [open, setOpen] = useState(initial)
  return (
    <div className="grid gap-3">
      {items.map(({ q, a }, i) => {
        const isOpen = open === i
        return (
          <div key={q} className="mkp-glass overflow-hidden rounded-2xl">
            <h3>
              <button type="button" id={`acc-b-${i}`} aria-expanded={isOpen} aria-controls={`acc-p-${i}`} onClick={() => setOpen(isOpen ? -1 : i)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-extrabold text-[#111] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D80F45]">
                {q}
                <ChevronDown size={18} aria-hidden="true" className={`shrink-0 text-[#D80F45] transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
              </button>
            </h3>
            <div id={`acc-p-${i}`} role="region" aria-labelledby={`acc-b-${i}`} data-open={isOpen} className="mkp-acc">
              <div><p className="px-4 pb-4 text-sm leading-relaxed text-[#555]">{a}</p></div>
            </div>
          </div>
        )
      })}
    </div>
  )
}