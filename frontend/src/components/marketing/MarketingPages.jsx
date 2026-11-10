/* ==========================================================================
 * MarketPage.jsx — ROAD.rw marketing pages
 * Single source of truth. Every page ends with a unique <AboveFooterCTA />.
 * Visual system: red (#D11F2E) + white + 3D animations, matching Landing.jsx
 * ======================================================================== */
import { useState, useEffect, useRef, useCallback, useId } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, Heart, Globe2, Users, ShieldCheck, UserCheck, Ban,
  MessageCircle, Camera, UserPlus, Search, MapPin,
  CalendarCheck, CheckCircle2, HeartHandshake,
  Lock, Sparkles, Play, Compass, Coffee, Mountain, Flower2, MessagesSquare, Ticket,
  ChevronDown, Check, Send, RotateCcw, Info, BadgeCheck, Zap,
} from 'lucide-react'

/* ==========================================================================
 * LAYOUT TOKENS
 * ======================================================================== */
const WRAP    = 'w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-11'
const H1      = 'font-serif text-[clamp(2.4rem,4.8vw,4.1rem)] font-bold leading-[1.04] tracking-[-0.028em]'
const H2      = 'font-serif text-[clamp(1.55rem,2.5vw,2.3rem)] font-bold leading-[1.12] tracking-[-0.018em]'
const LEAD    = 'text-base leading-relaxed text-[#4A4A4A]'
const SECTION = `${WRAP} py-8 sm:py-10`
const PANEL   = 'relative overflow-hidden rounded-[2rem]'

/* ==========================================================================
 * CSS
 * ======================================================================== */
const MKP_CSS = `
.mkp {
  --red:#D11F2E; --red-2:#E6293A; --red-deep:#A8121F; --ink:#0E0E0E; --soft:#FDF1F2; --line:#F3D3D6;
  --ease:cubic-bezier(.2,.8,.2,1);
  -webkit-font-smoothing:antialiased; overflow-x:clip; color:var(--ink);
  font-family:'Inter',ui-sans-serif,system-ui,sans-serif;
  background:
    radial-gradient(70% 36% at 88% 0%, #FDF1F2 0%, transparent 70%),
    radial-gradient(60% 30% at 0% 52%, #FDF7F8 0%, transparent 70%),
    #fff;
}
.mkp .font-serif { font-family:'Playfair Display',Georgia,serif; }
.mkp a:focus-visible, .mkp button:focus-visible { outline:2px solid var(--ink); outline-offset:3px; }

/* ---------- scroll reveals ---------- */
.mkp [data-animate] { will-change:transform,opacity; }
.mkp [data-animate="fade-up"]   { opacity:0; transform:translate3d(0,42px,0); transition:opacity .8s var(--ease), transform .8s var(--ease); }
.mkp [data-animate="fade-down"] { opacity:0; transform:translate3d(0,-28px,0); filter:blur(6px); transition:opacity .8s var(--ease), transform .8s var(--ease), filter .8s var(--ease); }
.mkp [data-animate="fade-right"]{ opacity:0; transform:translate3d(-44px,0,0); transition:opacity .8s var(--ease), transform .8s var(--ease); }
.mkp [data-animate="fade-left"] { opacity:0; transform:translate3d(44px,0,0); transition:opacity .8s var(--ease), transform .8s var(--ease); }
.mkp [data-animate="zoom-in"]   { opacity:0; transform:scale(.93) translate3d(0,14px,0); transition:opacity .9s var(--ease), transform .9s var(--ease); }
.mkp [data-animate="flip-up"]   { opacity:0; transform:perspective(1000px) rotateX(18deg) translateY(36px); transform-origin:50% 100%; transition:opacity .9s var(--ease), transform .9s var(--ease); }
.mkp [data-animate][data-visible="true"] { opacity:1; transform:none; filter:none; }
.mkp [data-animate-stagger] > * { opacity:0; transform:translate3d(0,32px,0); transition:opacity .7s var(--ease), transform .7s var(--ease); }
.mkp [data-animate-stagger][data-visible="true"] > * { opacity:1; transform:none; }

/* ---------- hero copy entrance ---------- */
@keyframes mkp-slide-in { from { opacity:0; transform:translate3d(0,26px,0); } to { opacity:1; transform:none; } }
.mkp .mkp-hero-copy > * { opacity:0; animation:mkp-slide-in .9s var(--ease) forwards; }
.mkp .mkp-hero-copy > *:nth-child(1) { animation-delay:.05s; }
.mkp .mkp-hero-copy > *:nth-child(2) { animation-delay:.18s; }
.mkp .mkp-hero-copy > *:nth-child(3) { animation-delay:.34s; }
.mkp .mkp-hero-copy > *:nth-child(4) { animation-delay:.5s; }

/* ---------- 3D cards ---------- */
.mkp .mkp-card-wrap { perspective:1100px; height: 100%; }
.mkp .mkp-card-3d {
  --rx:0deg; --ry:0deg; --mx:50%; --my:50%;
  position:relative; transform-style:preserve-3d; height: 100%;
  background: #fff;
  transition:transform .55s var(--ease), box-shadow .55s ease, border-color .3s ease;
  box-shadow:0 10px 30px -10px rgba(0,0,0,.08), 0 2px 0 #fff inset;
}
.mkp .mkp-card-3d::before {
  content:''; position:absolute; left:18px; right:18px; top:0; height:2px; z-index:3; pointer-events:none;
  border-radius:0 0 4px 4px; background:linear-gradient(90deg, transparent, var(--red), transparent);
  transform:scaleX(0); transition:transform .6s var(--ease);
}
.mkp .mkp-card-3d::after {
  content:''; position:absolute; inset:0; border-radius:inherit; pointer-events:none; z-index:2;
  background:radial-gradient(240px circle at var(--mx) var(--my), rgba(255,255,255,.85), rgba(253,241,242,.5) 38%, transparent 68%);
  opacity:0; transition:opacity .35s ease;
}
.mkp .mkp-glass {
  background:linear-gradient(145deg, rgba(255,255,255,.88), rgba(255,255,255,.64));
  backdrop-filter:blur(16px) saturate(150%); -webkit-backdrop-filter:blur(16px) saturate(150%);
  border:1px solid rgba(255,255,255,.92);
  box-shadow:0 24px 44px -24px rgba(209,31,46,.15), 0 1px 0 #fff inset;
}
.mkp .mkp-icon {
  background:linear-gradient(145deg,#fff,#FDF1F2); color:var(--red);
  box-shadow:0 1px 0 #fff inset, 0 10px 20px -8px rgba(209,31,46,.3), 0 0 0 1px rgba(209,31,46,.08);
  transition:transform .45s var(--ease), box-shadow .45s ease, background .3s ease, color .3s ease;
}
@media (hover:hover) and (pointer:fine) {
  .mkp .mkp-card-3d:hover { transform:translateY(-8px) rotateX(var(--rx)) rotateY(var(--ry)); box-shadow:0 34px 56px -24px rgba(209,31,46,.22), 0 6px 14px rgba(14,14,14,.04); transition:transform .12s ease-out, box-shadow .45s ease; }
  .mkp .mkp-card-3d:hover::before { transform:scaleX(1); }
  .mkp .mkp-card-3d:hover::after { opacity:.75; }
  .mkp .mkp-card-3d:hover .mkp-icon { transform:translateZ(30px) scale(1.08) rotate(-4deg); background:linear-gradient(145deg,var(--red-2),var(--red-deep)); color:#fff; }
  .mkp .mkp-zoom { transition:transform .9s var(--ease); }
  .mkp .mkp-card-3d:hover .mkp-zoom { transform:scale(1.08); }
}

/* ---------- keyframes ---------- */
@keyframes mkp-float  { 0%,100% { transform:translate3d(0,0,0) rotate(-4deg); } 50% { transform:translate3d(8px,-18px,0) rotate(5deg); } }
@keyframes mkp-bob    { 0%,100% { transform:translate3d(0,0,0); } 50% { transform:translate3d(0,-14px,0); } }
@keyframes mkp-breathe{ 0%,100% { opacity:.4; } 50% { opacity:.95; } }
@keyframes mkp-drift  { 0%,100% { transform:translate3d(0,0,0) scale(1); } 50% { transform:translate3d(26px,-22px,0) scale(1.12); } }
@keyframes mkp-pulse  { 0%,100% { transform:scale(1); } 14% { transform:scale(1.14); } 28% { transform:scale(1); } 42% { transform:scale(1.1); } 56% { transform:scale(1); } }
@keyframes mkp-ping   { 0% { box-shadow:0 0 0 0 rgba(34,197,94,.55); } 100% { box-shadow:0 0 0 8px rgba(34,197,94,0); } }
@keyframes mkp-panel  { from { opacity:0; transform:translate3d(0,16px,0) scale(.985); } to { opacity:1; transform:none; } }
@keyframes mkp-msg    { from { opacity:0; transform:translate3d(0,10px,0) scale(.95); } to { opacity:1; transform:none; } }
@keyframes mkp-dot    { 0%,60%,100% { transform:translateY(0); opacity:.45; } 30% { transform:translateY(-4px); opacity:1; } }
@keyframes mkp-popin  { 0% { transform:scale(0) rotate(-20deg); opacity:0; } 60% { transform:scale(1.2) rotate(6deg); opacity:1; } 100% { transform:scale(1) rotate(0); opacity:1; } }
@keyframes mkp-bar    { from { transform:scaleX(0); } to { transform:scaleX(1); } }
@keyframes mkp-ring   { from { stroke-dashoffset:var(--c); } to { stroke-dashoffset:0; } }
@keyframes mkp-draw   { to { stroke-dashoffset:0; } }
@keyframes mkp-orbit  { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }
@keyframes mkp-ringp  { 0% { transform:scale(.55); opacity:.55; } 100% { transform:scale(1.5); opacity:0; } }
@keyframes mkp-shimmer{ 0% { background-position:-200% 0; } 100% { background-position:200% 0; } }
@keyframes mkp-sheen  { 0%,60% { transform:translateX(-130%); } 85%,100% { transform:translateX(130%); } }

.mkp .mkp-heart { position:absolute; pointer-events:none; z-index:0; color:var(--red); filter:drop-shadow(0 6px 10px rgba(209,31,46,.28)); animation:mkp-float 9s ease-in-out infinite, mkp-breathe 6s ease-in-out infinite; }
.mkp .mkp-orb   { position:absolute; pointer-events:none; z-index:0; border-radius:9999px; filter:blur(30px); background:radial-gradient(circle, rgba(209,31,46,.15), rgba(246,196,209,.08) 55%, transparent 72%); animation:mkp-drift 15s ease-in-out infinite; }
.mkp .mkp-float-soft { animation:mkp-bob 8s ease-in-out infinite; }
.mkp .mkp-float-mid  { animation:mkp-bob 6s ease-in-out infinite; }
.mkp .mkp-beat       { animation:mkp-pulse 3.2s ease-in-out infinite; transform-origin:center; }
.mkp .mkp-online     { animation:mkp-ping 1.8s ease-out infinite; }
.mkp .mkp-scroll { scrollbar-width:none; }
.mkp .mkp-scroll::-webkit-scrollbar { display:none; }
.mkp .mkp-panel-in { animation:mkp-panel .55s var(--ease) both; }
.mkp .mkp-msg-in   { animation:mkp-msg .45s var(--ease) both; }
.mkp .mkp-dot      { display:inline-block; height:6px; width:6px; border-radius:9999px; background:var(--red); animation:mkp-dot 1.1s ease-in-out infinite; }
.mkp .mkp-popin    { animation:mkp-popin .6s var(--ease) both; }
.mkp .mkp-bar      { transform-origin:left; animation:mkp-bar 5s linear forwards; }
.mkp .mkp-ring-go  { animation:mkp-ring 5s linear forwards; }
.mkp .mkp-draw     { stroke-dasharray:1; stroke-dashoffset:1; animation:mkp-draw 2.2s var(--ease) .5s forwards; }
.mkp .mkp-orbit     { animation:mkp-orbit var(--dur,60s) linear infinite; }
.mkp .mkp-orbit-rev { animation:mkp-orbit var(--dur,60s) linear infinite reverse; }
.mkp .mkp-ring-pulse { animation:mkp-ringp 4.2s ease-out infinite; animation-delay:var(--d,0s); }

/* ---------- buttons ---------- */
.mkp .mkp-btn {
  --mx:0px; --my:0px; --lift:0px; --press:1;
  position:relative; overflow:hidden; isolation:isolate;
  transform:translate3d(var(--mx), calc(var(--my) + var(--lift)), 0) scale(var(--press));
  transition:transform .3s var(--ease), box-shadow .3s var(--ease), background .3s ease, color .3s ease, border-color .3s ease;
  will-change:transform;
}
.mkp .mkp-btn::after { content:''; position:absolute; inset:0; z-index:-1; pointer-events:none; background:linear-gradient(110deg, transparent 30%, rgba(255,255,255,.45) 50%, transparent 70%); transform:translateX(-130%); transition:transform .8s ease; }
@media (hover:hover) {
  .mkp .mkp-btn:hover { --lift:-3px; }
  .mkp .mkp-btn:hover::after { transform:translateX(130%); }
  .mkp .mkp-btn:hover svg.mkp-arrow { transform:translateX(4px); }
}
.mkp .mkp-btn:active { --press:.96; --lift:0px; }
.mkp .mkp-btn svg.mkp-arrow { transition:transform .3s var(--ease); }

/* ---------- accordion ---------- */
.mkp .mkp-acc { display:grid; grid-template-rows:0fr; transition:grid-template-rows .45s var(--ease); }
.mkp .mkp-acc[data-open="true"] { grid-template-rows:1fr; }
.mkp .mkp-acc > div { overflow:hidden; visibility:hidden; transition:visibility .45s; }
.mkp .mkp-acc[data-open="true"] > div { visibility:visible; }

/* ---------- flip card ---------- */
.mkp .mkp-flip { perspective:1000px; }
.mkp .mkp-flip-in { position:relative; height:100%; transform-style:preserve-3d; transition:transform .75s var(--ease); }
.mkp .mkp-flip[data-flipped="true"] .mkp-flip-in { transform:rotateY(180deg); }
@media (hover:hover) and (pointer:fine) { .mkp .mkp-flip:hover .mkp-flip-in { transform:rotateY(180deg); } }
.mkp .mkp-face { position:absolute; inset:0; backface-visibility:hidden; -webkit-backface-visibility:hidden; }
.mkp .mkp-face-back { transform:rotateY(180deg); }

/* ---------- hero art parallax layers ---------- */
.mkp .mkp-art { --px:0; --py:0; --sp:0; perspective:1200px; }
.mkp .mkp-layer {
  translate:calc(var(--px) * var(--d, 0) * 1px) calc(var(--py) * var(--d, 0) * 1px - var(--sp) * var(--s, 0) * 1px);
  transition:translate .25s ease-out; will-change:translate;
}
.mkp .mkp-hero-tile { transition:transform .5s var(--ease), box-shadow .5s ease; }
@media (hover:hover) { .mkp .mkp-art:hover .mkp-hero-tile { transform:translateZ(20px); } }

/* journey nodes + fan cards */
.mkp .mkp-fan-card { transform:translateX(var(--tx)) rotate(var(--r)); transition:transform .8s var(--ease); }
@media (hover:hover) { .mkp .mkp-art:hover .mkp-fan-card { transform:translateX(calc(var(--tx) * 1.3)) translateY(-8px) rotate(calc(var(--r) * 1.3)); } }

/* ---------- animated CTA band (White/Red matching Landing.jsx) ---------- */
.mkp .cta-band {
  position:relative; overflow:hidden; isolation:isolate;
  background: #FDF1F2; /* Soft pink/red from the image */
  border: 1px solid #F3D3D6;
  box-shadow: 0 8px 30px rgba(209,31,46,.06);
  transition: box-shadow .3s ease;
}
.mkp .cta-band:hover {
  box-shadow: 0 18px 44px rgba(209,31,46,.12);
}
.mkp .cta-slide { opacity:0; }
.mkp [data-visible="true"] .cta-slide { animation:mkp-slide-in .9s var(--ease) both; }
.mkp [data-visible="true"] .cta-slide:nth-child(2) { animation-delay:.15s; }

/* ---------- misc surfaces ---------- */
.mkp .mkp-stat { transition:transform .4s var(--ease), background .4s ease, border-color .4s ease; }
@media (hover:hover) { .mkp .mkp-stat:hover { transform:translateY(-6px); background:rgba(255,255,255,.09); border-color:rgba(209,31,46,.6); } }
.mkp .mkp-chip-tag { transition:transform .3s ease, background .3s ease, color .3s ease, border-color .3s ease, box-shadow .3s ease; }
@media (hover:hover) { .mkp .mkp-chip-tag:hover { transform:translateY(-3px); background:var(--red); color:#fff; border-color:var(--red); box-shadow:0 14px 24px -10px rgba(209,31,46,.55); } }
.mkp .mkp-sheen { position:relative; overflow:hidden; }
.mkp .mkp-sheen::after { content:''; position:absolute; inset:0; pointer-events:none; background:linear-gradient(115deg, transparent 38%, rgba(255,255,255,.7) 50%, transparent 62%); transform:translateX(-130%); animation:mkp-sheen 6s ease-in-out 2s infinite; }

@media (max-width:767px) { .mkp .mkp-layer { translate:none !important; } }
@media (prefers-reduced-motion: reduce) {
  .mkp *, .mkp *::before, .mkp *::after { transition-duration:.01ms !important; animation:none !important; }
  .mkp [data-animate], .mkp [data-animate-stagger] > * { opacity:1 !important; transform:none !important; filter:none !important; }
  .mkp .mkp-hero-copy > *, .mkp .cta-slide { opacity:1 !important; transform:none !important; }
  .mkp .mkp-card-3d:hover { transform:none !important; }
  .mkp .mkp-heart, .mkp .mkp-orb { display:none; }
  .mkp .mkp-layer { translate:none !important; }
  .mkp .mkp-ring-pulse { display:none; }
}
`

