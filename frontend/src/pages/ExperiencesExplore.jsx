import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight, MapPin, Clock, Heart, Mountain, Palette, Users, ShieldCheck,
  Globe, Star, Ticket, Sparkles, Play, CalendarCheck, Compass, Coffee, Camera,
} from 'lucide-react'
import Navbar from '../components/Navbar'
import SiteFooter from '../components/Footer'

/* ==========================================================================
 * DATA
 * ======================================================================== */
const FEATURED_EXPERIENCES = [
  { id: 1, cat: 'Travel',   title: 'Mountain Getaway',    location: 'Kigali, Rwanda', duration: '2 Days - 1 Night', price: '120,000 FRW', image: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?q=80&w=800&auto=format&fit=crop' },
  { id: 2, cat: 'Wellness', title: 'Couple Wellness Spa', location: 'Kigali, Rwanda', duration: '2 Hours',          price: '80,000 FRW',  image: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?q=80&w=800&auto=format&fit=crop' },
  { id: 3, cat: 'Events',   title: 'Cultural Festival',   location: 'Kigali, Rwanda', duration: '1 Day',            price: '45,000 FRW',  image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=800&auto=format&fit=crop' },
]

const POPULAR_CATEGORIES = [
  { id: 1, key: 'Travel',   label: 'Travel',                Icon: Mountain },
  { id: 2, key: 'Wellness', label: 'Wellness',              Icon: Heart },
  { id: 3, key: 'Events',   label: 'Events',                Icon: Ticket },
  { id: 4, key: 'Cultural', label: 'Cultural\nExperiences', Icon: Palette },
  { id: 5, key: 'Shared',   label: 'Shared\nActivities',    Icon: Users },
]

const TOP_PROVIDERS = [
  { id: 1, name: 'Kigali Adventures',    type: 'Travel & Tours',        rating: '4.9' },
  { id: 2, name: 'Serenity Spa',         type: 'Wellness & Relaxation', rating: '4.8' },
  { id: 3, name: 'Rwanda Cultural Arts', type: 'Cultural Experiences',  rating: '5.0' },
  { id: 4, name: 'City Events Co.',      type: 'Events & Festivals',    rating: '4.7' },
]

const TRUST = [
  { Icon: ShieldCheck,   label: 'Verified hosts' },
  { Icon: Globe,         label: 'Across Rwanda' },
  { Icon: CalendarCheck, label: 'Instant booking' },
]

const HOW_IT_WORKS = [
  { Icon: Compass,       title: 'Browse', text: 'Explore curated experiences by category and location.' },
  { Icon: CalendarCheck, title: 'Book',   text: 'Pick a date, confirm instantly, and pay securely.' },
  { Icon: Coffee,        title: 'Enjoy',  text: 'Show up and make the memory — everything is arranged.' },
]

/* ==========================================================================
 * LAYOUT TOKENS
 * ======================================================================== */
const WRAP    = 'w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-11'
const H1      = 'font-serif text-[clamp(2.4rem,4.8vw,3.8rem)] font-bold leading-[1.04] tracking-[-0.028em]'
const H2      = 'font-serif text-[clamp(1.5rem,2.4vw,2.2rem)] font-bold leading-[1.12] tracking-[-0.018em]'
const LEAD    = 'text-base leading-relaxed text-[#4A4A4A]'
const SECTION = `${WRAP} py-6`

/* ==========================================================================
 * CSS (Matching Landing.jsx / MarketPage.jsx)
 * ======================================================================== */
const MKP_CSS = `
.mkp {
  --red: #D11F2E; --red-deep: #A8121F; --red-soft: #FDF1F2;
  --ink: #0E0E0E; --line: #EAE6E1;
  -webkit-font-smoothing: antialiased; overflow-x: clip;
  font-family: 'Inter', ui-sans-serif, system-ui, sans-serif;
  background: radial-gradient(70% 36% at 88% 0%, #FDF1F2 0%, transparent 70%), radial-gradient(60% 30% at 0% 52%, #FDF7F8 0%, transparent 70%), #fff;
}
.mkp .font-serif { font-family: 'Playfair Display', Georgia, serif; }

/* scroll reveals */
.mkp [data-animate] { will-change: transform, opacity; }
.mkp [data-animate="fade-up"]   { opacity:0; transform: translate3d(0,42px,0); transition: opacity .7s cubic-bezier(.2,.7,.2,1), transform .7s cubic-bezier(.2,.7,.2,1); }
.mkp [data-animate="fade-down"] { opacity:0; transform: translate3d(0,-32px,0); transition: opacity .7s cubic-bezier(.2,.7,.2,1), transform .7s cubic-bezier(.2,.7,.2,1); }
.mkp [data-animate="fade-right"]{ opacity:0; transform: translate3d(-42px,0,0); transition: opacity .7s cubic-bezier(.2,.7,.2,1), transform .7s cubic-bezier(.2,.7,.2,1); }
.mkp [data-animate="fade-left"] { opacity:0; transform: translate3d(42px,0,0);  transition: opacity .7s cubic-bezier(.2,.7,.2,1), transform .7s cubic-bezier(.2,.7,.2,1); }
.mkp [data-animate="zoom-in"]   { opacity:0; transform: scale(.92);            transition: opacity .7s cubic-bezier(.2,.7,.2,1), transform .7s cubic-bezier(.2,.7,.2,1); }
.mkp [data-animate="flip-up"]   { opacity:0; transform: perspective(1000px) rotateX(22deg) translateY(40px); transform-origin: 50% 100%; transition: opacity .8s cubic-bezier(.2,.7,.2,1), transform .8s cubic-bezier(.2,.7,.2,1); }
.mkp [data-animate][data-visible="true"] { opacity:1; transform: none !important; }
.mkp [data-animate-stagger] > * { opacity:0; transform: translate3d(0,32px,0); transition: opacity .6s cubic-bezier(.2,.7,.2,1), transform .6s cubic-bezier(.2,.7,.2,1); }
.mkp [data-animate-stagger][data-visible="true"] > * { opacity:1; transform:none; }

/* 3D Cards */
.mkp .mkp-card-wrap { perspective: 1100px; height: 100%; }
.mkp .mkp-card-3d {
  --rx: 0deg; --ry: 0deg; --mx: 50%; --my: 50%;
  position: relative; transform-style: preserve-3d; height: 100%; background: #fff;
  transition: transform .55s cubic-bezier(.2,.7,.2,1), box-shadow .55s ease, border-color .3s ease;
  box-shadow: 0 10px 30px -10px rgba(0,0,0,.08), 0 2px 0 #fff inset;
}
.mkp .mkp-card-3d::after {
  content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 2;
  background: radial-gradient(240px circle at var(--mx) var(--my), rgba(255,255,255,.85), rgba(253,241,242,.5) 38%, transparent 68%);
  opacity: 0; transition: opacity .35s ease;
}
.mkp .mkp-glass {
  background: linear-gradient(145deg, rgba(255,255,255,.88), rgba(255,255,255,.64));
  backdrop-filter: blur(16px) saturate(150%); -webkit-backdrop-filter: blur(16px) saturate(150%);
  border: 1px solid rgba(255,255,255,.92);
  box-shadow: 0 24px 44px -24px rgba(209,31,46,.15), 0 1px 0 #fff inset;
}
.mkp .mkp-icon {
  background: linear-gradient(145deg,#fff,#FDF1F2); color: var(--red);
  box-shadow: 0 1px 0 #fff inset, 0 10px 20px -8px rgba(209,31,46,.3), 0 0 0 1px rgba(209,31,46,.08);
  transition: transform .45s cubic-bezier(.2,.7,.2,1), box-shadow .45s ease, background .3s ease, color .3s ease;
}
@media (hover: hover) and (pointer: fine) {
  .mkp .mkp-card-3d:hover { transform: translateY(-8px) rotateX(var(--rx)) rotateY(var(--ry)); box-shadow: 0 34px 56px -24px rgba(209,31,46,.22), 0 6px 14px rgba(14,14,14,.04); transition: transform .12s ease-out, box-shadow .45s ease; }
  .mkp .mkp-card-3d:hover::after { opacity: .75; }
  .mkp .mkp-card-3d:hover .mkp-icon { transform: translateZ(30px) scale(1.08) rotate(-4deg); background: linear-gradient(145deg,var(--red),var(--red-deep)); color: #fff; }
  .mkp .mkp-zoom { transition: transform .9s cubic-bezier(.2,.7,.2,1); }
  .mkp .mkp-card-3d:hover .mkp-zoom { transform: scale(1.08); }
}

/* Animations */
@keyframes mkp-float  { 0%,100% { transform: translate3d(0,0,0) rotate(-4deg); } 50% { transform: translate3d(8px,-18px,0) rotate(5deg); } }
@keyframes mkp-bob    { 0%,100% { transform: translate3d(0,0,0); } 50% { transform: translate3d(0,-14px,0); } }
@keyframes mkp-breathe{ 0%,100% { opacity: .4; } 50% { opacity: .95; } }
@keyframes mkp-drift  { 0%,100% { transform: translate3d(0,0,0) scale(1); } 50% { transform: translate3d(26px,-22px,0) scale(1.12); } }
@keyframes mkp-pulse  { 0%,100% { transform: scale(1); } 14% { transform: scale(1.14); } 28% { transform: scale(1); } 42% { transform: scale(1.1); } 56% { transform: scale(1); } }
@keyframes mkp-rise   { from { opacity: 0; transform: translateY(40px) rotateX(18deg) scale(.94); } to { opacity: 1; transform: none; } }

.mkp .mkp-heart { position: absolute; pointer-events: none; z-index: 0; color: var(--red); filter: drop-shadow(0 6px 10px rgba(209,31,46,.28)); animation: mkp-float 9s ease-in-out infinite, mkp-breathe 6s ease-in-out infinite; }
.mkp .mkp-orb   { position: absolute; pointer-events: none; z-index: 0; border-radius: 9999px; filter: blur(28px); background: radial-gradient(circle, rgba(209,31,46,.15), rgba(246,196,209,.08) 55%, transparent 72%); animation: mkp-drift 15s ease-in-out infinite; }
.mkp .mkp-float-soft { animation: mkp-bob 8s ease-in-out infinite; }
.mkp .mkp-float-mid  { animation: mkp-bob 6s ease-in-out infinite; }
.mkp .mkp-beat       { animation: mkp-pulse 3.2s ease-in-out infinite; transform-origin: center; }

/* Hero Stack */
.mkp .mkp-stack { perspective: 1400px; }
.mkp .mkp-stack-inner { transform-style: preserve-3d; transform: rotateY(-14deg) rotateX(6deg); transition: transform .8s cubic-bezier(.2,.7,.2,1); }
@media (hover: hover) { .mkp .mkp-stack:hover .mkp-stack-inner { transform: rotateY(-5deg) rotateX(2deg); } }
.mkp .mkp-stack-card { position: absolute; overflow: hidden; border-radius: 1.6rem; border: 5px solid #fff; background: #fff; box-shadow: 0 40px 60px -28px rgba(209,31,46,.3), 0 8px 18px rgba(14,14,14,.08); animation: mkp-rise .9s cubic-bezier(.2,.7,.2,1) both; }
.mkp .mkp-cloud { position: absolute; border-radius: 9999px; background: radial-gradient(circle at 35% 30%, #fff, #FDF1F2 70%); filter: blur(1px); box-shadow: 0 20px 40px -20px rgba(209,31,46,.2); }

.mkp .mkp-btn { position: relative; overflow: hidden; isolation: isolate; }
.mkp .mkp-btn::after { content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none; background: linear-gradient(110deg, transparent 30%, rgba(255,255,255,.45) 50%, transparent 70%); transform: translateX(-130%); transition: transform .8s ease; }
@media (hover: hover) { .mkp .mkp-btn:hover::after { transform: translateX(130%); } }

.mkp .mkp-scroll { scrollbar-width: none; }
.mkp .mkp-scroll::-webkit-scrollbar { display: none; }

/* card content reveal */
.mkp .mkp-card-body > * { opacity: 0; transform: translateY(14px); transition: opacity .55s cubic-bezier(.2,.7,.2,1), transform .55s cubic-bezier(.2,.7,.2,1); }
.mkp .mkp-card-3d[data-visible="true"] .mkp-card-body > * { opacity: 1; transform: none; }
.mkp .mkp-card-3d[data-visible="true"] .mkp-card-body > *:nth-child(1) { transition-delay: .08s; }
.mkp .mkp-card-3d[data-visible="true"] .mkp-card-body > *:nth-child(2) { transition-delay: .16s; }
.mkp .mkp-card-3d[data-visible="true"] .mkp-card-body > *:nth-child(3) { transition-delay: .24s; }
.mkp .mkp-card-3d[data-visible="true"] .mkp-card-body > *:nth-child(4) { transition-delay: .32s; }

@media (prefers-reduced-motion: reduce) {
  .mkp *, .mkp *::before, .mkp *::after { transition-duration: .01ms !important; animation: none !important; }
  .mkp [data-animate], .mkp [data-animate-stagger] > * { opacity: 1 !important; transform: none !important; }
  .mkp .mkp-card-3d:hover { transform: none !important; }
  .mkp .mkp-heart, .mkp .mkp-orb { display: none; }
  .mkp .mkp-card-body > * { opacity: 1 !important; transform: none !important; }
}
`

/* ==========================================================================
 * HOOKS
 * ======================================================================== */
function prefersReduced() {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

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
    if (prefersReduced()) return
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          const el = entry.target
          const delay = parseInt(el.getAttribute('data-delay') || '0', 10)
          const step = parseInt(el.getAttribute('data-stagger-step') || '0', 10)
          if (step) Array.from(el.children).forEach((c, i) => { c.style.transitionDelay = `${i * step}ms` })
          setTimeout(() => el.setAttribute('data-visible', 'true'), delay)
          io.unobserve(el)
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    )
    document.querySelectorAll('.mkp [data-animate], .mkp [data-animate-stagger], .mkp .mkp-card-3d').forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [])
}

function useMagnetic() {
  const onPointerMove = useCallback((e) => {
    if (prefersReduced() || (e.pointerType && e.pointerType !== 'mouse')) return
    const btn = e.currentTarget
    const r = btn.getBoundingClientRect()
    btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.18}px)`
  }, [])
  const onPointerLeave = useCallback((e) => { e.currentTarget.style.transform = '' }, [])
  return { onPointerMove, onPointerLeave }
}

function scrollToId(id) {
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' })
}

/* ==========================================================================
 * SHARED PIECES
 * ======================================================================== */
function Card({ as: Tag = 'div', className = '', tone = 'plain', padded = true, children, ...rest }) {
  const look = {
    plain: 'border-[#EAE6E1] bg-white hover:border-[#D11F2E]',
    pink:  'border-[#F3D3D6] bg-gradient-to-br from-white to-[#FDF1F2]',
  }[tone]
  return (
    <div className="mkp-card-wrap h-full">
      <Tag {...rest} className={`mkp-card-3d h-full rounded-3xl border ${look} ${padded ? 'p-4' : ''} ${className}`}>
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

function Eyebrow({ children, center = false }) {
  return (
    <span className="inline-flex items-center gap-2 font-serif text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#D11F2E]">
      {children}
      {!center && <span className="h-px w-10 bg-[#D11F2E]/60" aria-hidden="true" />}
    </span>
  )
}

function Primary({ children, onClick, className = '' }) {
  const mag = useMagnetic()
  return (
    <button type="button" onClick={onClick} {...mag}
      className={`mkp-btn inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full bg-[#D11F2E] px-7 py-2.5 text-sm font-bold text-white shadow-[0_14px_28px_-8px_rgba(209,31,46,0.5)] transition duration-200 hover:bg-[#A8121F] hover:shadow-[0_22px_36px_-10px_rgba(209,31,46,0.6)] active:scale-[.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0E0E] focus-visible:ring-offset-2 max-sm:flex-1 ${className}`}>
      {children}
    </button>
  )
}

function Ghost({ children, onClick }) {
  const mag = useMagnetic()
  return (
    <button type="button" onClick={onClick} {...mag}
      className="mkp-btn inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border-2 border-[#EAE6E1] bg-white px-6 py-2.5 text-sm font-bold text-[#0E0E0E] shadow-[0_10px_24px_-14px_rgba(0,0,0,.15)] backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:border-[#D11F2E] hover:text-[#A8121F] hover:shadow-[0_16px_32px_-12px_rgba(209,31,46,.25)] active:scale-[.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E0E0E] focus-visible:ring-offset-2 max-sm:flex-1">
      {children}
    </button>
  )
}

function SectionHead({ eyebrow, title, accent, text, className = 'mb-6', center = true }) {
  return (
    <div data-animate="fade-down" className={`${center ? 'mx-auto max-w-3xl text-center' : ''} ${className}`}>
      {eyebrow && <div className="mb-1.5"><Eyebrow center={center}>{eyebrow}</Eyebrow></div>}
      <h2 className={H2}>{title}{accent && <> <span className="italic text-[#D11F2E]">{accent}</span></>}</h2>
      <div className={`${center ? 'mx-auto' : ''} mt-3 flex w-fit items-center gap-2`} aria-hidden="true">
        <span className="h-px w-12 bg-gradient-to-r from-transparent to-[#D11F2E]" />
        <Heart size={12} fill="#D11F2E" className="mkp-beat text-[#D11F2E]" />
        <span className="h-px w-12 bg-gradient-to-l from-transparent to-[#D11F2E]" />
      </div>
      {text && <p className={`${LEAD} ${center ? 'mx-auto' : ''} mt-3 max-w-xl`}>{text}</p>}
    </div>
  )
}

function IconTile({ Icon, round = false, big = false }) {
  const size = big ? 'h-16 w-16' : 'h-12 w-12'
  return (
    <div className={`mkp-icon grid ${size} shrink-0 place-items-center border border-[#F3D3D6] text-[#D11F2E] ${round ? 'rounded-full' : 'rounded-2xl'}`}>
      <Icon size={big ? 28 : 22} aria-hidden="true" />
    </div>
  )
}

/* ==========================================================================
 * ABOVE-THE-FOOTER CTA (Clean, matching Landing.jsx)
 * ======================================================================== */
function CtaBand({ title, accent, text, label, onClick }) {
  return (
    <section data-animate="zoom-in" className={`${WRAP} pb-12 pt-8`}>
      <div className="relative flex flex-col items-center justify-between gap-6 overflow-hidden rounded-[2rem] border border-[#F3D3D6] bg-[#FDF1F2] px-6 py-8 shadow-[0_8px_30px_rgba(209,31,46,.06)] sm:flex-row sm:px-12 sm:py-10">
        <Dreamscape orbs={[['-right-8 -top-12', 190, 1], ['left-[45%] -bottom-14', 150, 5]]} hearts={[['right-[34%] top-4 hidden sm:block', 22, 1], ['left-6 top-6', 14, 2]]} />
        <div className="relative z-[1] text-center sm:text-left">
          <h2 className="font-serif text-[clamp(1.6rem,3vw,2.2rem)] font-medium leading-[1.12] text-[#0E0E0E]">
            {title} <span className="italic text-[#D11F2E]">{accent}</span>
          </h2>
          {text && <p className="mt-2 text-sm text-[#6B6B6B]">{text}</p>}
        </div>
        <div className="relative z-[1] shrink-0">
          <Primary onClick={onClick}>{label} <ArrowRight size={15} /></Primary>
        </div>
      </div>
    </section>
  )
}

/* ==========================================================================
 * HERO STACK
 * ======================================================================== */
function HeroStack() {
  const [a, b, c] = FEATURED_EXPERIENCES
  return (
    <div data-animate="zoom-in" data-delay="120" className="mkp-stack relative z-[1] h-[400px] sm:h-[460px] md:h-full md:min-h-[460px]">
      <div className="mkp-cloud left-[4%] top-[8%] h-[88%] w-[92%] rounded-[3rem] opacity-80" aria-hidden="true" />
      <div className="mkp-stack-inner absolute inset-0">
        <div className="mkp-stack-card left-[4%] top-[14%] h-[52%] w-[44%] sm:w-[40%]" style={{ animationDelay: '.1s', transform: 'translateZ(0px) rotate(-6deg)' }}>
          <img src={a.image} alt={a.title} loading="eager" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />
        </div>
        <div className="mkp-stack-card right-[4%] top-[4%] h-[58%] w-[46%] sm:w-[42%]" style={{ animationDelay: '.25s', transform: 'translateZ(40px) rotate(5deg)' }}>
          <img src={b.image} alt={b.title} loading="eager" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />
        </div>
        <div className="mkp-stack-card bottom-[6%] left-[24%] h-[40%] w-[52%]" style={{ animationDelay: '.4s', transform: 'translateZ(80px) rotate(-2deg)' }}>
          <img src={c.image} alt={c.title} loading="eager" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />
          <div className="absolute inset-0 bg-gradient-to-t from-[#A8121F]/60 to-transparent" aria-hidden="true" />
          <p className="absolute bottom-2 left-3 font-serif text-lg font-bold italic text-white sm:text-2xl">Your next memory.</p>
        </div>
      </div>
      <div className="mkp-float-mid mkp-glass absolute left-[2%] top-[4%] z-[3] flex items-center gap-2 rounded-2xl px-3 py-2">
        <CalendarCheck size={15} className="text-[#D11F2E]" aria-hidden="true" />
        <span className="text-xs font-bold text-[#0E0E0E]">Instant booking</span>
      </div>
      <div className="mkp-float-soft mkp-glass absolute right-[0%] top-[52%] z-[3] flex items-center gap-2 rounded-2xl px-3 py-2">
        <MapPin size={16} className="text-[#D11F2E]" aria-hidden="true" />
        <span className="text-xs font-bold text-[#0E0E0E]">Kigali, Rwanda</span>
      </div>
      <div className="mkp-float-fast absolute bottom-[34%] left-[0%] z-[3] grid h-12 w-12 place-items-center rounded-full border border-[#F3D3D6] bg-white shadow-xl">
        <Camera size={20} className="text-[#D11F2E]" aria-hidden="true" />
      </div>
    </div>
  )
}

/* ==========================================================================
 * HOW IT WORKS
 * ======================================================================== */
function HowItWorks() {
  return (
    <section id="how-it-works" className={`${SECTION} scroll-mt-[96px]`}>
      <SectionHead eyebrow="Simple booking" title="How booking" accent="works." text="Three steps from discovery to a booked experience." className="mb-8" />
      <div data-animate-stagger data-stagger-step="100" className="grid gap-5 md:grid-cols-3">
        {HOW_IT_WORKS.map(({ Icon, title, text }) => (
          <Card key={title} tone="pink" className="flex flex-col items-center !p-6 text-center">
            <IconTile Icon={Icon} round big />
            <h3 className="mt-4 font-serif text-lg font-bold text-[#0E0E0E]">{title}</h3>
            <p className="mt-1.5 max-w-[26ch] text-sm text-[#555]">{text}</p>
          </Card>
        ))}
      </div>
    </section>
  )
}

/* ==========================================================================
 * PAGE
 * ======================================================================== */
export default function ExperiencesExplore() {
  const navigate = useNavigate()
  const tilt = useCardTilt()
  useRevealOnScroll()

  const [cat, setCat] = useState(null)
  const [saved, setSaved] = useState(() => new Set())

  const visible = (cat ? FEATURED_EXPERIENCES.filter((x) => x.cat === cat) : FEATURED_EXPERIENCES).slice(0, 3)
  const onBook = () => navigate('/register')

  const toggleSaved = (id) => {
    setSaved((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const showAll = () => { setCat(null); scrollToId('featured') }

  return (
    <div className="mkp min-h-screen font-sans text-[#0E0E0E]" {...tilt}>
      <style>{MKP_CSS}</style>
      <Navbar />

      <main className="pt-[82px]">
        {/* 1. HERO */}
        <section className={`${WRAP} pt-3 pb-4`}>
          <div className="relative grid items-center gap-6 md:min-h-[500px] md:grid-cols-[1fr_1fr] md:gap-8">
            <Dreamscape
              orbs={[['-left-16 -top-12', 240, 0], ['right-[10%] bottom-0', 220, 4]]}
              hearts={[['left-[46%] top-4 hidden md:block', 22, 0], ['left-[3%] bottom-2 hidden md:block', 15, 2.5]]}
            />
            <div data-animate="fade-right" className="relative z-[1] flex flex-col justify-center py-2 md:py-6">
              <div><Eyebrow><Sparkles size={13} aria-hidden="true" /> Curated experiences in Rwanda</Eyebrow></div>
              <h1 className={`${H1} mt-3`}>
                Discover your next <span className="italic text-[#D11F2E]">great adventure.</span>
              </h1>
              <p className={`${LEAD} mt-4 max-w-[48ch]`}>
                From mountain retreats to cultural festivals, find and book unique experiences curated just for you.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Primary onClick={() => scrollToId('featured')}>Explore Now <ArrowRight size={15} /></Primary>
                <Ghost onClick={() => scrollToId('how-it-works')}><Play size={13} fill="currentColor" aria-hidden="true" /> How booking works</Ghost>
              </div>
              <ul className="mt-6 flex flex-wrap items-center gap-y-2 text-xs font-semibold text-[#4A4A4A]">
                {TRUST.map(({ Icon, label }, i) => (
                  <li key={label} className={`flex items-center gap-2 ${i ? 'ml-4 border-l border-[#EAE6E1] pl-4' : ''}`}>
                    <Icon size={22} className="text-[#D11F2E]" aria-hidden="true" /> {label}
                  </li>
                ))}
              </ul>
            </div>
            <HeroStack />
          </div>
        </section>

        {/* 2. HOW BOOKING WORKS */}
        <HowItWorks />

        {/* 3. CATEGORIES */}
        <section className={SECTION}>
          <SectionHead title="Popular" accent="categories." text="Pick a mood to filter the experiences below." />
          <div data-animate-stagger data-stagger-step="70" className="mkp-scroll -mx-5 flex gap-3 overflow-x-auto px-5 pb-6 pt-2 sm:mx-0 sm:flex-wrap sm:justify-center sm:gap-5 sm:overflow-visible sm:px-0">
            {POPULAR_CATEGORIES.map(({ id, key, label, Icon }) => {
              const active = cat === key
              return (
                <div key={id} className="w-[7.5rem] shrink-0 sm:w-[8.5rem]">
                  <Card as="button" type="button" tone={active ? 'pink' : 'plain'} padded={false} aria-pressed={active}
                    onClick={() => { setCat(active ? null : key); scrollToId('featured') }}
                    className={`flex w-full flex-col items-center px-2 py-5 text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D11F2E] ${active ? '!border-[#D11F2E]' : ''}`}>
                    <IconTile Icon={Icon} round big />
                    <span className={`mt-3 whitespace-pre-line text-xs font-bold leading-tight ${active ? 'text-[#D11F2E]' : 'text-[#0E0E0E]'}`}>{label}</span>
                  </Card>
                </div>
              )
            })}
          </div>
        </section>

        {/* 4. FEATURED — 3 cards, animated content */}
        <section id="featured" className={`${SECTION} scroll-mt-[96px]`}>
          <SectionHead eyebrow="Find your next memory" title="Featured" accent="experiences." text="Hand-picked experiences hosted by verified providers." className="mb-3" />
          <div className="mb-5 flex justify-center">
            <button type="button" onClick={showAll} className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D11F2E] transition hover:gap-2.5">
              {cat ? `Showing ${cat} — view all experiences` : 'View all experiences'} <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>

          {visible.length === 0 ? (
            <div className="mx-auto max-w-md rounded-3xl border border-[#F3D3D6] bg-[#FDF1F2] p-6 text-center">
              <p className="text-sm font-semibold text-[#4A4A4A]">No experiences in this category yet. New ones are added all the time.</p>
              <div className="mt-3 flex justify-center"><Ghost onClick={() => setCat(null)}>Show all experiences</Ghost></div>
            </div>
          ) : (
            <div data-animate-stagger data-stagger-step="80" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((x) => {
                const isSaved = saved.has(x.id)
                return (
                  <Card key={x.id} as="article" padded={false} className="flex flex-col overflow-hidden !rounded-[1.75rem]">
                    <div className="relative aspect-[16/11] overflow-hidden bg-[#FDF1F2]">
                      <img src={x.image} alt={x.title} loading="lazy" onError={(ev) => { ev.currentTarget.style.display = 'none' }} className="mkp-zoom h-full w-full object-cover" />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" aria-hidden="true" />
                      <span className="mkp-glass absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold text-[#A8121F]">
                        <span className="h-2 w-2 rounded-full bg-green-500" aria-hidden="true" /> Available Today
                      </span>
                      <button type="button" onClick={() => toggleSaved(x.id)} aria-pressed={isSaved}
                        aria-label={isSaved ? `Remove ${x.title} from saved` : `Save ${x.title}`}
                        className="absolute right-3 top-3 z-[3] grid h-10 w-10 place-items-center rounded-full bg-white/95 text-[#D11F2E] shadow-md transition hover:scale-110 active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D11F2E]">
                        <Heart size={18} fill={isSaved ? 'currentColor' : 'none'} className={isSaved ? 'mkp-beat' : ''} aria-hidden="true" />
                      </button>
                      <span className="absolute bottom-3 left-3 rounded-full bg-white px-3 py-1 text-sm font-extrabold text-[#A8121F] shadow-lg">{x.price}</span>
                    </div>

                    {/* animated card body */}
                    <div className="mkp-card-body flex flex-1 flex-col p-5">
                      <h3 className="font-serif text-xl font-bold leading-tight">{x.title}</h3>
                      <div className="mt-3 flex flex-1 flex-col gap-2 text-sm font-medium text-[#555]">
                        <span className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0 text-[#D11F2E]" aria-hidden="true" /> {x.location}</span>
                        <span className="flex items-center gap-2"><Clock className="h-4 w-4 shrink-0 text-[#D11F2E]" aria-hidden="true" /> {x.duration}</span>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#EAE6E1] pt-4">
                        <div>
                          <span className="block text-[11px] font-medium text-[#777]">Starting from</span>
                          <span className="text-base font-extrabold text-[#0E0E0E]">{x.price}</span>
                        </div>
                        <Primary onClick={onBook}>Book Now</Primary>
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </section>

        {/* 5. TOP PROVIDERS */}
        <section className={SECTION}>
          <div data-animate="flip-up" className="relative overflow-hidden rounded-[2rem] border border-[#F3D3D6] bg-[#FDF1F2] p-5 sm:p-10">
            <Dreamscape orbs={[['-right-10 -top-12', 190, 1]]} hearts={[['right-6 top-5 hidden md:block', 18, 1]]} />
            <div className="relative z-[1]">
              <SectionHead eyebrow="Trusted by thousands" title="Top rated" accent="providers." text="Verified hosts across Rwanda." />
              <div data-animate-stagger data-stagger-step="80" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {TOP_PROVIDERS.map((p) => (
                  <Card key={p.id} tone="plain" className="flex flex-col items-center !p-6 text-center">
                    <div className="mb-3">
                      <div className="mkp-icon grid h-16 w-16 place-items-center rounded-full border border-[#F3D3D6] font-serif text-2xl font-bold text-[#D11F2E]">{p.name.charAt(0)}</div>
                    </div>
                    <h3 className="text-base font-extrabold">{p.name}</h3>
                    <p className="mt-1 text-xs font-medium text-[#555]">{p.type}</p>
                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#F3D3D6] bg-[#FDF1F2] px-3 py-1 text-xs font-extrabold text-[#A8121F]">
                      <Star className="h-3.5 w-3.5 fill-[#D11F2E] text-[#D11F2E]" aria-hidden="true" /> {p.rating}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 6. CTA */}
        <CtaBand title="Ready to book your" accent="next experience?" text="Discover. Book. Enjoy." label="Explore Now" onClick={() => scrollToId('featured')} />
      </main>

      <SiteFooter />
    </div>
  )
}