/* ==========================================================================
 * HOOKS
 * ======================================================================== */
function prefersReduced() {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}
const reduced = prefersReduced

function useCardTilt() {
  const onPointerMove = useCallback((e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return
    const card = e.target.closest?.('.mkp-card-3d')
    if (!card) return
    const r = card.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    const MAX = r.width > 640 ? 3 : 7
    card.style.setProperty('--ry', `${((px - 0.5) * 2 * MAX).toFixed(2)}deg`)
    card.style.setProperty('--rx', `${((0.5 - py) * 2 * MAX).toFixed(2)}deg`)
    card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
    card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
  }, [])
  const onPointerOut = useCallback((e) => {
    const card = e.target.closest?.('.mkp-card-3d')
    if (!card || card.contains(e.relatedTarget)) return
    card.style.setProperty('--rx', '0deg')
    card.style.setProperty('--ry', '0deg')
  }, [])
  return { onPointerMove, onPointerOut }
}

function useRevealOnScroll() {
  useEffect(() => {
    const nodes = document.querySelectorAll('.mkp [data-animate], .mkp [data-animate-stagger], .mkp .mkp-card-3d')
    if (prefersReduced() || typeof IntersectionObserver === 'undefined') {
      nodes.forEach((n) => n.setAttribute('data-visible', 'true'))
      return undefined
    }
    const timers = []
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          const el = entry.target
          const delay = parseInt(el.getAttribute('data-delay') || '0', 10)
          const step = parseInt(el.getAttribute('data-stagger-step') || '0', 10)
          if (step) Array.from(el.children).forEach((c, i) => { c.style.transitionDelay = `${i * step}ms` })
          timers.push(setTimeout(() => el.setAttribute('data-visible', 'true'), delay))
          io.unobserve(el)
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    )
    nodes.forEach((n) => io.observe(n))
    return () => { io.disconnect(); timers.forEach(clearTimeout) }
  }, [])
}

function useMagnetic(strength = 0.18) {
  const onPointerMove = useCallback((e) => {
    if (prefersReduced() || (e.pointerType && e.pointerType !== 'mouse')) return
    const b = e.currentTarget
    const r = b.getBoundingClientRect()
    b.style.setProperty('--mx', `${((e.clientX - r.left - r.width / 2) * strength).toFixed(1)}px`)
    b.style.setProperty('--my', `${((e.clientY - r.top - r.height / 2) * strength).toFixed(1)}px`)
  }, [strength])
  const onPointerLeave = useCallback((e) => {
    e.currentTarget.style.setProperty('--mx', '0px')
    e.currentTarget.style.setProperty('--my', '0px')
  }, [])
  return { onPointerMove, onPointerLeave }
}

function useHeroParallax() {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el || prefersReduced()) return undefined
    let moveRaf = 0
    let scrollRaf = 0
    const onMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return
      const r = el.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width - 0.5
      const py = (e.clientY - r.top) / r.height - 0.5
      cancelAnimationFrame(moveRaf)
      moveRaf = requestAnimationFrame(() => {
        el.style.setProperty('--px', px.toFixed(3))
        el.style.setProperty('--py', py.toFixed(3))
      })
    }
    const onLeave = () => {
      cancelAnimationFrame(moveRaf)
      el.style.setProperty('--px', '0')
      el.style.setProperty('--py', '0')
    }
    const onScroll = () => {
      cancelAnimationFrame(scrollRaf)
      scrollRaf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect()
        const p = Math.max(0, Math.min(1, -r.top / (r.height + 120)))
        el.style.setProperty('--sp', p.toFixed(3))
      })
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(moveRaf)
      cancelAnimationFrame(scrollRaf)
    }
  }, [])
  return ref
}

function useInView({ threshold = 0.25, rootMargin = '0px' } = {}) {
  const ref = useRef(null)
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined' || reduced())
  useEffect(() => {
    if (inView) return undefined
    const el = ref.current
    if (!el) return undefined
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); io.disconnect() } }, { threshold, rootMargin })
    io.observe(el)
    return () => io.disconnect()
  }, [inView, threshold, rootMargin])
  return [ref, inView]
}

/* ==========================================================================
 * SHARED PRIMITIVES
 * ======================================================================== */
function Card({ as: Tag = 'div', className = '', wrapClassName = '', tone = 'plain', padded = true, children, ...rest }) {
  const look = {
    plain: 'border-[#EAE6E1] bg-white',
    pink:  'border-[#F3D3D6] bg-gradient-to-br from-white to-[#FDF1F2]',
    dark:  'border-white/10 bg-[#0E0E0E] text-white',
  }[tone]
  return (
    <div className={`mkp-card-wrap ${wrapClassName}`}>
      <Tag {...rest} className={`mkp-card-3d rounded-3xl border ${look} ${padded ? 'p-5' : ''} ${className}`}>
        {children}
      </Tag>
    </div>
  )
}

function Dreamscape({ hearts = [], orbs = [] }) {
  return (
    <>
      {orbs.map(([cls, size, delay], i) => (
        <span key={`o${i}`} aria-hidden="true" className={`mkp-orb ${cls}`} style={{ width: size, height: size, animationDelay: `${delay}s` }} />
      ))}
      {hearts.map(([cls, size, delay], i) => (
        <Heart key={`h${i}`} size={size} fill="currentColor" aria-hidden="true" className={`mkp-heart ${cls}`} style={{ animationDelay: `${delay}s, ${delay / 2}s` }} />
      ))}
    </>
  )
}

function Eyebrow({ children, center = false, dark = false }) {
  return (
    <span className={`inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.18em] ${dark ? 'text-[#FF6B8E]' : 'text-[#D11F2E]'}`}>
      {children}
      {!center && <span className={`h-px w-10 ${dark ? 'bg-[#FF6B8E]/60' : 'bg-[#D11F2E]/60'}`} aria-hidden="true" />}
    </span>
  )
}

function Primary({ children, onClick, to, className = '' }) {
  const mag = useMagnetic()
  const cls = `mkp-btn inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-[#D11F2E] px-7 py-2.5 text-sm font-bold text-white shadow-[0_16px_30px_-10px_rgba(209,31,46,0.5)] hover:bg-[#A8121F] hover:shadow-[0_22px_36px_-10px_rgba(209,31,46,0.6)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0E0E] focus-visible:ring-offset-2 max-sm:flex-1 ${className}`
  if (to) return <Link to={to} className={cls} {...mag}>{children}</Link>
  return <button type="button" onClick={onClick} className={cls} {...mag}>{children}</button>
}

function Ghost({ children, onClick, to, onDark = false }) {
  const mag = useMagnetic()
  const cls = onDark
    ? 'mkp-btn inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full border-2 border-white/25 bg-white/5 px-6 py-2.5 text-sm font-bold text-white backdrop-blur hover:border-white hover:bg-white hover:text-[#0E0E0E] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0E0E] max-sm:flex-1'
    : 'mkp-btn inline-flex min-h-[50px] items-center justify-center gap-2 rounded-full border-2 border-[#EAE6E1] bg-white px-6 py-2.5 text-sm font-bold text-[#0E0E0E] shadow-[0_10px_24px_-14px_rgba(0,0,0,.15)] hover:border-[#D11F2E] hover:text-[#A8121F] hover:shadow-[0_16px_32px_-12px_rgba(209,31,46,.25)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0E0E] focus-visible:ring-offset-2 max-sm:flex-1'
  if (to) return <Link to={to} className={cls} {...mag}>{children}</Link>
  return <button type="button" onClick={onClick} className={cls} {...mag}>{children}</button>
}

function SectionHead({ eyebrow, title, accent, text, className = 'mb-8', center = true, dark = false }) {
  return (
    <div data-animate="fade-down" className={`${center ? 'mx-auto max-w-3xl text-center' : ''} ${className}`}>
      {eyebrow && <div className="mb-2"><Eyebrow center={center} dark={dark}>{eyebrow}</Eyebrow></div>}
      <h2 className={`${H2} ${dark ? 'text-white' : 'text-[#0E0E0E]'}`}>
        {title}{accent && <> <span className={`italic ${dark ? 'text-[#FF6B8E]' : 'text-[#A8121F]'}`}>{accent}</span></>}
      </h2>
      <div className={`${center ? 'mx-auto' : ''} mt-3 flex w-fit items-center gap-2`} aria-hidden="true">
        <span className="h-px w-12 bg-gradient-to-r from-transparent to-[#D11F2E]" />
        <Heart size={12} fill="#D11F2E" className="mkp-beat text-[#D11F2E]" />
        <span className="h-px w-12 bg-gradient-to-l from-transparent to-[#D11F2E]" />
      </div>
      {text && <p className={`${center ? 'mx-auto' : ''} mt-3 max-w-xl text-base leading-relaxed ${dark ? 'text-white/70' : 'text-[#4A4A4A]'}`}>{text}</p>}
    </div>
  )
}

function IconTile({ Icon, round = false, big = false }) {
  const size = big ? 'h-16 w-16' : 'h-12 w-12'
  return (
    <div className={`mkp-icon grid ${size} shrink-0 place-items-center ${round ? 'rounded-full' : 'rounded-2xl'}`}>
      <Icon size={big ? 28 : 22} aria-hidden="true" />
    </div>
  )
}

function Accordion({ items, initial = 0 }) {
  const [open, setOpen] = useState(initial)
  const uid = useId()
  return (
    <div className="grid gap-3">
      {items.map(({ q, a }, i) => {
        const isOpen = open === i
        const bid = `${uid}-b${i}`
        const pid = `${uid}-p${i}`
        return (
          <div key={q} className={`mkp-glass overflow-hidden rounded-2xl transition-shadow duration-300 ${isOpen ? 'shadow-[0_24px_44px_-22px_rgba(209,31,46,.3)]' : ''}`}>
            <h3>
              <button type="button" id={bid} aria-expanded={isOpen} aria-controls={pid} onClick={() => setOpen(isOpen ? -1 : i)}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-extrabold text-[#0E0E0E] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0E0E0E]">
                {q}
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full transition duration-300 ${isOpen ? 'rotate-180 bg-[#D11F2E] text-white' : 'bg-[#FDF1F2] text-[#D11F2E]'}`}>
                  <ChevronDown size={16} aria-hidden="true" />
                </span>
              </button>
            </h3>
            <div id={pid} role="region" aria-labelledby={bid} data-open={isOpen} className="mkp-acc">
              <div><p className="px-5 pb-5 text-sm leading-relaxed text-[#555]">{a}</p></div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Layer({ className = '', d = 0, s = 0, style, children }) {
  return <div className={`mkp-layer absolute ${className}`} style={{ '--d': d, '--s': s, ...style }}>{children}</div>
}
function ArtStage({ children, className = '' }) {
  return <div className={`relative h-[400px] w-full sm:h-[460px] md:h-[520px] ${className}`}>{children}</div>
}

/* ==========================================================================
 * ABOVE-THE-FOOTER CTA (Exact match to image)
 * ======================================================================== */
function AboveFooterCTA({ title, accent, text, primary }) {
  const to = primary?.to || '/register'
  const mag = useMagnetic()
  
  return (
    <section data-animate="zoom-in" className={`${WRAP} pb-12 pt-8`}>
      <div className="cta-band relative overflow-hidden rounded-[2rem] px-7 py-8 sm:px-12 sm:py-10 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="cta-slide text-center sm:text-left">
          <h2 className="font-serif text-[clamp(1.6rem,3vw,2.2rem)] font-medium leading-[1.12] text-[#0E0E0E]">
            {title} <span className="italic text-[#D11F2E]">{accent}</span>
          </h2>
          <p className="mt-2 text-sm text-[#6B6B6B]">{text}</p>
        </div>
        <div className="cta-slide shrink-0">
          <Link 
            to={to} 
            className="mkp-btn inline-flex h-[48px] items-center justify-center gap-2 rounded-full border border-[#EAE6E1] bg-white px-7 text-sm font-bold text-[#0E0E0E] shadow-[0_6px_20px_-6px_rgba(0,0,0,0.1)] hover:text-[#D11F2E] hover:border-[#D11F2E]"
            {...mag}
          >
            {primary?.label || 'Join ROAD Today'} 
            <ArrowRight size={15} className="mkp-arrow" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}

/* ==========================================================================
 * DEMOS (all interactions preserved)
 * ======================================================================== */
const IMGS = [
  '/assets/images/1516589178581-6cd7833ae3b2.jpg',
  '/assets/images/1521737604893-d14cc237f11d.jpg',
  '/assets/images/1493804714600-6edb1cd93080.jpg',
  '/assets/images/1511795409834-ef04bbd61622.jpg',
]
const EASE = 'ease-[cubic-bezier(.2,.8,.2,1)]'

function DemoFrame({ children, className = '' }) {
  return (
    <div className={`mkp-card-wrap ${className}`}>
      <div className="mkp-card-3d relative overflow-hidden rounded-3xl border border-[#F3D3D6] bg-white p-4 pt-11 sm:p-6 sm:pt-12">
        <span className="absolute left-4 top-4 z-[4] flex gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-[#D11F2E]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#0E0E0E]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#EAE6E1]" />
        </span>
        <span className="absolute right-3 top-3 z-[4] inline-flex items-center gap-1 rounded-full border border-[#F3D3D6] bg-[#FDF1F2] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#A8121F]">
          <Info size={10} aria-hidden="true" /> Illustrative preview
        </span>
        <div className="relative z-[1]">{children}</div>
      </div>
    </div>
  )
}

function SmallBtn({ children, onClick, primary = false, label }) {
  return (
    <button type="button" onClick={onClick} aria-label={label}
      className={`mkp-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-5 py-2 text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0E0E] focus-visible:ring-offset-2 ${primary ? 'bg-[#D11F2E] text-white shadow-[0_12px_24px_-10px_rgba(209,31,46,.5)] hover:bg-[#A8121F]' : 'border-2 border-[#EAE6E1] bg-white text-[#0E0E0E] shadow-[0_10px_24px_-14px_rgba(0,0,0,.15)] hover:border-[#D11F2E] hover:text-[#A8121F]'}`}>
      {children}
    </button>
  )
}

function Avatar({ src, className = '' }) {
  return <img src={src} alt="" loading="lazy" decoding="async" className={`rounded-full border-[3px] border-white object-cover shadow-md ${className}`} />
}

const PROFILES = [
  { name: 'Amina', age: 29, city: 'Kigali', match: 91, tags: ['Travel', 'Coffee', 'Wellness'], img: IMGS[0] },
  { name: 'Jonas', age: 31, city: 'Nairobi', match: 84, tags: ['Food', 'Culture', 'Music'], img: IMGS[1] },
  { name: 'Lea', age: 27, city: 'Brussels', match: 78, tags: ['Hiking', 'Books'], img: IMGS[2] },
]

export function DiscoveryDemo() {
  const [a, setA] = useState(0)
  const [open, setOpen] = useState(false)
  const n = PROFILES.length
  const next = () => { setOpen(false); setA((v) => (v + 1) % n) }
  return (
    <DemoFrame>
      <div className="relative mx-auto h-[350px] w-full max-w-[290px]" style={{ perspective: 1000 }}>
        {PROFILES.map((p, i) => {
          const pos = (i - a + n) % n
          return (
            <article key={p.name} aria-hidden={pos !== 0}
              style={{ transform: `translate3d(0,${pos * 16}px,${-pos * 40}px) scale(${1 - pos * .05})`, zIndex: 10 - pos, opacity: 1 - pos * .2 }}
              className={`absolute inset-0 overflow-hidden rounded-3xl border-4 border-white bg-[#FDF1F2] shadow-[0_26px_44px_-22px_rgba(209,31,46,.4)] transition-[transform,opacity] duration-500 ${EASE}`}>
              <img src={p.img} alt="" loading="lazy" decoding="async" className={`absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ${pos === 0 ? 'scale-105' : 'scale-100'}`} />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E0E]/80 via-[#0E0E0E]/10 to-transparent" aria-hidden="true" />
              <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-extrabold text-[#D11F2E]"><Heart size={11} fill="currentColor" aria-hidden="true" /> {p.match}% match</span>
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <p className="font-serif text-2xl font-bold leading-tight">{p.name}, {p.age}</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-white/85"><MapPin size={12} aria-hidden="true" /> {p.city}</p>
                <div className={`grid transition-[grid-template-rows,opacity] duration-500 ${EASE} ${open && pos === 0 ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                  <ul className="flex flex-wrap gap-1.5 overflow-hidden pt-2">
                    {p.tags.map((t) => <li key={t} className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold backdrop-blur">{t}</li>)}
                  </ul>
                </div>
              </div>
            </article>
          )
        })}
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <SmallBtn onClick={() => setOpen((v) => !v)}>{open ? 'Hide interests' : 'Show interests'}</SmallBtn>
        <SmallBtn primary onClick={next}>Next profile <ArrowRight size={15} aria-hidden="true" /></SmallBtn>
      </div>
    </DemoFrame>
  )
}

const STORIES = [
  { name: 'Amina', img: IMGS[0], caption: 'Sunday market walk' },
  { name: 'Jonas', img: IMGS[1], caption: 'Trying a new recipe' },
  { name: 'Lea', img: IMGS[2], caption: 'Sunrise hike' },
  { name: 'Grace', img: IMGS[3], caption: 'Coffee with friends' },
]
const RING_R = 29
const RING_C = 2 * Math.PI * RING_R

export function StoriesDemo() {
  const [ref, inView] = useInView({ threshold: 0.3 })
  const [a, setA] = useState(0)
  const rm = reduced()
  const advance = () => setA((v) => (v + 1) % STORIES.length)
  const s = STORIES[a]
  return (
    <DemoFrame>
      <div ref={ref}>
        <div className="flex justify-center gap-3 sm:gap-4" role="group" aria-label="Story previews">
          {STORIES.map((st, i) => (
            <button key={st.name} type="button" onClick={() => setA(i)} aria-pressed={i === a} aria-label={`View ${st.name}'s story`}
              className="group flex flex-col items-center gap-1.5 rounded-2xl p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0E0E]">
              <span className="relative grid h-[68px] w-[68px] place-items-center">
                <svg viewBox="0 0 68 68" className="absolute inset-0 -rotate-90" aria-hidden="true">
                  <circle cx="34" cy="34" r={RING_R} fill="none" stroke="#F3D3D6" strokeWidth="4" />
                  <circle key={`${i}-${a}`} cx="34" cy="34" r={RING_R} fill="none" stroke="#D11F2E" strokeWidth="4" strokeLinecap="round"
                    strokeDasharray={RING_C} className={i === a && inView && !rm ? 'mkp-ring-go' : ''}
                    style={{ '--c': RING_C, strokeDashoffset: i < a || (i === a && (rm || !inView)) ? 0 : RING_C }} />
                </svg>
                <img src={st.img} alt="" loading="lazy" decoding="async" className="h-[54px] w-[54px] rounded-full border-2 border-white object-cover transition-transform duration-300 group-hover:scale-110" />
              </span>
              <span className={`text-xs font-bold ${i === a ? 'text-[#D11F2E]' : 'text-[#555]'}`}>{st.name}</span>
            </button>
          ))}
        </div>
        <div className="relative mx-auto mt-5 aspect-[4/5] w-full max-w-[250px] overflow-hidden rounded-3xl border-4 border-white shadow-[0_26px_44px_-22px_rgba(209,31,46,.4)]">
          <img key={s.name} src={s.img} alt={`${s.name}'s sample story: ${s.caption}`} loading="lazy" decoding="async" className="mkp-panel-in absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E0E]/70 via-transparent to-[#0E0E0E]/30" aria-hidden="true" />
          <div className="absolute inset-x-3 top-3 h-1 overflow-hidden rounded-full bg-white/35" aria-hidden="true">
            <div key={a} onAnimationEnd={advance} className={`h-full w-full rounded-full bg-white ${inView && !rm ? 'mkp-bar' : ''}`} style={inView && !rm ? undefined : { transform: 'scaleX(1)' }} />
          </div>
          <div className="absolute inset-x-3 top-6 flex items-center gap-2 text-white">
            <img src={s.img} alt="" className="h-7 w-7 rounded-full border-2 border-white object-cover" loading="lazy" />
            <span className="text-xs font-extrabold">{s.name}</span>
          </div>
          <p className="absolute inset-x-3 bottom-3 text-sm font-semibold text-white">{s.caption}</p>
        </div>
      </div>
    </DemoFrame>
  )
}

export function MatchDemo() {
  const [ref, inView] = useInView({ threshold: 0.4 })
  const [met, setMet] = useState(() => reduced())
  const [run, setRun] = useState(0)
  useEffect(() => {
    if (!inView || reduced()) return undefined
    const t = setTimeout(() => setMet(true), 700)
    return () => clearTimeout(t)
  }, [inView, run])
  const replay = () => { if (!reduced()) setMet(false); setRun((v) => v + 1) }
  const card = (p, side) => (
    <div className={`w-[42%] max-w-[150px] shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-[0_22px_36px_-18px_rgba(209,31,46,.4)] transition-transform duration-[1100ms] ${EASE}`}
      style={{ transform: `translateX(${met ? 0 : side * 60}px) rotate(${met ? side * 5 : side * 12}deg)`, zIndex: 2 }}>
      <div className="aspect-[3/4] overflow-hidden bg-[#FDF1F2]"><img src={p.img} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" /></div>
      <p className="px-2.5 py-2 text-xs font-extrabold text-[#0E0E0E]">{p.name}, {p.age}</p>
    </div>
  )
  return (
    <DemoFrame>
      <div ref={ref} className="py-2">
        <div className="relative flex items-center justify-center">
          {card(PROFILES[0], -1)}
          <div className="relative z-[3] -mx-3 grid h-14 w-14 shrink-0 place-items-center">
            {met && <span aria-hidden="true" className="mkp-popin absolute inset-0 rounded-full bg-[#D11F2E]/15" />}
            <span className={`grid h-12 w-12 place-items-center rounded-full border border-[#F3D3D6] bg-white shadow-xl transition duration-500 ${met ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`}>
              <Heart size={22} fill="#D11F2E" className={`text-[#D11F2E] ${met ? 'mkp-beat' : ''}`} aria-hidden="true" />
            </span>
          </div>
          {card(PROFILES[1], 1)}
        </div>
        <div className={`mt-5 text-center transition-all duration-700 ${met ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`} aria-live="polite">
          <p className="font-serif text-xl font-bold text-[#D11F2E]">It is a match</p>
          <p className="mt-0.5 text-sm text-[#555]">Both people said yes. Now you can say hello.</p>
        </div>
        <div className="mt-4 flex justify-center"><SmallBtn onClick={replay}><RotateCcw size={14} aria-hidden="true" /> Replay</SmallBtn></div>
      </div>
    </DemoFrame>
  )
}

export function IntroductionDemo() {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (step !== 1) return undefined
    const t = setTimeout(() => setStep(2), 1800)
    return () => clearTimeout(t)
  }, [step])
  const msg = ['You decide who can reach you.', 'Waiting for a reply. Nothing is sent without consent.', 'Accepted. You can now message each other.'][step]
  return (
    <DemoFrame>
      <div className="mx-auto max-w-sm py-2">
        <div className="flex items-center">
          <div className="text-center"><Avatar src={IMGS[3]} className="h-16 w-16" /><p className="mt-1 text-xs font-bold">You</p></div>
          <div className="relative mx-2 h-10 flex-1" aria-hidden="true">
            <div className="absolute left-0 right-0 top-1/2 h-0.5 -translate-y-1/2 bg-[#F3D3D6]" />
            <div className={`absolute left-0 top-1/2 h-0.5 -translate-y-1/2 origin-left bg-[repeating-linear-gradient(90deg,#D11F2E_0_6px,transparent_6px_10px)] transition-[width] duration-[1600ms] ${EASE}`} style={{ width: ['0%', '55%', '100%'][step] }} />
            <span className={`absolute left-1/2 top-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[#F3D3D6] bg-white shadow-md transition duration-500 ${step === 2 ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`}>
              <Heart size={16} fill="#D11F2E" className="text-[#D11F2E]" />
            </span>
          </div>
          <div className="text-center"><Avatar src={IMGS[0]} className="h-16 w-16" /><p className="mt-1 text-xs font-bold">Amina</p></div>
        </div>
        <div className="mkp-glass mt-5 rounded-2xl p-4 text-center" aria-live="polite">
          <p key={step} className="mkp-msg-in text-sm font-semibold text-[#0E0E0E]">{msg}</p>
        </div>
        <div className="mt-4 flex justify-center gap-3">
          {step === 0 && <SmallBtn primary onClick={() => setStep(1)}><Send size={14} aria-hidden="true" /> Send introduction</SmallBtn>}
          {step === 1 && <span className="inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-[#A8121F]"><span className="mkp-dot" /><span className="mkp-dot [animation-delay:.15s]" /><span className="mkp-dot [animation-delay:.3s]" /> Pending</span>}
          {step === 2 && <><span className="mkp-popin inline-flex min-h-[44px] items-center gap-1.5 text-sm font-extrabold text-green-700"><Check size={16} aria-hidden="true" /> Connected</span><SmallBtn onClick={() => setStep(0)}><RotateCcw size={14} aria-hidden="true" /> Replay</SmallBtn></>}
        </div>
      </div>
    </DemoFrame>
  )
}

const SCRIPT = [
  { from: 'them', text: 'Hi! Your coffee walk story made me smile.' },
  { from: 'me', text: 'Thank you! Would you join the next one?' },
  { from: 'them', text: 'I would love that.' },
]

export function MessagingDemo() {
  const [ref, inView] = useInView({ threshold: 0.35 })
  const [shown, setShown] = useState(() => (reduced() ? SCRIPT.length : 0))
  const [typing, setTyping] = useState(false)
  const [run, setRun] = useState(0)
  const replay = () => { if (!reduced()) { setShown(0); setTyping(false) } setRun((v) => v + 1) }
  useEffect(() => {
    if (!inView || reduced()) return undefined
    const timers = []
    let t = 600
    SCRIPT.forEach((m, i) => {
      if (m.from === 'them') { timers.push(setTimeout(() => setTyping(true), t)); t += 1300 }
      timers.push(setTimeout(() => { setTyping(false); setShown(i + 1) }, t))
      t += 1000
    })
    return () => timers.forEach(clearTimeout)
  }, [inView, run])
  return (
    <DemoFrame>
      <div ref={ref} className="mx-auto max-w-sm">
        <div className="flex items-center gap-3 border-b border-[#EAE6E1] pb-3">
          <Avatar src={IMGS[0]} className="h-10 w-10" />
          <div><p className="text-sm font-extrabold">Amina</p><p className="flex items-center gap-1.5 text-xs font-semibold text-[#555]"><span className="mkp-online h-2 w-2 rounded-full bg-green-500" aria-hidden="true" /> Online</p></div>
        </div>
        <div className="flex min-h-[210px] flex-col gap-2.5 py-4" aria-label="Sample conversation">
          {SCRIPT.slice(0, shown).map((m, i) => (
            <p key={i} className={`mkp-msg-in max-w-[82%] rounded-2xl px-3.5 py-2 text-sm leading-snug ${m.from === 'me' ? 'self-end rounded-br-md bg-[#D11F2E] text-white' : 'self-start rounded-bl-md bg-[#FDF1F2] text-[#0E0E0E]'}`}>{m.text}</p>
          ))}
          {typing && <p className="mkp-msg-in flex w-fit items-center gap-1 self-start rounded-2xl rounded-bl-md bg-[#FDF1F2] px-3.5 py-3" aria-label="Typing"><span className="mkp-dot" /><span className="mkp-dot [animation-delay:.15s]" /><span className="mkp-dot [animation-delay:.3s]" /></p>}
        </div>
        <div className="flex justify-center"><SmallBtn onClick={replay}><RotateCcw size={14} aria-hidden="true" /> Replay</SmallBtn></div>
      </div>
    </DemoFrame>
  )
}

const ADS = [
  { img: '/assets/images/1517248135467-4c7edcad34c4.jpg', title: 'A local offer from a verified provider', sub: 'Sample sponsored card' },
  { img: '/assets/images/1449965408869-eaa3f722e40d.jpg', title: 'Experiences near you, hosted locally', sub: 'Sample sponsored card' },
]

export function AdDemo() {
  const [ref, inView] = useInView({ threshold: 0.3 })
  const [a, setA] = useState(0)
  useEffect(() => {
    if (!inView || reduced()) return undefined
    const t = setInterval(() => setA((v) => (v + 1) % ADS.length), 4500)
    return () => clearInterval(t)
  }, [inView])
  return (
    <DemoFrame>
      <div ref={ref} className="mx-auto max-w-sm">
        <article className="overflow-hidden rounded-3xl border-2 border-dashed border-[#F3D3D6] bg-white shadow-[0_22px_38px_-24px_rgba(209,31,46,.3)]">
          <div className="relative aspect-[16/10] bg-[#FDF1F2]">
            {ADS.map((ad, i) => (
              <img key={ad.img} src={ad.img} alt={i === a ? ad.title : ''} aria-hidden={i !== a} loading="lazy" decoding="async"
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${i === a ? 'opacity-100' : 'opacity-0'}`} />
            ))}
            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#0E0E0E] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white"><Ticket size={11} aria-hidden="true" /> Sponsored</span>
          </div>
          <div className="p-4">
            <p key={a} className="mkp-msg-in font-serif text-lg font-bold leading-tight">{ADS[a].title}</p>
            <p className="mt-1 text-xs font-semibold text-[#555]">{ADS[a].sub}. Always labelled, never mixed with profiles.</p>
            <div className="mt-3 flex items-center justify-between">
              <div className="flex gap-2" role="group" aria-label="Choose card">
                {ADS.map((ad, i) => (
                  <button key={ad.img} type="button" aria-label={`Show card ${i + 1}`} aria-pressed={i === a} onClick={() => setA(i)}
                    className="grid h-6 w-6 place-items-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0E0E]"><span className={`h-2 rounded-full transition-all duration-300 ${i === a ? 'w-6 bg-[#D11F2E]' : 'w-2 bg-[#F3D3D6]'}`} /></button>
                ))}
              </div>
              <span className="text-sm font-bold text-[#D11F2E]">View offer</span>
            </div>
          </div>
        </article>
      </div>
    </DemoFrame>
  )
}

const FANTASY = [
  { Icon: Sparkles, title: 'Icebreaker', back: 'A light, playful question that makes the first hello easy.' },
  { Icon: Heart, title: 'This or that', back: 'Quick choices that reveal taste, humour and common ground.' },
  { Icon: Users, title: 'Shared wish', back: 'Pick something you would both like to do and plan it together.' },
]

export function FantasyDemo() {
  const [flipped, setFlipped] = useState([false, false, false])
  const toggle = (i) => setFlipped((f) => f.map((v, j) => (j === i ? !v : v)))
  return (
    <DemoFrame>
      <p className="mb-4 text-center text-sm font-semibold text-[#555]">Tap or hover a card to flip it</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {FANTASY.map(({ Icon, title, back }, i) => (
          <div key={title} className="mkp-flip h-[170px]" data-flipped={flipped[i]}>
            <button type="button" onClick={() => toggle(i)} aria-pressed={flipped[i]} aria-label={`${title}: ${back}`}
              className="mkp-flip-in block w-full rounded-3xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0E0E] focus-visible:ring-offset-2">
              <span className="mkp-face grid place-content-center justify-items-center gap-2 rounded-3xl border border-[#F3D3D6] bg-white p-4 shadow-[0_18px_30px_-18px_rgba(209,31,46,.2)]">
                <span className="mkp-icon mkp-float-soft grid h-12 w-12 place-items-center rounded-2xl"><Icon size={22} aria-hidden="true" /></span>
                <span className="text-base font-extrabold text-[#0E0E0E]">{title}</span>
              </span>
              <span className="mkp-face mkp-face-back grid place-content-center rounded-3xl bg-[#D11F2E] p-4 text-center text-sm font-semibold leading-snug text-white shadow-[0_18px_30px_-18px_rgba(209,31,46,.7)]">{back}</span>
            </button>
          </div>
        ))}
      </div>
    </DemoFrame>
  )
}

const ACTIVITY = [
  { Icon: HeartHandshake, text: 'Circle: Travel Lovers', sub: 'Trip ideas and weekend escapes' },
  { Icon: MessageCircle, text: 'Discussion: Weekend activities for new friends', sub: 'Open conversation' },
  { Icon: Sparkles, text: 'Experience: Sunrise Yoga by the Lake', sub: 'Wellness' },
]

export function CommunityDemo() {
  const [going, setGoing] = useState(false)
  return (
    <DemoFrame>
      <div className="mx-auto grid max-w-md gap-3">
        <article className="rounded-2xl border border-[#F3D3D6] bg-white p-4 shadow-[0_16px_28px_-20px_rgba(209,31,46,.2)]">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#D11F2E]">Upcoming experience</p>
          <h4 className="mt-1 font-serif text-lg font-bold">Coffee and Culture Walk</h4>
          <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-[#555]"><MapPin size={12} className="text-[#D11F2E]" aria-hidden="true" /> Kigali, Rwanda</p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex -space-x-2" aria-hidden="true">{IMGS.slice(0, 3).map((s) => <Avatar key={s} src={s} className="h-7 w-7 !border-2" />)}</div>
            <button type="button" aria-pressed={going} onClick={() => setGoing((v) => !v)}
              className={`mkp-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0E0E] focus-visible:ring-offset-2 ${going ? 'bg-[#D11F2E] text-white' : 'border-2 border-[#EAE6E1] bg-white text-[#0E0E0E] hover:border-[#D11F2E] hover:text-[#A8121F]'}`}>
              {going ? <><Check size={15} className="mkp-popin" aria-hidden="true" /> Added to your plans</> : <>I am interested</>}
            </button>
          </div>
        </article>
        <ul className="grid gap-2">
          {ACTIVITY.map(({ Icon, text, sub }, i) => (
            <li key={text} className="mkp-msg-in mkp-glass flex items-center gap-3 rounded-2xl px-3.5 py-2.5" style={{ animationDelay: `${i * 120}ms` }}>
              <span className="mkp-icon grid h-9 w-9 shrink-0 place-items-center rounded-xl"><Icon size={17} aria-hidden="true" /></span>
              <span className="min-w-0"><span className="block truncate text-sm font-bold">{text}</span><span className="block text-xs text-[#555]">{sub}</span></span>
            </li>
          ))}
        </ul>
      </div>
    </DemoFrame>
  )
}

const SHOWCASE = [
  { id: 'discovery', label: 'Discovery', Icon: Search, title: 'Meet people who fit your life', text: 'Browse profiles built around values, lifestyle and intent, so you see the person behind the photo before you say hello.', Demo: DiscoveryDemo },
  { id: 'stories', label: 'Stories', Icon: Camera, title: 'See everyday life, not just a profile', text: 'Share small moments and view others\' stories. A glimpse of real life makes the first conversation easier.', Demo: StoriesDemo },
  { id: 'matches', label: 'Matches', Icon: Heart, title: 'Matches you can understand', text: 'When two people fit, you see a clear score and the reasons behind it.', Demo: MatchDemo },
  { id: 'intro', label: 'Introductions', Icon: Users, title: 'Say hello with consent', text: 'An introduction is a request, not a message. Nothing opens until both people accept.', Demo: IntroductionDemo },
  { id: 'messages', label: 'Messaging', Icon: MessageCircle, title: 'Conversation that starts well', text: 'Chat once both people accept, with clear typing and delivery cues.', Demo: MessagingDemo },
  { id: 'ads', label: 'Advertisements', Icon: Ticket, title: 'Local offers, clearly labelled', text: 'Promotions from trusted providers are always marked as sponsored and kept apart from people.', Demo: AdDemo },
  { id: 'fantasy', label: 'Fantasy Centre', Icon: Sparkles, title: 'Playful ways to spark a connection', text: 'Light, optional prompts that turn a first hello into a real conversation.', Demo: FantasyDemo },
  { id: 'community', label: 'Community', Icon: HeartHandshake, title: 'Circles and shared plans', text: 'Join circles, follow discussions and find experiences to share with people you meet.', Demo: CommunityDemo },
]

export function FeatureShowcase() {
  const [i, setI] = useState(0)
  const tabRefs = useRef([])
  const cur = SHOWCASE[i]
  const onKey = (e) => {
    const last = SHOWCASE.length - 1
    let n = null
    if (e.key === 'ArrowRight') n = i === last ? 0 : i + 1
    else if (e.key === 'ArrowLeft') n = i === 0 ? last : i - 1
    else if (e.key === 'Home') n = 0
    else if (e.key === 'End') n = last
    if (n == null) return
    e.preventDefault()
    setI(n)
    tabRefs.current[n]?.focus()
  }
  return (
    <div>
      <div role="tablist" aria-label="Feature previews" onKeyDown={onKey}
        className="mkp-scroll -mx-5 mb-6 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0">
        {SHOWCASE.map(({ id, label, Icon }, n) => (
          <button key={id} ref={(el) => { tabRefs.current[n] = el }} type="button" role="tab" aria-selected={n === i} tabIndex={n === i ? 0 : -1} onClick={() => setI(n)}
            className={`mkp-btn inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0E0E] focus-visible:ring-offset-2 ${n === i ? 'border-transparent bg-[#D11F2E] text-white shadow-[0_12px_22px_-10px_rgba(209,31,46,.5)]' : 'border-2 border-[#EAE6E1] bg-white text-[#0E0E0E] hover:border-[#D11F2E] hover:text-[#A8121F]'}`}>
            <Icon size={14} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>
      <div key={cur.id} role="tabpanel" className="mkp-panel-in grid items-center gap-6 md:grid-cols-[1fr_1.15fr] md:gap-10">
        <div>
          <span className="mkp-icon mb-4 grid h-12 w-12 place-items-center rounded-2xl"><cur.Icon size={22} aria-hidden="true" /></span>
          <h3 className="font-serif text-2xl font-bold leading-tight sm:text-3xl">{cur.title}</h3>
          <p className="mt-3 max-w-[46ch] text-base leading-relaxed text-[#555]">{cur.text}</p>
        </div>
        <cur.Demo />
      </div>
    </div>
  )
}

/* ==========================================================================
 * PAGE WRAPPER
 * ======================================================================== */
function MkPage({ children }) {
  const tilt = useCardTilt()
  useRevealOnScroll()
  return (
    <div className="mkp min-h-screen" {...tilt}>
      <style>{MKP_CSS}</style>
      <main className="pt-6">{children}</main>
    </div>
  )
}

/* ==========================================================================
 * PAGE-SPECIFIC HERO ART
 * ======================================================================== */
function HeroArt() {
  return (
    <ArtStage>
      <div className="absolute left-[4%] top-[8%] h-[88%] w-[92%] rounded-[3rem] bg-[radial-gradient(circle_at_35%_30%,#fff,#FDF1F2_70%)] opacity-80 shadow-[0_30px_60px_-30px_rgba(209,31,46,.2)]" aria-hidden="true" />
      <Layer className="inset-x-[6%] top-[6%] h-[64%]" d={14} s={24}>
        <div className="mkp-hero-tile relative h-full overflow-hidden rounded-[2rem] border-[5px] border-white bg-[#FDF1F2] shadow-[0_40px_60px_-28px_rgba(209,31,46,.3)]">
          <img src={IMGS[0]} alt="People connecting on ROAD.rw" loading="eager" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E0E]/55 to-transparent" aria-hidden="true" />
          <span className="mkp-glass absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold text-[#A8121F]">
            <span className="mkp-online h-2 w-2 rounded-full bg-green-500" aria-hidden="true" /> Live now
          </span>
          <div className="absolute inset-x-3 bottom-3 flex items-center justify-between text-white">
            <div>
              <p className="font-serif text-lg font-bold leading-tight">Amina, 29</p>
              <p className="flex items-center gap-1 text-[11px] font-semibold text-white/85"><MapPin size={11} aria-hidden="true" /> Kigali</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-[#D11F2E]"><Heart size={11} fill="currentColor" aria-hidden="true" /> 91% match</span>
          </div>
        </div>
      </Layer>
      <Layer className="bottom-[14%] left-[2%] h-[34%] w-[38%]" d={34} s={46}>
        <div className="mkp-hero-tile mkp-float-mid h-full overflow-hidden rounded-2xl border-[5px] border-white bg-[#FDF1F2] shadow-[0_30px_50px_-24px_rgba(209,31,46,.3)]">
          <img src={IMGS[1]} alt="" loading="lazy" className="h-full w-full object-cover" />
        </div>
      </Layer>
      <Layer className="bottom-[7%] right-[2%] h-[30%] w-[34%]" d={26} s={36}>
        <div className="mkp-hero-tile mkp-float-soft h-full overflow-hidden rounded-2xl border-[5px] border-white bg-[#FDF1F2] shadow-[0_30px_50px_-24px_rgba(209,31,46,.3)]">
          <img src={IMGS[2]} alt="" loading="lazy" className="h-full w-full object-cover" />
        </div>
      </Layer>
      <Layer className="left-[-2%] top-[18%] z-[3]" d={48} s={30}><div className="mkp-float-mid mkp-glass grid h-14 w-14 place-items-center rounded-2xl text-[#D11F2E]"><ShieldCheck size={24} aria-hidden="true" /></div></Layer>
      <Layer className="right-[-2%] top-[10%] z-[3]" d={40} s={20}><div className="mkp-float-soft grid h-14 w-14 place-items-center rounded-full border border-[#F3D3D6] bg-white shadow-xl"><Heart size={24} fill="#D11F2E" className="mkp-beat text-[#D11F2E]" aria-hidden="true" /></div></Layer>
      <Layer className="right-[-3%] top-[52%] z-[3]" d={44} s={40}><div className="mkp-float-mid grid h-12 w-12 place-items-center rounded-2xl border border-[#F3D3D6] bg-white shadow-xl"><Lock size={20} className="text-[#D11F2E]" aria-hidden="true" /></div></Layer>
      <Layer className="left-[-3%] top-[62%] z-[3]" d={36} s={34}><div className="mkp-float-soft grid h-12 w-12 place-items-center rounded-2xl border border-[#F3D3D6] bg-white shadow-xl"><Sparkles size={20} className="text-[#D11F2E]" aria-hidden="true" /></div></Layer>
      <Layer className="left-[6%] top-[1%] z-[3]" d={30} s={14}><div className="mkp-float-soft mkp-glass flex items-center gap-2 rounded-2xl px-3 py-2"><BadgeCheck size={16} className="text-[#D11F2E]" aria-hidden="true" /><span className="text-xs font-bold text-[#0E0E0E]">Verified members</span></div></Layer>
      <Layer className="bottom-[1%] right-[4%] z-[3]" d={30} s={14}><div className="mkp-float-mid mkp-glass flex items-center gap-2 rounded-2xl px-3 py-2"><Zap size={16} className="text-[#D11F2E]" aria-hidden="true" /><span className="text-xs font-bold text-[#0E0E0E]">Consent-first</span></div></Layer>
      <Layer className="left-[40%] top-[1%] z-[3]" d={22} s={10}><div className="mkp-float-soft mkp-glass flex items-center gap-1.5 rounded-full px-3 py-1.5"><Users size={14} className="text-[#D11F2E]" aria-hidden="true" /><span className="text-xs font-extrabold text-[#0E0E0E]">Real people</span></div></Layer>
      <Dreamscape hearts={[['left-[48%] top-[28%]', 18, 0], ['left-[8%] bottom-[30%]', 12, 2], ['right-[10%] bottom-[24%]', 14, 3.5]]} />
    </ArtStage>
  )
}

function AboutArt() {
  const chips = [
    { Icon: UserCheck, label: 'Consent first', cls: 'right-[0%] top-[12%]', d: 44 },
    { Icon: ShieldCheck, label: 'Safety by design', cls: 'right-[-2%] top-[46%]', d: 36 },
    { Icon: Globe2, label: 'Local to global', cls: 'right-[4%] bottom-[10%]', d: 50 },
  ]
  return (
    <ArtStage>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className="mkp-draw" pathLength="1" fill="none" stroke="#F3D3D6" strokeWidth="1.4" vectorEffect="non-scaling-stroke" strokeLinecap="round" d="M8 90 C 20 60, 5 40, 30 30 S 80 40, 92 14" />
      </svg>
      <Layer className="left-[8%] top-[3%] h-[88%] w-[58%]" d={14} s={22}>
        <div className="relative h-full overflow-hidden rounded-b-[2rem] rounded-t-[999px] border-[6px] border-white bg-[#FDF1F2] shadow-[0_44px_70px_-30px_rgba(209,31,46,.4)]">
          <img src={IMGS[1]} alt="Shared moments" loading="eager" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E0E]/60 via-transparent to-transparent" aria-hidden="true" />
          <p className="absolute inset-x-5 bottom-5 text-center font-serif text-lg font-bold italic leading-tight text-white">Built for real connection</p>
        </div>
      </Layer>
      <Layer className="bottom-[4%] left-[0%]" d={40} s={44}>
        <div className="mkp-float-soft h-24 w-24 overflow-hidden rounded-full border-[5px] border-white shadow-[0_26px_40px_-18px_rgba(209,31,46,.4)]">
          <img src={IMGS[3]} alt="" loading="lazy" className="h-full w-full object-cover" />
        </div>
      </Layer>
      {chips.map(({ Icon, label, cls, d }, i) => (
        <Layer key={label} className={`${cls} z-[3]`} d={d} s={20 + i * 8}>
          <div className="mkp-float-mid mkp-glass flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5" style={{ animationDelay: `${i * -1.4}s` }}>
            <span className="mkp-icon grid h-8 w-8 place-items-center rounded-xl"><Icon size={15} aria-hidden="true" /></span>
            <span className="text-xs font-extrabold text-[#0E0E0E]">{label}</span>
          </div>
        </Layer>
      ))}
      <Dreamscape hearts={[['left-[60%] top-[6%]', 18, 0], ['left-[2%] top-[40%]', 13, 2]]} />
    </ArtStage>
  )
}

const JOURNEY = [
  { Icon: UserPlus, label: 'Profile', x: 20, y: 10 },
  { Icon: Search, label: 'Discover', x: 75, y: 25 },
  { Icon: Heart, label: 'Match', x: 25, y: 42 },
  { Icon: Users, label: 'Introduce', x: 75, y: 58 },
  { Icon: MessageCircle, label: 'Chat', x: 25, y: 75 },
  { Icon: CalendarCheck, label: 'Meet', x: 75, y: 90 },
]
function HowArt() {
  return (
    <ArtStage>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className="mkp-draw" pathLength="1" fill="none" stroke="#D11F2E" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" strokeDasharray="1" style={{ animationDuration: '3.4s' }}
          d="M20 10 C 55 5, 80 12, 75 25 S 20 35, 25 42 S 80 52, 75 58 S 20 68, 25 75 S 80 84, 75 90" />
      </svg>
      {JOURNEY.map(({ Icon, label, x, y }, i) => (
        <Layer key={label} className="z-[2]" d={10 + (i % 3) * 10} s={14} style={{ left: `${x}%`, top: `${y}%`, marginLeft: -26, marginTop: -26 }}>
          <div className="mkp-popin flex items-center gap-2" style={{ animationDelay: `${0.5 + i * 0.35}s`, flexDirection: x > 50 ? 'row-reverse' : 'row' }}>
            <span className="relative grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full border border-white bg-white text-[#D11F2E] shadow-[0_18px_30px_-12px_rgba(209,31,46,.4)]">
              <Icon size={22} aria-hidden="true" />
            </span>
            <span className="mkp-glass rounded-full px-3 py-1 text-[11px] font-extrabold text-[#0E0E0E]">{label}</span>
          </div>
        </Layer>
      ))}
      <Dreamscape hearts={[['left-[48%] top-[48%]', 16, 0]]} />
    </ArtStage>
  )
}

function OrbitRing({ items, inset, dur, reverse = false, offset = 0 }) {
  return (
    <div className="absolute rounded-full border border-dashed border-[#F3D3D6]" style={{ inset }} aria-hidden="true">
      <div className={`absolute inset-0 ${reverse ? 'mkp-orbit-rev' : 'mkp-orbit'}`} style={{ '--dur': dur }}>
        {items.map(({ Icon, label }, i) => {
          const a = ((offset + (360 / items.length) * i) * Math.PI) / 180
          return (
            <span key={label} className="absolute" style={{ left: `${50 + 50 * Math.cos(a)}%`, top: `${50 + 50 * Math.sin(a)}%`, transform: 'translate(-50%,-50%)' }}>
              <span className={`block ${reverse ? 'mkp-orbit' : 'mkp-orbit-rev'}`} style={{ '--dur': dur }}>
                <span className="mkp-glass grid h-11 w-11 place-items-center rounded-2xl text-[#D11F2E]"><Icon size={19} /></span>
              </span>
            </span>
          )
        })}
      </div>
    </div>
  )
}
function FeaturesArt() {
  return (
    <ArtStage>
      <Layer className="inset-0" d={10} s={16}>
        <div className="relative mx-auto h-full max-h-full aspect-square">
          <OrbitRing inset="4%" dur="90s" reverse offset={22} items={[{ Icon: MessageCircle, label: 'Messaging' }, { Icon: Ticket, label: 'Ads' }, { Icon: Sparkles, label: 'Fantasy' }, { Icon: HeartHandshake, label: 'Community' }]} />
          <OrbitRing inset="24%" dur="60s" offset={45} items={[{ Icon: Search, label: 'Discovery' }, { Icon: Camera, label: 'Stories' }, { Icon: Heart, label: 'Matches' }, { Icon: Users, label: 'Introductions' }]} />
          <div className="absolute inset-[40%] grid place-items-center">
            <span className="mkp-ring-pulse absolute inset-0 rounded-full border-2 border-[#D11F2E]" style={{ '--d': '0s' }} aria-hidden="true" />
            <span className="mkp-ring-pulse absolute inset-0 rounded-full border-2 border-[#D11F2E]" style={{ '--d': '2.1s' }} aria-hidden="true" />
            <span className="mkp-float-soft grid h-full w-full place-items-center rounded-full bg-[#D11F2E] text-white shadow-[0_26px_44px_-14px_rgba(209,31,46,.75)]">
              <Heart size={32} fill="currentColor" className="mkp-beat" aria-hidden="true" />
            </span>
          </div>
        </div>
      </Layer>
      <Dreamscape hearts={[['left-[4%] top-[8%]', 16, 0], ['right-[4%] bottom-[8%]', 14, 2]]} />
    </ArtStage>
  )
}

function ExperiencesArt() {
  const cards = [
    { img: IMGS[2], tx: '-26%', r: '-9deg', t: 'Sunrise Hike & Breakfast', z: 1 },
    { img: IMGS[3], tx: '26%', r: '9deg', t: 'Wellness & Yoga by the Lake', z: 2 },
    { img: IMGS[0], tx: '0%', r: '0deg', t: 'Coffee and Culture Walk', z: 3 },
  ]
  return (
    <ArtStage>
      <Layer className="inset-0" d={12} s={22}>
        {cards.map(({ img, tx, r, t, z }) => (
          <div key={t} className="mkp-fan-card absolute left-1/2 top-[8%] h-[74%] w-[52%] -translate-x-1/2" style={{ '--tx': tx, '--r': r, zIndex: z }}>
            <div className="relative h-full overflow-hidden rounded-[1.75rem] border-[5px] border-white bg-[#FDF1F2] shadow-[0_40px_60px_-26px_rgba(209,31,46,.4)]">
              <img src={img} alt="" loading={z === 3 ? 'eager' : 'lazy'} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E0E]/65 via-transparent to-transparent" aria-hidden="true" />
              <p className="absolute inset-x-3 bottom-3 font-serif text-sm font-bold leading-tight text-white">{t}</p>
            </div>
          </div>
        ))}
      </Layer>
      <Layer className="bottom-[4%] left-[6%] z-[5]" d={38} s={30}>
        <div className="mkp-float-mid mkp-glass flex items-center gap-2 rounded-2xl px-3.5 py-2.5"><MapPin size={15} className="text-[#D11F2E]" aria-hidden="true" /><span className="text-xs font-extrabold text-[#0E0E0E]">Kigali · Musanze · Rubavu</span></div>
      </Layer>
      <Layer className="right-[2%] top-[4%] z-[5]" d={46} s={24}>
        <div className="mkp-float-soft mkp-glass flex items-center gap-2 rounded-full px-3.5 py-2"><Compass size={15} className="text-[#D11F2E]" aria-hidden="true" /><span className="text-xs font-extrabold text-[#0E0E0E]">Hosted by verified providers</span></div>
      </Layer>
      <Dreamscape hearts={[['left-[4%] top-[14%]', 16, 0], ['right-[6%] bottom-[12%]', 13, 2.4]]} />
    </ArtStage>
  )
}

const CIRCLE_TAGS = ['Travel', 'Coffee', 'Outdoors', 'Wellness', 'Books', 'Music', 'Food', 'Culture']
function CommunityArt() {
  const nodes = [
    { img: IMGS[1], x: 16, y: 20, s: 76 }, { img: IMGS[2], x: 84, y: 24, s: 68 },
    { img: IMGS[3], x: 14, y: 76, s: 64 }, { img: IMGS[0], x: 86, y: 74, s: 80 },
  ]
  const tags = [['Travel', 'left-[30%] top-[4%]'], ['Coffee', 'right-[26%] top-[2%]'], ['Wellness', 'left-[2%] top-[50%]'], ['Culture', 'right-[0%] top-[50%]'], ['Music', 'left-[34%] bottom-[3%]'], ['Books', 'right-[28%] bottom-[2%]']]
  return (
    <ArtStage>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        {nodes.map((n, i) => (
          <path key={i} className="mkp-draw" pathLength="1" fill="none" stroke="#F3D3D6" strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinecap="round" style={{ animationDelay: `${0.4 + i * 0.25}s` }}
            d={`M50 50 Q ${(50 + n.x) / 2 + (i % 2 ? 6 : -6)} ${(50 + n.y) / 2} ${n.x} ${n.y}`} />
        ))}
      </svg>
      <Layer className="left-1/2 top-1/2 z-[2] -ml-[72px] -mt-[72px]" d={14} s={14}>
        <div className="relative grid h-[144px] w-[144px] place-items-center">
          <span className="mkp-ring-pulse absolute inset-0 rounded-full border-2 border-[#D11F2E]" style={{ '--d': '0s' }} aria-hidden="true" />
          <span className="mkp-ring-pulse absolute inset-0 rounded-full border-2 border-[#D11F2E]" style={{ '--d': '2.1s' }} aria-hidden="true" />
          <div className="mkp-float-soft h-full w-full overflow-hidden rounded-full border-[6px] border-white shadow-[0_34px_50px_-20px_rgba(209,31,46,.65)]">
            <img src={IMGS[0]} alt="Community members connecting" loading="eager" className="h-full w-full object-cover" />
          </div>
          <span className="absolute -bottom-1 -right-1 grid h-10 w-10 place-items-center rounded-full bg-[#D11F2E] text-white shadow-lg"><HeartHandshake size={18} aria-hidden="true" /></span>
        </div>
      </Layer>
      {nodes.map((n, i) => (
        <Layer key={i} className="z-[2]" d={22 + i * 8} s={20 + i * 6} style={{ left: `${n.x}%`, top: `${n.y}%`, marginLeft: -n.s / 2, marginTop: -n.s / 2 }}>
          <div className="mkp-float-mid overflow-hidden rounded-full border-4 border-white shadow-[0_22px_34px_-16px_rgba(209,31,46,.4)]" style={{ width: n.s, height: n.s, animationDelay: `${i * -1.5}s` }}>
            <img src={n.img} alt="" loading="lazy" className="h-full w-full object-cover" />
          </div>
        </Layer>
      ))}
      {tags.map(([t, cls], i) => (
        <Layer key={t} className={`${cls} z-[3]`} d={40} s={16}>
          <span className="mkp-float-soft mkp-glass inline-block rounded-full px-3.5 py-1.5 text-xs font-extrabold text-[#0E0E0E]" style={{ animationDelay: `${i * -1.1}s` }}>#{t}</span>
        </Layer>
      ))}
    </ArtStage>
  )
}

function SafetyArt() {
  const items = [
    { t: 'Photo verification', cls: 'left-[0%] top-[14%]' },
    { t: 'Consent-first intros', cls: 'right-[0%] top-[24%]' },
    { t: 'Human moderation', cls: 'left-[2%] bottom-[16%]' },
    { t: 'Report in one tap', cls: 'right-[2%] bottom-[8%]' },
  ]
  return (
    <ArtStage>
      <div className="absolute inset-0 grid place-items-center" aria-hidden="true">
        <span className="mkp-ring-pulse absolute h-[60%] w-[60%] rounded-full border-2 border-[#D11F2E]" style={{ '--d': '0s' }} />
        <span className="mkp-ring-pulse absolute h-[60%] w-[60%] rounded-full border-2 border-[#D11F2E]" style={{ '--d': '1.4s' }} />
        <span className="mkp-ring-pulse absolute h-[60%] w-[60%] rounded-full border-2 border-[#D11F2E]" style={{ '--d': '2.8s' }} />
      </div>
      <Layer className="inset-0 grid place-items-center" d={18} s={20}>
        <div className="mkp-float-soft relative w-[44%] max-w-[230px] drop-shadow-[0_40px_36px_rgba(209,31,46,.35)]" role="img" aria-label="Shield with a checkmark">
          <svg viewBox="0 0 120 140" className="block h-auto w-full overflow-visible" focusable="false">
            <defs>
              <linearGradient id="mkpShieldRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".5" stopColor="#FFB3C6" /><stop offset="1" stopColor="#fff" /></linearGradient>
              <linearGradient id="mkpShieldBody" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#D11F2E" /><stop offset=".55" stopColor="#D11F2E" /><stop offset="1" stopColor="#A8121F" /></linearGradient>
              <linearGradient id="mkpShieldGloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".45" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
            </defs>
            <path d="M60 4 L110 22 V68 C110 100 89 122 60 136 C31 122 10 100 10 68 V22 Z" fill="url(#mkpShieldRim)" />
            <path d="M60 11 L103 26 V68 C103 96 85 115 60 128 C35 115 17 96 17 68 V26 Z" fill="url(#mkpShieldBody)" />
            <path d="M60 11 L103 26 V60 C85 52 35 52 17 60 V26 Z" fill="url(#mkpShieldGloss)" />
            <path className="mkp-draw" pathLength="1" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" d="M40 70 L55 85 L82 52" style={{ animationDelay: '.9s' }} />
          </svg>
        </div>
      </Layer>
      {items.map(({ t, cls }, i) => (
        <Layer key={t} className={`${cls} z-[3]`} d={38 + i * 6} s={18 + i * 6}>
          <div className="mkp-float-mid mkp-glass flex items-center gap-2 rounded-2xl px-3.5 py-2.5" style={{ animationDelay: `${i * -1.3}s` }}>
            <span className="grid h-6 w-6 place-items-center rounded-full bg-[#0E0E0E] text-white"><Check size={13} aria-hidden="true" /></span>
            <span className="text-xs font-extrabold text-[#0E0E0E]">{t}</span>
          </div>
        </Layer>
      ))}
    </ArtStage>
  )
}

/* ==========================================================================
 * HERO / PANELS / MISC
 * ======================================================================== */
function PageHero({ Icon, label, title, accent, text, actions, art, stack }) {
  const artRef = useHeroParallax()
  return (
    <section className={`${WRAP} pb-6 pt-3`}>
      <div className="relative grid items-center gap-8 md:min-h-[540px] md:grid-cols-[1fr_1fr] md:gap-10">
        <Dreamscape
          orbs={[['-left-16 -top-12', 240, 0], ['right-[10%] bottom-0', 220, 4]]}
          hearts={[['left-[46%] top-4 hidden md:block', 22, 0], ['left-[3%] bottom-2 hidden md:block', 15, 2.5]]}
        />
        <div className="mkp-hero-copy relative z-[1] flex flex-col justify-center py-2 md:py-6">
          <div><Eyebrow><Icon size={13} aria-hidden="true" /> {label}</Eyebrow></div>
          <h1 className={`${H1} mt-3 text-[#0E0E0E]`}>
            {title}{' '}
            <span className="relative inline-block italic text-[#D11F2E]">
              {accent}
              <svg className="pointer-events-none absolute -bottom-1 left-0 h-2 w-full" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <path className="mkp-draw" pathLength="1" d="M1 5 C 30 1, 70 1, 99 4" fill="none" stroke="#D11F2E" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ animationDelay: '1s' }} />
              </svg>
            </span>
          </h1>
          <p className={`${LEAD} mt-5 max-w-[48ch]`}>{text}</p>
          <div className="mt-7 flex flex-wrap gap-3">{actions}</div>
        </div>
        <div ref={artRef} data-animate="zoom-in" data-delay="120" className="mkp-art relative z-[1]">
          {stack || art || <HeroArt />}
        </div>
      </div>
    </section>
  )
}

function PhotoArt({ src, alt, children }) {
  return (
    <div className="relative h-full w-full">
      <img src={src} alt={alt} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E0E]/35 to-transparent" />
      {children}
    </div>
  )
}

function TintPanel({ eyebrow, title, accent, text, white = false, children }) {
  return (
    <div data-animate="flip-up" className={`${PANEL} border border-[#F3D3D6] p-5 sm:p-10 ${white ? 'bg-white' : 'bg-white'} shadow-[0_40px_80px_-50px_rgba(209,31,46,.15)]`}>
      <Dreamscape orbs={[['-right-10 -top-12', 190, 1]]} hearts={[['right-6 top-5 hidden md:block', 18, 1]]} />
      <div className="relative z-[1]">
        <SectionHead eyebrow={eyebrow} title={title} accent={accent} text={text} className="mb-9" />
        {children}
      </div>
    </div>
  )
}

function SplitPanel({ media, children, flip = false }) {
  return (
    <div data-animate="flip-up" className={`${PANEL} grid border border-[#F3D3D6] bg-white shadow-[0_40px_80px_-50px_rgba(209,31,46,0.15)] md:grid-cols-2`}>
      <div className={`relative min-h-[300px] overflow-hidden ${flip ? 'md:order-2' : ''}`}>{media}</div>
      <div className="flex flex-col justify-center p-6 sm:p-10">{children}</div>
    </div>
  )
}

function MatchRing({ value = 87 }) {
  const r = 56
  const c = 2 * Math.PI * r
  const [ref, go] = useInView({ threshold: 0.35 })
  return (
    <div ref={ref} className="relative grid h-[132px] w-[132px] shrink-0 place-items-center" role="img" aria-label={`${value}% example compatibility`}>
      <svg viewBox="0 0 132 132" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="66" cy="66" r={r} fill="none" stroke="#F3D3D6" strokeWidth="10" />
        <circle cx="66" cy="66" r={r} fill="none" stroke="#D11F2E" strokeWidth="10" strokeLinecap="round" strokeDasharray={c}
          strokeDashoffset={go ? c * (1 - value / 100) : c}
          style={{ transition: 'stroke-dashoffset 1.8s cubic-bezier(.2,.8,.2,1) .15s' }} />
      </svg>
      <div className="text-center">
        <div className="text-[28px] font-bold leading-none text-[#D11F2E]">{value}%</div>
        <div className="mt-1 text-xs font-bold text-[#555]">match</div>
      </div>
    </div>
  )
}

function CountUp({ value }) {
  const m = String(value).match(/^([\d,]+)(.*)$/)
  const target = m ? parseInt(m[1].replace(/,/g, ''), 10) : null
  const suffix = m ? m[2] : ''
  const commas = !!m && m[1].includes(',')
  const [ref, inView] = useInView({ threshold: 0.5 })
  const [n, setN] = useState(() => (target == null || reduced() ? target : 0))
  useEffect(() => {
    if (target == null || !inView || reduced()) return undefined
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
  if (target == null) return <span ref={ref}>{value}</span>
  const shown = commas ? n.toLocaleString('en-US') : n
  return (
    <span ref={ref}>
      <span aria-hidden="true">{shown}{suffix}</span>
      <span className="sr-only">{value}</span>
    </span>
  )
}

/* ==========================================================================
 * PAGES
 * ======================================================================== */
export function AboutPage() {
  return (
    <MkPage>
      <PageHero
        Icon={Heart}
        label="Our Story"
        title="Built for real"
        accent="connection"
        text="ROAD.rw began with a simple idea: meeting someone should feel human, honest and safe. We are building a place where intent, values and everyday life come first."
        actions={<><Primary to="/register">Join ROAD Today <ArrowRight size={15} className="mkp-arrow" aria-hidden="true" /></Primary><Ghost to="/how-it-works">How it works <Compass size={15} aria-hidden="true" /></Ghost></>}
        art={<AboutArt />}
      />
      <section className={SECTION}>
        <SectionHead eyebrow="What drives us" title="Three beliefs shape" accent="everything" />
        <div data-animate-stagger data-stagger-step="100" className="grid gap-5 md:grid-cols-3">
          {[
            { Icon: UserCheck, title: 'Consent first', text: 'An introduction is a request, never a message. Nothing opens until both people say yes.' },
            { Icon: ShieldCheck, title: 'Safety by design', text: 'Verified profiles, clear reporting and real moderation.' },
            { Icon: Globe2, title: 'Local to global', text: 'From Kigali to Brussels — meet people where life happens.' },
          ].map(({ Icon, title, text }) => (
            <Card key={title} tone="pink" className="flex flex-col items-center overflow-hidden !p-7 text-center">
              <IconTile Icon={Icon} round big />
              <h3 className="mt-4 font-serif text-xl font-bold text-[#0E0E0E]">{title}</h3>
              <p className="mt-2 max-w-[28ch] text-sm leading-relaxed text-[#555]">{text}</p>
            </Card>
          ))}
        </div>
      </section>
      <section className={SECTION}>
        <SplitPanel media={<PhotoArt src={IMGS[1]} alt="Shared moments" />}>
          <Eyebrow><Sparkles size={13} aria-hidden="true" /> Our promise</Eyebrow>
          <h2 className={`${H2} mt-2`}>No ads disguised as people. <span className="italic text-[#D11F2E]">Ever.</span></h2>
          <p className={`${LEAD} mt-3`}>Sponsored content is always labelled and kept apart from profiles. We will never sell your conversations.</p>
          <ul className="mt-5 grid gap-2.5 text-sm font-semibold text-[#0E0E0E]">
            {['Clear labels on every promoted card', 'No hidden paywalls on replies', 'Export or delete your data anytime'].map((t) => (
              <li key={t} className="flex items-start gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#D11F2E]" aria-hidden="true" /> {t}</li>
            ))}
          </ul>
        </SplitPanel>
      </section>
      <AboveFooterCTA
        title="Come build"
        accent="connection with us"
        text="ROAD.rw is free to join and open to everyone in our launch regions."
        primary={{ to: '/register', label: 'Join ROAD Today' }}
      />
    </MkPage>
  )
}

const HIW_STEPS = [
  { Icon: UserPlus, title: 'Create a profile', text: 'Tell us what you value and what you are looking for.' },
  { Icon: Search, title: 'Discover people', text: 'Browse profiles built around values, lifestyle and intent.' },
  { Icon: Heart, title: 'Match with clarity', text: 'When two people fit, you see a clear score and the reasons.' },
  { Icon: Users, title: 'Request an introduction', text: 'Say hello with consent. Nothing opens until both accept.' },
  { Icon: MessageCircle, title: 'Start a conversation', text: 'Chat once both accept, with clear typing and delivery cues.' },
  { Icon: CalendarCheck, title: 'Meet in real life', text: 'Join a circle, find an experience, turn a match into a moment.' },
]

function StepGrid() {
  return (
    <div data-animate-stagger data-stagger-step="80" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {HIW_STEPS.map(({ Icon, title, text }, i) => (
        <Card key={title} tone={i === 0 ? 'pink' : 'plain'} className="flex flex-col overflow-hidden">
          <div className="flex items-center gap-3">
            <IconTile Icon={Icon} round />
          </div>
          <h3 className="mt-4 font-serif text-lg font-bold">{title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#555]">{text}</p>
        </Card>
      ))}
    </div>
  )
}

export function HowItWorksPage() {
  return (
    <MkPage>
      <PageHero
        Icon={Compass}
        label="How it works"
        title="Six steps to a"
        accent="real hello"
        text="ROAD.rw is designed so the first message is never a cold open. Each step is built around consent, clarity and safety."
        actions={<Primary to="/register">Get started <ArrowRight size={15} className="mkp-arrow" aria-hidden="true" /></Primary>}
        art={<HowArt />}
      />
      <section className={SECTION}>
        <SectionHead eyebrow="The path" title="From sign-up to" accent="first hello" />
        <StepGrid />
      </section>
      <section className={SECTION}>
        <TintPanel eyebrow="Try the flow" title="See it in" accent="action" text="Illustrative previews — sample content only.">
          <FeatureShowcase />
        </TintPanel>
      </section>
      <AboveFooterCTA
        title="Ready to"
        accent="begin?"
        text="Free to join. Consent-first from the very first hello."
        primary={{ to: '/register', label: 'Join ROAD Today' }}
      />
    </MkPage>
  )
}

const FEATURE_GRID = [
  { Icon: Search, title: 'Discovery', text: 'Browse profiles built around values and intent.' },
  { Icon: Camera, title: 'Stories', text: 'Share everyday moments that spark conversation.' },
  { Icon: Heart, title: 'Matches', text: 'A clear score with the reasons behind it.' },
  { Icon: Users, title: 'Introductions', text: 'Request, accept, then talk — consent by design.' },
  { Icon: MessageCircle, title: 'Messaging', text: 'Conversation that starts well and stays yours.' },
  { Icon: Ticket, title: 'Advertisements', text: 'Local offers, always labelled, never mixed in.' },
  { Icon: Sparkles, title: 'Fantasy Centre', text: 'Playful prompts that break the ice.' },
  { Icon: HeartHandshake, title: 'Community', text: 'Circles and shared plans to meet in real life.' },
]

export function FeaturesPage() {
  return (
    <MkPage>
      <PageHero
        Icon={Sparkles}
        label="Features"
        title="Everything you need to"
        accent="connect well"
        text="A complete toolkit for meeting people with clarity, safety and genuine intent — from discovery to the first meet-up."
        actions={<Primary to="/register">Join ROAD Today <ArrowRight size={15} className="mkp-arrow" aria-hidden="true" /></Primary>}
        art={<FeaturesArt />}
      />
      <section className={SECTION}>
        <SectionHead eyebrow="The toolkit" title="Built around" accent="real connection" />
        <div data-animate-stagger data-stagger-step="70" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURE_GRID.map(({ Icon, title, text }, i) => {
            const feature = i === 0
            return (
              <Card key={title} tone={feature ? 'dark' : i % 3 === 0 ? 'pink' : 'plain'} wrapClassName={feature ? 'lg:col-span-2' : ''} className="relative flex flex-col overflow-hidden">
                <IconTile Icon={Icon} round big={feature} />
                <h3 className={`mt-4 font-serif font-bold ${feature ? 'text-2xl text-white' : 'text-lg'}`}>{title}</h3>
                <p className={`mt-1.5 text-sm leading-relaxed ${feature ? 'max-w-[40ch] text-white/70' : 'text-[#555]'}`}>{text}</p>
              </Card>
            )
          })}
        </div>
      </section>
      <section className={SECTION}>
        <SectionHead eyebrow="Interactive previews" title="Explore each" accent="feature" text="Illustrative sample content — no accounts, no API calls." />
        <FeatureShowcase />
      </section>
      <AboveFooterCTA
        title="See it for"
        accent="yourself"
        text="Every feature is free to try at launch."
        primary={{ to: '/register', label: 'Join ROAD Today' }}
      />
    </MkPage>
  )
}

const EXP_CARDS = [
  { Icon: Coffee, title: 'Coffee and Culture Walk', place: 'Kigali', img: IMGS[0], tag: 'Popular' },
  { Icon: Mountain, title: 'Sunrise Hike & Breakfast', place: 'Musanze', img: IMGS[2], tag: 'Outdoors' },
  { Icon: Flower2, title: 'Wellness & Yoga by the Lake', place: 'Rubavu', img: IMGS[3], tag: 'Wellness' },
  { Icon: Compass, title: 'City Food Tour', place: 'Nairobi', img: IMGS[1], tag: 'Food' },
]

export function ExperiencesPage() {
  return (
    <MkPage>
      <PageHero
        Icon={Compass}
        label="Experiences"
        title="Find something to"
        accent="do together"
        text="Turn a match into a moment. Discover local experiences hosted by verified providers — or plan your own with a circle."
        actions={<><Primary to="/register">Browse experiences <ArrowRight size={15} className="mkp-arrow" aria-hidden="true" /></Primary><Ghost to="/community">Join a circle <Users size={15} aria-hidden="true" /></Ghost></>}
        art={<ExperiencesArt />}
      />
      <section className={SECTION}>
        <SectionHead eyebrow="Near you" title="Sample" accent="experiences" text="Illustrative cards — sample content only." />
        <div data-animate-stagger data-stagger-step="80" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {EXP_CARDS.map(({ Icon, title, place, img, tag }) => (
            <Card key={title} padded={false} className="flex flex-col overflow-hidden !rounded-[1.75rem]">
              <div className="relative aspect-[4/3] overflow-hidden bg-[#FDF1F2]">
                <img src={img} alt={title} loading="lazy" className="mkp-zoom h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E0E]/35 to-transparent" aria-hidden="true" />
                <span className="mkp-glass absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold text-[#A8121F]">{tag}</span>
              </div>
              <div className="mkp-card-body flex flex-1 flex-col p-4">
                <div className="flex items-center gap-2.5"><IconTile Icon={Icon} round /><h3 className="font-serif text-base font-bold leading-tight">{title}</h3></div>
                <p className="mt-3 flex items-center gap-1 text-xs font-semibold text-[#555]"><MapPin size={12} className="text-[#D11F2E]" aria-hidden="true" /> {place}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>
      <section className={SECTION}>
        <TintPanel eyebrow="Plan together" title="From a match to a" accent="meet-up" text="Preview how shared plans work inside ROAD.rw.">
          <div className="mx-auto max-w-3xl"><CommunityDemo /></div>
        </TintPanel>
      </section>
      <AboveFooterCTA
        title="Your next"
        accent="good story starts here"
        text="Experiences are open to verified members."
        primary={{ to: '/register', label: 'Join ROAD Today' }}
      />
    </MkPage>
  )
}

export function CommunityPage() {
  return (
    <MkPage>
      <PageHero
        Icon={HeartHandshake}
        label="Community"
        title="Circles, conversations and"
        accent="shared plans"
        text="Connection does not stop at a match. Join circles, follow discussions and find experiences to share with the people you meet."
        actions={<Primary to="/register">Join a circle <ArrowRight size={15} className="mkp-arrow" aria-hidden="true" /></Primary>}
        art={<CommunityArt />}
      />
      <section className={SECTION}>
        <SectionHead eyebrow="Find your people" title="Circles for every" accent="interest" />
        <div data-animate-stagger data-stagger-step="60" className="flex flex-wrap justify-center gap-2.5">
          {CIRCLE_TAGS.map((t) => (
            <span key={t} className="mkp-chip-tag inline-block rounded-full border border-[#EAE6E1] bg-white px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#A8121F] shadow-[0_10px_20px_-14px_rgba(209,31,46,.5)]">{t}</span>
          ))}
        </div>
        <div className="mx-auto mt-8 max-w-3xl"><CommunityDemo /></div>
      </section>
      <section className={SECTION}>
        <TintPanel eyebrow="Discussions" title="Questions worth" accent="asking" text="Plain answers about how circles and shared plans work.">
          <Accordion items={[
            { q: 'Who can create a circle?', a: 'Any verified member can create a circle around an interest or a place. Circles are moderated by their hosts and by ROAD.rw.' },
            { q: 'Do I need a match to join an experience?', a: 'No. Experiences are open to verified members. You can invite a match, join a circle, or come on your own.' },
            { q: 'Are experiences free?', a: 'Some are free and some are hosted by providers with a cost. The price is always shown before you join.' },
            { q: 'How are discussions moderated?', a: 'A combination of community reporting and a human moderation team. Spam and harassment are removed quickly.' },
          ]} />
        </TintPanel>
      </section>
      <AboveFooterCTA
        title="Find your"
        accent="circle"
        text="Free to join. Open to everyone in our launch regions."
        primary={{ to: '/register', label: 'Join ROAD Today' }}
      />
    </MkPage>
  )
}

const SAFETY = [
  { Icon: ShieldCheck, title: 'Verified profiles', text: 'Photo and identity checks keep the community honest.' },
  { Icon: Lock, title: 'Consent by design', text: 'Introductions need a yes from both people before messaging opens.' },
  { Icon: Ban, title: 'Block and report', text: 'One tap to block, report or leave a conversation — reviewed by a real person.' },
  { Icon: UserCheck, title: 'Privacy controls', text: 'Decide who sees what, and export or delete your data anytime.' },
  { Icon: MessagesSquare, title: 'Safe messaging', text: 'Clear cues, no unsolicited media, easy ways to step away.' },
  { Icon: HeartHandshake, title: 'Meeting safely', text: 'Guidance for first meet-ups, and share-a-plan tools in the app.' },
]

export function SafetyPage() {
  return (
    <MkPage>
      <PageHero
        Icon={ShieldCheck}
        label="Safety"
        title="Built so you can"
        accent="relax"
        text="Consent, verification and human moderation are not add-ons at ROAD.rw — they are the foundation."
        actions={<Primary to="/register">Join ROAD Today <ArrowRight size={15} className="mkp-arrow" aria-hidden="true" /></Primary>}
        art={<SafetyArt />}
      />
      <section className={SECTION}>
        <SectionHead eyebrow="Our approach" title="Six layers of" accent="protection" />
        <div data-animate-stagger data-stagger-step="80" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SAFETY.map(({ Icon, title, text }) => (
            <Card key={title} tone="pink" className="flex flex-col overflow-hidden">
              <IconTile Icon={Icon} round />
              <h3 className="mt-4 font-serif text-lg font-bold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#555]">{text}</p>
            </Card>
          ))}
        </div>
      </section>
      <section className={SECTION}>
        <TintPanel eyebrow="Consent, in practice" title="Say hello, the" accent="right way" text="A preview of the introduction flow — sample content only.">
          <div className="mx-auto max-w-md"><IntroductionDemo /></div>
        </TintPanel>
      </section>
      <AboveFooterCTA
        title="Safety is"
        accent="a feature"
        text="Report anything that feels off. A real person will look at it."
        primary={{ to: '/register', label: 'Join ROAD Today' }}
      />
    </MkPage>
  )
}

const HOME_STATS = [
  { label: 'Verified members', value: '12,400+' },
  { label: 'Circles & experiences', value: '860' },
  { label: 'Introductions accepted', value: '3,900+' },
  { label: 'Average reply time', value: '2 hrs' },
]

export function HomePage() {
  return (
    <MkPage>
      <PageHero
        Icon={Heart}
        label="ROAD.rw"
        title="Meet people with"
        accent="real intent"
        text="A consent-first way to discover, match and connect with people who fit your life — from Kigali to Nairobi to Brussels."
        actions={<><Primary to="/register">Join ROAD Today <ArrowRight size={15} className="mkp-arrow" aria-hidden="true" /></Primary><Ghost to="/how-it-works">See how it works <Play size={15} aria-hidden="true" /></Ghost></>}
      />
      <section className={SECTION}>
        <div data-animate="flip-up" className={`${PANEL} bg-white border border-[#EAE6E1] p-6 shadow-[0_40px_80px_-50px_rgba(209,31,46,.15)] sm:p-12`}>
          <Dreamscape orbs={[['-right-12 -top-16', 260, 0], ['-left-10 -bottom-20', 220, 4]]} />
          <div className="relative z-[1]">
            <SectionHead eyebrow="By the numbers" title="A community that" accent="shows up" text="Illustrative figures for the preview." />
            <div data-animate-stagger data-stagger-step="90" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {HOME_STATS.map(({ label, value }) => (
                <div key={label}>
                  <div className="mkp-stat rounded-3xl border border-[#EAE6E1] bg-white p-6 text-center shadow-sm">
                    <p className="font-serif text-3xl font-bold text-[#0E0E0E] sm:text-4xl"><CountUp value={value} /></p>
                    <span className="mx-auto mt-3 block h-0.5 w-8 rounded-full bg-[#D11F2E]" aria-hidden="true" />
                    <p className="mt-3 text-xs font-bold uppercase tracking-wider text-[#777]">{label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className={SECTION}>
        <SectionHead eyebrow="How it works" title="From profile to" accent="first hello" />
        <StepGrid />
      </section>
      <section className={SECTION}>
        <SectionHead eyebrow="Live previews" title="Try the" accent="experience" text="Interactive demos with illustrative sample content only." />
        <FeatureShowcase />
      </section>
      <section className={SECTION}>
        <SplitPanel media={<PhotoArt src={IMGS[0]} alt="A moment of connection" />}>
          <Eyebrow><Heart size={13} aria-hidden="true" /> The match</Eyebrow>
          <h2 className={`${H2} mt-2`}>Matches you can <span className="italic text-[#D11F2E]">understand</span></h2>
          <p className={`${LEAD} mt-3`}>A clear score, the reasons behind it, and a consent-first introduction so the first message actually lands.</p>
          <div className="mt-6 flex flex-wrap items-center gap-6">
            <MatchRing value={87} />
            <ul className="grid gap-2.5 text-sm font-semibold text-[#0E0E0E]">
              {['Shared values', 'Similar intent', 'Local to you'].map((t) => (
                <li key={t} className="flex items-center gap-2"><Check size={15} className="text-[#D11F2E]" aria-hidden="true" /> {t}</li>
              ))}
            </ul>
          </div>
        </SplitPanel>
      </section>
      <section className={SECTION}>
        <TintPanel eyebrow="Questions" title="Everything you might" accent="ask" text="Straight answers before you join.">
          <Accordion items={[
            { q: 'Is ROAD.rw free to join?', a: 'Yes. Creating a profile and accepting introductions is free. Some hosted experiences have a cost set by their provider.' },
            { q: 'How does the consent-first introduction work?', a: 'You send an introduction request. Nothing opens until the other person accepts. Only then does messaging unlock.' },
            { q: 'Are ads mixed with profiles?', a: 'Never. Sponsored cards are clearly labelled and kept separate from people.' },
            { q: 'How do you keep the community safe?', a: 'Verification, reporting, blocking, privacy controls and a human moderation team.' },
            { q: 'Which regions are supported?', a: 'We are launching in Rwanda, Kenya and Belgium, with more regions on the roadmap.' },
          ]} />
        </TintPanel>
      </section>
      <AboveFooterCTA
        title="Start something"
        accent="real"
        text="Free to join. Consent-first from the very first hello."
        primary={{ to: '/register', label: 'Join ROAD Today' }}
      />
    </MkPage>
  )
}