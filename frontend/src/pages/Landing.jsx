import { useState, useEffect, useRef, useCallback } from 'react'
import { useLocation, Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { rememberIntended, intendedDestination } from '../utils/authRedirect'
import SiteFooter from '../components/Footer'
import LandingContent from '../components/landing/LandingContent'
import { LandingMotionProvider } from '../components/landing/LandingMotionContext'
import { SlideshowProvider } from '../components/landing/PageSlideshow'
import { useAuth } from '../context/AuthContext'
import ScrollProgressBar from '../components/motion/ScrollProgressBar'
import initMotion, { prefersReducedMotion } from '../components/motion/dataReveal'
import { TIMING } from '../components/landing/landingMotion'
import useLandingData from '../components/landing/useLandingData'
import {
  ArrowRight, Heart, Play, Pause, ShieldCheck, Users, Globe,
  MousePointerClick, ChevronDown, ChevronLeft, ChevronRight,
  Flag, BookOpen, EyeOff, Fingerprint, MessagesSquare, HeartHandshake,
  MapPin, UserCheck, Shield, Lock, Link2, Sparkles, BadgeCheck,
  Mic, Star, Flame, Smile, ThumbsUp, Coffee, Camera, Footprints, Users2
} from 'lucide-react'
import '../styles/landing-scroll.css'

/* ======================= CONFIG ======================= */

const SECTION_MAP = {
  '/': 'home', '/about': 'about', '/how-it-works': 'how-it-works',
  '/features': 'features', '/safety-center': 'safety',
  '/my-experience': 'experiences', '/experiences': 'experiences',
  '/community': 'community',
}

const LOADER_FLAG = 'rnet_intro_seen'
const HERO_IMAGE = '/hero_image2.png'
const SLIDE_INTERVAL = 6000
const SAFETY_PORTRAIT =
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=900&q=80'

// ROMANTIC SLIDES FOR LEFT SIDE
const SLIDES = [
  {
    eyebrow: 'Real Connections. Lasting Love.',
    headline: 'Find your person. Build something beautiful.',
    description: 'Meet genuine people, discover meaningful connections, and create relationships that feel like home — wherever you are.',
    primaryLabel: 'Join ROAD Today',
    secondaryLabel: 'Watch How It Works',
    caption: 'Together is better.',
  },
  {
    eyebrow: 'Meaningful Beginnings.',
    headline: 'Share your story. Find your match.',
    description: 'Connect with people who share your values and are ready for something real. No swiping, just genuine conversations.',
    primaryLabel: 'Start Your Journey',
    secondaryLabel: 'How It Works',
    caption: 'Meaningful moments.',
  },
  {
    eyebrow: 'Across Borders. Close to Heart.',
    headline: 'Love knows no distance.',
    description: 'Discover meaningful connections across Rwanda and beyond. Build a bond that transcends borders.',
    primaryLabel: 'Explore Connections',
    secondaryLabel: 'Learn More',
    caption: 'Laughter travels.',
  },
]

const TESTIMONIALS = [
  { name: 'Aline, Kigali', text: 'I never thought I\'d find someone who truly gets me.' },
  { name: 'Eric, Huye', text: 'The conversations here feel different — real and honest.' },
  { name: 'Grace, Musanze', text: 'Met my best friend through a shared love of hiking.' },
  { name: 'Patrick, Rubavu', text: 'Finally, a place where people are serious about connection.' },
]

const LIVE_ACTIVITY = [
  'Aline from Kigali just joined',
  'Eric and Grace matched 2 minutes ago',
  'New members joined from Musanze',
  'Chantal shared her first story',
]

const EMOJI_REACTIONS = [
  { emoji: '❤️', label: 'Love this' },
  { emoji: '😊', label: 'Feels right' },
  { emoji: '🔥', label: 'Exciting' },
  { emoji: '👏', label: 'Well done' },
  { emoji: '💯', label: 'Real' },
]

const TRUST_ITEMS = [
  { Icon: Heart, title: 'Meaningful Connections', desc: 'Find people who truly value you.', to: '/about' },
  { Icon: ShieldCheck, title: 'Your Safety First', desc: 'A trusted and secure platform.', to: '/safety-center' },
  { Icon: MousePointerClick, title: 'Easy to Use', desc: 'Simple, smooth, and enjoyable experience.', to: '/how-it-works' },
  { Icon: Users, title: 'A Growing Community', desc: 'Connect with people across Rwanda.', to: '/community' },
]

const COMMUNITY_MOMENTS = [
  { img: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=800&q=80', label: 'Shared laughter' },
  { img: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=800&q=80', label: 'Genuine belonging' },
  { img: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80', label: 'Across cultures' },
]

const SHARED_EXPERIENCES = [
  {
    img: 'https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?auto=format&fit=crop&w=900&q=80',
    title: 'Sunset walks & quiet talks',
    desc: 'The best memories often start with a simple walk and an honest conversation.',
    tag: 'First dates',
    Icon: Footprints,
  },
  {
    img: 'https://images.unsplash.com/photo-1543269865-cbf427effbad?auto=format&fit=crop&w=900&q=80',
    title: 'Coffee that turns into hours',
    desc: 'One cup becomes three. Time disappears when the conversation feels right.',
    tag: 'Deep talks',
    Icon: Coffee,
  },
  {
    img: 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=900&q=80',
    title: 'Adventures, big and small',
    desc: 'New places feel different when you have someone to share them with.',
    tag: 'Shared adventures',
    Icon: Users2,
  },
]

const SAFETY_PILLARS = [
  { Icon: EyeOff, title: 'Privacy controls', desc: 'You choose who sees your story. Granular controls put you in charge of your visibility.', accent: '01' },
  { Icon: Fingerprint, title: 'Account protection', desc: 'Verified identities and secure sign-in keep your account genuinely yours.', accent: '02' },
  { Icon: Flag, title: 'Reporting & moderation', desc: 'Real humans review reports quickly. A calm, kind community is enforced, not assumed.', accent: '03' },
  { Icon: BookOpen, title: 'Community guidelines', desc: 'Clear, human-written guidelines that protect the respect everyone deserves.', accent: '04' },
]

/* ======================= STYLES ======================= */

const customStyles = `
  html { scroll-padding-top: 82px; }
  .rnet-landing {
    --red: #D11F2E; --red-deep: #A8121F; --red-soft: #FDF1F2;
    --ink: #0E0E0E; --ink-soft: #2A2A2A; --muted: #6B6B6B;
    --line: #EAE6E1; --gray-soft: #F5F4F2;
    --ease: cubic-bezier(.2,.8,.2,1);
    font-family: 'Inter', ui-sans-serif, system-ui, sans-serif;
    background: #ffffff; color: var(--ink);
  }
  .rnet-landing .font-serif { font-family: 'Playfair Display', Georgia, serif; }
  .text-warm { color: var(--red-deep); }
  .rnet-section-header-lines { display: flex; align-items: center; justify-content: center; gap: 14px; }
  .rnet-section-header-lines::before, .rnet-section-header-lines::after {
    content: ''; height: 1px; flex: 1; max-width: 90px;
    background: linear-gradient(90deg, transparent, var(--line));
  }
  .rnet-section-header-lines::after { background: linear-gradient(270deg, transparent, var(--line)); }
  .rnet-landing a:focus-visible, .rnet-landing button:focus-visible { outline: 2px solid var(--red); outline-offset: 4px; }
`

const heroStyles = `
  .hero-section {
    --ease: cubic-bezier(.2,.8,.2,1);
    --ink: #0E0E0E; --text: #4A4A4A; --red: #D11F2E; --red-deep: #A8121F; --red-soft: #FDF1F2; --line: #EAE6E1;
    --scroll-progress: 0;
    position: relative; isolation: isolate; width: 100%; min-height: clamp(620px, 88vh, 820px);
    padding: 10px 0 24px; background: #fff; font-family: 'Inter', ui-sans-serif, system-ui, sans-serif;
    color: var(--ink); overflow: hidden; display: flex; align-items: center; perspective: 1400px;
  }
  .hero-section *, .hero-section *::before, .hero-section *::after { box-sizing: border-box; }
  .hero-section :focus-visible { outline: 2px solid var(--red); outline-offset: 3px; border-radius: 8px; }

  /* ---- ambient background ---- */
  .hero-bg { position: absolute; inset: -6% 0; z-index: -3; pointer-events: none; overflow: hidden; translate: 0 calc(var(--scroll-progress) * 30px); }
  .hero-bg::before, .hero-bg::after { content: ''; position: absolute; border-radius: 50%; filter: blur(60px); will-change: transform, opacity; }
  .hero-bg::before { width: 55vw; height: 55vw; max-width: 760px; max-height: 760px; right: -8%; top: -6%; background: radial-gradient(circle, rgba(209,31,46,.14) 0%, transparent 65%); animation: heroDriftA 18s ease-in-out infinite alternate; }
  .hero-bg::after { width: 45vw; height: 45vw; max-width: 620px; max-height: 620px; left: -10%; bottom: -12%; background: radial-gradient(circle, rgba(14,14,14,.07) 0%, transparent 65%); animation: heroDriftB 22s ease-in-out infinite alternate; }
  @keyframes heroDriftA { 0% { transform: translate3d(0,0,0) scale(1); opacity: .9; } 100% { transform: translate3d(-60px,40px,0) scale(1.12); opacity: 1; } }
  @keyframes heroDriftB { 0% { transform: translate3d(0,0,0) scale(1.05); opacity: .8; } 100% { transform: translate3d(70px,-30px,0) scale(.95); opacity: 1; } }

  /* ---- decorative drawn lines ---- */
  .hero-lines { position: absolute; inset: 0; z-index: -2; width: 100%; height: 100%; pointer-events: none; translate: 0 calc(var(--scroll-progress) * -20px); }
  .hero-lines path { fill: none; stroke: #E8C9CC; stroke-width: 1.2; stroke-linecap: round; vector-effect: non-scaling-stroke; stroke-dasharray: 1; stroke-dashoffset: 1; animation: heroLineDraw 3.2s var(--ease) .5s forwards; }
  .hero-lines path:nth-child(2) { stroke: #F0D6D8; animation-delay: .9s; animation-duration: 3.6s; }
  @keyframes heroLineDraw { to { stroke-dashoffset: 0; } }

  /* ---- glowing particles ---- */
  .hero-particles { position: absolute; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; translate: 0 calc(var(--scroll-progress) * -70px); }
  .hero-particles span { position: absolute; width: calc(4px + var(--i) * .6px); height: calc(4px + var(--i) * .6px); border-radius: 50%; background: radial-gradient(circle, rgba(209,31,46,.55), rgba(209,31,46,0) 70%); left: calc(6% + var(--i) * 9.5%); bottom: -12px; animation: heroParticle calc(12s + var(--i) * 1.4s) linear infinite; animation-delay: calc(var(--i) * -1.9s); }
  @keyframes heroParticle { 0% { transform: translate3d(0,0,0); opacity: 0; } 15% { opacity: 1; } 50% { transform: translate3d(14px,-280px,0); } 100% { transform: translate3d(-10px,-560px,0); opacity: 0; } }

  .hero-container { width: 100%; max-width: 1440px; margin: 0 auto; padding: 0 1.25rem; display: grid; grid-template-columns: 1fr 1.1fr; gap: 32px; align-items: center; transform-style: preserve-3d; }
  @media (min-width: 640px) { .hero-container { padding: 0 2rem; } }
  @media (min-width: 1024px) { .hero-container { padding: 0 2.75rem; } }

  .hero-content { position: relative; z-index: 2; max-width: 580px; min-height: 400px; display: flex; flex-direction: column; justify-content: center; transform: translate3d(0, calc(var(--scroll-progress) * -24px), 0) scale(calc(1 - var(--scroll-progress) * 0.04)); opacity: calc(1 - var(--scroll-progress) * 0.85); transition: transform .15s linear, opacity .15s linear; will-change: transform, opacity; }

  /* ---- staggered entrance ---- */
  .slide-content > * { opacity: 0; transform: translateY(18px); animation: heroStaggerIn .8s var(--ease) forwards; }
  .slide-content > .hero-eyebrow-wrap { animation-delay: .05s; }
  .slide-content > .hero-heading { opacity: 1; transform: none; animation: none; }
  .slide-content > .hero-desc { animation-delay: .55s; }
  .slide-content > .hero-actions { animation-delay: .75s; }
  @keyframes heroStaggerIn { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }

  .hero-eyebrow-wrap { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; }
  .hero-eyebrow { font-size: 11px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: var(--red); }
  .hero-eyebrow-line { height: 1px; width: 56px; background: var(--red); opacity: .6; transform-origin: left; animation: heroLineGrow 1s var(--ease) .2s both; }
  @keyframes heroLineGrow { from { transform: scaleX(0); opacity: 0; } to { transform: scaleX(1); opacity: .6; } }

  /* ---- masked word reveal ---- */
  .hero-heading { margin: 0 0 20px; font-family: 'Playfair Display', Georgia, serif; font-size: clamp(44px, 4.7vw, 74px); font-weight: 500; line-height: 1.05; letter-spacing: -.02em; color: var(--ink); }
  .hero-line { display: block; position: relative; }
  .hero-word { display: inline-block; overflow: hidden; vertical-align: top; padding-bottom: .16em; margin-bottom: -.16em; }
  .hero-word-inner { display: inline-block; transform: translateY(108%) rotate(3deg); transform-origin: left bottom; animation: heroWordIn .95s var(--ease) calc(.15s + var(--w) * .09s) forwards; }
  @keyframes heroWordIn { to { transform: translateY(0) rotate(0deg); } }
  .hero-line--accent { font-style: italic; color: var(--red-deep); padding-bottom: 10px; }
  .hero-underline { position: absolute; left: 0; bottom: 0; width: 100%; height: 10px; overflow: visible; }
  .hero-underline path { fill: none; stroke: var(--red); stroke-width: 2; stroke-linecap: round; opacity: .55; vector-effect: non-scaling-stroke; stroke-dasharray: 1; stroke-dashoffset: 1; animation: heroLineDraw 1.3s var(--ease) 1.1s forwards; }

  .hero-desc { max-width: 440px; margin: 0 0 26px; font-size: 16px; line-height: 1.7; color: var(--text); }

  .hero-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; }
  .hero-btn-primary, .hero-btn-secondary { --mx: 0px; --my: 0px; --lift: 0px; --press: 1; transform: translate3d(var(--mx), calc(var(--my) + var(--lift)), 0) scale(var(--press)); transition: transform .3s var(--ease), box-shadow .3s var(--ease), background .3s ease, border-color .3s ease, color .3s ease; will-change: transform; }
  .hero-btn-primary:hover, .hero-btn-secondary:hover { --lift: -3px; }
  .hero-btn-primary:active, .hero-btn-secondary:active { --press: .96; --lift: 0px; }
  .hero-btn-primary { position: relative; overflow: hidden; isolation: isolate; display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 50px; padding: 0 27px; border-radius: 999px; background: var(--red); color: #fff; font-size: 14px; font-weight: 700; text-decoration: none; box-shadow: 0 12px 26px -10px rgba(209,31,46,.55); }
  .hero-btn-primary::before { content: ''; position: absolute; inset: 0; z-index: -1; background: linear-gradient(110deg, transparent 30%, rgba(255,255,255,.28) 50%, transparent 70%); transform: translateX(-130%); transition: transform .9s ease; }
  .hero-btn-primary:hover::before { transform: translateX(130%); }
  .hero-btn-primary:hover { background: var(--red-deep); box-shadow: 0 18px 32px -10px rgba(209,31,46,.6); }
  .hero-btn-primary svg { transition: transform .3s var(--ease); }
  .hero-btn-primary:hover svg { transform: translateX(5px); }

  /* Pulse ring around primary CTA */
  .hero-btn-primary::after {
    content: ''; position: absolute; inset: -4px; border-radius: inherit;
    border: 2px solid var(--red); opacity: 0;
    animation: btnPulse 2.6s ease-out infinite;
    pointer-events: none;
  }
  @keyframes btnPulse { 0% { transform: scale(.94); opacity: .7; } 100% { transform: scale(1.25); opacity: 0; } }

  .hero-btn-secondary { display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 50px; padding: 0 24px; border: 1.5px solid #D8D3CA; border-radius: 999px; background: rgba(255,255,255,.55); color: var(--ink); font-size: 14px; font-weight: 700; text-decoration: none; backdrop-filter: blur(6px); }
  .hero-btn-secondary:hover { background: var(--red-soft); border-color: var(--red); color: var(--red-deep); }

  .hero-trust { display: flex; flex-wrap: wrap; align-items: center; margin-top: 34px; }
  .hero-trust-item { display: flex; align-items: center; gap: 9px; padding: 4px 17px; font-size: 12px; font-weight: 700; color: var(--ink); opacity: 0; animation: heroStaggerIn .8s var(--ease) calc(1s + var(--t) * .14s) forwards; transition: color .3s ease; }
  .hero-trust-item:first-child { padding-left: 0; }
  .hero-trust-item + .hero-trust-item { border-left: 1px solid #E4E0DA; }
  .hero-trust-item svg { color: var(--red); flex: none; transition: transform .3s ease; }
  .hero-trust-item:hover svg { transform: scale(1.15); }

  /* ---- 3D image stage ---- */
  .hero-visual { position: relative; z-index: 1; width: 100%; display: flex; align-items: center; justify-content: center; perspective: 1100px; transform-style: preserve-3d; transform: translate3d(0, calc(var(--scroll-progress) * -40px), calc(var(--scroll-progress) * 80px)) rotateX(calc(var(--scroll-progress) * 8deg)) rotateZ(calc(var(--scroll-progress) * -2deg)) scale(calc(1 + var(--scroll-progress) * 0.06)); transition: transform .15s linear; will-change: transform; }
  .hero-image-wrap { position: relative; width: 100%; max-width: 650px; display: flex; align-items: center; justify-content: center; transform-style: preserve-3d; }
  .hero-stage { position: relative; width: 100%; animation: heroVisualIn 1.2s var(--ease) both, heroKenBurns 16s ease-in-out 1.2s infinite alternate; }
  @keyframes heroVisualIn { from { opacity: 0; translate: 24px 10px; } to { opacity: 1; translate: 0 0; } }
  @keyframes heroKenBurns { 0% { scale: 1; } 100% { scale: 1.035; } }
  .hero-image { width: 100%; height: auto; object-fit: contain; object-position: center; display: block; filter: drop-shadow(0 34px 50px rgba(0,0,0,.16)) drop-shadow(0 10px 18px rgba(0,0,0,.08)); }
  .hero-image--in { animation: heroImgIn 1.1s var(--ease) both; }
  .hero-image--out { position: absolute; inset: 0; height: 100%; pointer-events: none; animation: heroImgOut 1s var(--ease) both; }
  .hero-image--in[data-dir='1'] { --from: 46px; }
  .hero-image--in[data-dir='-1'] { --from: -46px; }
  .hero-image--out[data-dir='1'] { --to: -46px; }
  .hero-image--out[data-dir='-1'] { --to: 46px; }
  @keyframes heroImgIn { from { opacity: 0; transform: translate3d(var(--from, 0px),0,0) scale(1.07); } to { opacity: 1; transform: translate3d(0,0,0) scale(1); } }
  @keyframes heroImgOut { from { opacity: 1; transform: translate3d(0,0,0) scale(1); } to { opacity: 0; transform: translate3d(var(--to, 0px),0,0) scale(.95); } }

  /* ---- floating emotional elements ---- */
  .hero-floating { position: absolute; inset: 0; z-index: 4; pointer-events: none; transform-style: preserve-3d; }
  .hero-float { position: absolute; display: block; animation: heroFloat 5.2s ease-in-out infinite; }
  .hero-float svg { display: block; width: 100%; height: 100%; }
  .hero-float--heart { color: #E4A6AC; filter: drop-shadow(0 3px 6px rgba(0,0,0,.08)); }
  .hero-float--heart svg { stroke-width: 1.5; fill: none; }
  .hero-float--one { width: 17px; height: 17px; top: 19%; left: 7%; transform: translateZ(40px); }
  .hero-float--two { width: 13px; height: 13px; top: 34%; right: 9%; opacity: .6; animation-delay: -1.5s; transform: translateZ(60px); }
  .hero-float--three { width: 21px; height: 21px; bottom: 22%; left: 13%; opacity: .7; animation-delay: -2.7s; transform: translateZ(80px); }
  .hero-float--four { width: 11px; height: 11px; top: 13%; right: 22%; opacity: .55; animation-delay: -3.2s; transform: translateZ(30px); }
  .hero-chip { width: 40px; height: 40px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: rgba(255,255,255,.72); border: 1px solid rgba(255,255,255,.9); color: var(--red); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); box-shadow: 0 14px 28px -12px rgba(0,0,0,.25), 0 1px 0 #fff inset; }
  .hero-chip svg { width: 18px; height: 18px; }
  .hero-chip--link { top: 8%; left: 30%; transform: translateZ(90px); animation-delay: -.8s; }
  .hero-chip--spark { bottom: 30%; right: 4%; transform: translateZ(110px); animation-delay: -2.2s; }
  .hero-float--glow { width: 14px; height: 14px; border-radius: 50%; background: radial-gradient(circle, rgba(209,31,46,.7), transparent 70%); top: 48%; left: 3%; transform: translateZ(60px); animation: heroGlow 3.6s ease-in-out infinite; }

  /* Interactive Match Card */
  .hero-match-card {
    position: absolute; z-index: 8; bottom: 5%; right: -5%;
    padding: 16px; border-radius: 20px; background: rgba(255,255,255,.85);
    backdrop-filter: blur(16px); border: 1px solid rgba(255,255,255,.9);
    box-shadow: 0 24px 48px -12px rgba(0,0,0,.25), 0 1px 0 #fff inset;
    transform: translateZ(120px) rotate(3deg); animation: heroFloat 6s ease-in-out infinite;
  }
  .hero-match-inner { display: flex; align-items: center; gap: 12px; }
  .hero-match-img { width: 44px; height: 44px; border-radius: 50%; object-fit: cover; border: 2px solid #fff; box-shadow: 0 4px 12px rgba(0,0,0,.15); }
  .hero-match-text { display: flex; flex-direction: column; }
  .hero-match-title { font-size: 13px; font-weight: 800; color: #0E0E0E; margin: 0; }
  .hero-match-sub { font-size: 11px; color: #6B6B6B; margin: 2px 0 0; }
  .hero-match-heart { margin-left: auto; color: var(--red); background: var(--red-soft); padding: 8px; border-radius: 50%; animation: rnetBeat 2s ease-in-out infinite; }

  /* Interactive Typing Bubble */
  .hero-typing {
    position: absolute; z-index: 7; top: 20%; left: -8%;
    padding: 12px 18px; border-radius: 20px 20px 20px 4px; background: #fff;
    box-shadow: 0 16px 32px -10px rgba(0,0,0,.15); border: 1px solid #EAE6E1;
    transform: translateZ(100px) rotate(-4deg); animation: heroFloat 5.5s ease-in-out infinite; animation-delay: -1s;
    display: flex; align-items: center; gap: 6px;
  }
  .hero-typing-dot { width: 6px; height: 6px; background: #D1D1D1; border-radius: 50%; animation: typingBounce 1.4s infinite ease-in-out both; }
  .hero-typing-dot:nth-child(1) { animation-delay: -0.32s; }
  .hero-typing-dot:nth-child(2) { animation-delay: -0.16s; }
  @keyframes typingBounce { 0%, 80%, 100% { transform: scale(0); } 40% { transform: scale(1); } }

  /* Live online badge */
  .hero-online-badge {
    position: absolute; z-index: 9; top: 6%; right: -2%;
    display: flex; align-items: center; gap: 8px;
    padding: 8px 14px; border-radius: 999px;
    background: rgba(255,255,255,.9); backdrop-filter: blur(14px);
    border: 1px solid rgba(255,255,255,.95);
    box-shadow: 0 12px 24px -10px rgba(0,0,0,.2), 0 1px 0 #fff inset;
    font-size: 11.5px; font-weight: 700; color: #0E0E0E;
    transform: translateZ(130px) rotate(2deg);
    animation: heroFloat 7s ease-in-out infinite; animation-delay: -3s;
  }
  .hero-online-dot {
    width: 8px; height: 8px; border-radius: 50%; background: #22C55E;
    box-shadow: 0 0 0 3px rgba(34,197,94,.2);
    animation: onlinePulse 1.8s ease-in-out infinite;
  }
  @keyframes onlinePulse { 0%, 100% { box-shadow: 0 0 0 3px rgba(34,197,94,.2); } 50% { box-shadow: 0 0 0 6px rgba(34,197,94,.1); } }

  /* Live love counter */
  .hero-love-counter {
    position: absolute; z-index: 8; bottom: 40%; left: -10%;
    padding: 12px 16px; border-radius: 16px;
    background: linear-gradient(135deg, #fff 0%, #FDF1F2 100%);
    border: 1px solid #F3D3D6;
    box-shadow: 0 16px 32px -12px rgba(209,31,46,.25);
    transform: translateZ(110px) rotate(-3deg);
    animation: heroFloat 6.5s ease-in-out infinite; animation-delay: -2s;
  }
  .hero-love-label { display: flex; align-items: center; gap: 6px; font-size: 10px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: #A8121F; margin: 0 0 3px; }
  .hero-love-number { font-family: 'Playfair Display', Georgia, serif; font-size: 22px; font-weight: 600; color: #0E0E0E; margin: 0; line-height: 1; }
  .hero-love-sub { font-size: 10px; color: #6B6B6B; margin: 3px 0 0; }

  /* Testimonial bubble */
  .hero-testimonial {
    position: absolute; z-index: 8; top: 48%; right: -6%;
    width: 200px; padding: 14px 16px; border-radius: 18px 18px 18px 4px;
    background: #fff; border: 1px solid #EAE6E1;
    box-shadow: 0 16px 32px -12px rgba(0,0,0,.18);
    transform: translateZ(105px) rotate(2deg);
    animation: heroFloat 7.5s ease-in-out infinite; animation-delay: -4s;
    transition: opacity .4s ease;
  }
  .hero-testimonial-quote { font-size: 12px; line-height: 1.5; color: #2A2A2A; margin: 0 0 6px; font-style: italic; }
  .hero-testimonial-name { display: flex; align-items: center; gap: 5px; font-size: 10.5px; font-weight: 700; color: #A8121F; margin: 0; }
  .hero-testimonial-stars { display: flex; gap: 1px; margin-bottom: 6px; color: #F59E0B; }

  /* Voice note bubble */
  .hero-voice {
    position: absolute; z-index: 7; bottom: 12%; left: -4%;
    display: flex; align-items: center; gap: 10px;
    padding: 10px 14px; border-radius: 999px;
    background: #fff; border: 1px solid #EAE6E1;
    box-shadow: 0 14px 28px -10px rgba(0,0,0,.15);
    transform: translateZ(95px) rotate(-2deg);
    animation: heroFloat 5s ease-in-out infinite; animation-delay: -1.5s;
  }
  .hero-voice-icon { width: 28px; height: 28px; border-radius: 50%; background: var(--red); color: #fff; display: inline-flex; align-items: center; justify-content: center; flex: none; animation: rnetBeat 1.6s ease-in-out infinite; }
  .hero-voice-wave { display: flex; align-items: center; gap: 2px; height: 20px; }
  .hero-voice-wave span { width: 2.5px; border-radius: 99px; background: #D11F2E; opacity: .7; animation: voiceWave 1.2s ease-in-out infinite; }
  .hero-voice-wave span:nth-child(1) { height: 40%; animation-delay: 0s; }
  .hero-voice-wave span:nth-child(2) { height: 80%; animation-delay: .1s; }
  .hero-voice-wave span:nth-child(3) { height: 55%; animation-delay: .2s; }
  .hero-voice-wave span:nth-child(4) { height: 90%; animation-delay: .3s; }
  .hero-voice-wave span:nth-child(5) { height: 45%; animation-delay: .4s; }
  .hero-voice-wave span:nth-child(6) { height: 70%; animation-delay: .5s; }
  @keyframes voiceWave { 0%, 100% { transform: scaleY(.5); } 50% { transform: scaleY(1); } }
  .hero-voice-time { font-size: 10.5px; font-weight: 700; color: #6B6B6B; }

  /* Emoji reactions row */
  .hero-emoji-row {
    position: absolute; z-index: 9; bottom: -2%; left: 50%;
    display: flex; gap: 6px; padding: 8px 12px;
    transform: translate(-50%, 0) translateZ(140px);
    background: rgba(255,255,255,.9); backdrop-filter: blur(14px);
    border: 1px solid rgba(255,255,255,.95);
    border-radius: 999px;
    box-shadow: 0 16px 32px -12px rgba(0,0,0,.2), 0 1px 0 #fff inset;
    animation: heroFloat 8s ease-in-out infinite; animation-delay: -2.5s;
  }
  .hero-emoji-btn {
    width: 32px; height: 32px; border: 0; padding: 0; border-radius: 50%;
    background: transparent; cursor: pointer; font-size: 18px; line-height: 1;
    display: inline-flex; align-items: center; justify-content: center;
    transition: transform .2s ease, background .2s ease;
    position: relative;
  }
  .hero-emoji-btn:hover { transform: scale(1.25) translateY(-2px); background: rgba(209,31,46,.08); }
  .hero-emoji-btn:active { transform: scale(1.1); }
  .hero-emoji-btn.is-reacted { background: rgba(209,31,46,.12); }
  .hero-emoji-count {
    position: absolute; top: -4px; right: -4px; font-size: 8px; font-weight: 800;
    color: #fff; background: #D11F2E; border-radius: 99px; padding: 1px 4px;
    opacity: 0; transform: scale(0); transition: opacity .2s, transform .2s;
  }
  .hero-emoji-btn.is-reacted .hero-emoji-count { opacity: 1; transform: scale(1); }
  .hero-emoji-pop {
    position: absolute; top: 0; left: 50%; font-size: 20px; pointer-events: none;
    animation: emojiPop 1s ease-out forwards;
  }
  @keyframes emojiPop { 0% { opacity: 1; transform: translate(-50%, 0) scale(1); } 100% { opacity: 0; transform: translate(-50%, -60px) scale(1.6); } }

  /* Interactive quiz chips */
  .hero-quiz {
    position: absolute; z-index: 8; top: 4%; left: 40%;
    display: flex; flex-direction: column; gap: 6px;
    padding: 10px 12px;
    background: rgba(255,255,255,.85); backdrop-filter: blur(14px);
    border: 1px solid rgba(255,255,255,.95);
    border-radius: 14px;
    box-shadow: 0 16px 32px -12px rgba(0,0,0,.2);
    transform: translateZ(115px) rotate(2deg);
    animation: heroFloat 7s ease-in-out infinite; animation-delay: -5s;
  }
  .hero-quiz-label { font-size: 10px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; color: #A8121F; margin: 0 0 2px; }
  .hero-quiz-option {
    padding: 5px 10px; border-radius: 999px; border: 1px solid #EAE6E1;
    background: #fff; font-size: 11px; font-weight: 600; color: #0E0E0E;
    cursor: pointer; transition: all .2s ease;
    text-align: left; white-space: nowrap;
  }
  .hero-quiz-option:hover { border-color: #D11F2E; color: #A8121F; background: #FDF1F2; }
  .hero-quiz-option.is-picked { background: #D11F2E; color: #fff; border-color: #D11F2E; }

  .hero-caption-wrap { position: absolute; z-index: 5; right: 10%; bottom: 18%; transform: rotate(-6deg) translateZ(100px); text-align: right; animation: heroCaptionIn 1s var(--ease) .6s both; }
  @keyframes heroCaptionIn { from { opacity: 0; transform: rotate(-6deg) translateY(10px) scale(.96) translateZ(100px); } to { opacity: 1; transform: rotate(-6deg) translateY(0) scale(1) translateZ(100px); } }
  .hero-caption { margin: 0; font-family: 'Playfair Display', Georgia, serif; font-style: italic; font-weight: 500; font-size: clamp(28px, 3vw, 44px); line-height: 1.1; color: var(--ink); max-width: 7.5em; text-shadow: 0 0 14px rgba(255,255,255,.95), 0 0 4px rgba(255,255,255,.9); }
  .hero-swoosh { display: block; width: clamp(110px, 12vw, 190px); margin: 4px 0 0 auto; }
  .hero-swoosh path { fill: none; stroke: var(--red); stroke-width: 2; stroke-linecap: round; stroke-dasharray: 1; stroke-dashoffset: 1; animation: heroLineDraw 1.4s var(--ease) 1s forwards; }

  @keyframes heroFloat { 0%, 100% { translate: 0 0; rotate: -6deg; scale: 1; } 35% { translate: 5px -10px; rotate: 4deg; scale: 1.07; } 70% { translate: -4px -16px; rotate: -3deg; scale: .97; } }
  @keyframes heroGlow { 0%, 100% { opacity: .35; scale: .8; } 50% { opacity: 1; scale: 1.5; } }
  @keyframes rnetBeat { 0%, 100% { transform: scale(1); } 20% { transform: scale(1.15); } 40% { transform: scale(1); } 60% { transform: scale(1.1); } }

  /* ---- controls ---- */
  .hero-controls { display: flex; align-items: center; gap: 8px; margin-top: 18px; opacity: 0; animation: heroStaggerIn .8s var(--ease) .9s forwards; }
  .hero-ctrl { display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 50%; border: 1px solid #DAD5CC; background: rgba(255,255,255,.7); color: var(--ink); cursor: pointer; box-shadow: 0 4px 10px rgba(0,0,0,.05); backdrop-filter: blur(4px); transition: transform .2s ease, background .2s ease, border-color .2s ease, box-shadow .2s ease; }
  .hero-ctrl:hover { background: var(--red-soft); border-color: var(--red); transform: translateY(-2px); box-shadow: 0 10px 20px rgba(0,0,0,.1); }
  .hero-ctrl:active { transform: scale(.94); }
  .hero-dots { display: flex; gap: 4px; margin-left: 6px; }
  .hero-dot { width: 24px; height: 24px; background: none; border: 0; padding: 0; cursor: pointer; position: relative; }
  .hero-dot::after { content: ''; position: absolute; left: 50%; top: 50%; height: 8px; width: 8px; transform: translate(-50%, -50%); border-radius: 999px; background: #D5D0C7; transition: width .35s var(--ease), background .3s ease; }
  .hero-dot[data-active='true']::after { width: 22px; background: var(--red); }
  .hero-scroll-cue { position: absolute; left: 50%; bottom: 6px; translate: -50% 0; width: 36px; height: 36px; border-radius: 50%; border: 1px solid #DAD5CC; background: rgba(255,255,255,.7); color: var(--ink); cursor: pointer; display: inline-flex; align-items: center; justify-content: center; animation: heroBob 2.2s ease-in-out infinite; box-shadow: 0 6px 16px -4px rgba(0,0,0,.2); backdrop-filter: blur(4px); }
  @keyframes heroBob { 50% { transform: translateY(5px); } }

  /* NEW: Sparkle field overlay (added on top, zero height cost) */
  .hero-sparkles { position: absolute; inset: 0; z-index: 1; pointer-events: none; overflow: hidden; }
  .hero-sparkle {
    position: absolute; width: 6px; height: 6px; border-radius: 50%;
    background: radial-gradient(circle, rgba(209,31,46,.8), transparent 70%);
    animation: sparkleFloat 6s ease-in-out infinite;
  }
  @keyframes sparkleFloat {
    0%, 100% { opacity: 0; transform: translate(0,0) scale(.5); }
    30% { opacity: 1; transform: translate(6px,-30px) scale(1.1); }
    60% { opacity: .7; transform: translate(-4px,-70px) scale(.9); }
    100% { opacity: 0; transform: translate(2px,-110px) scale(.4); }
  }

  /* NEW: Avatar stack next to trust row */
  .hero-avatar-stack {
    display: inline-flex; align-items: center; gap: 6px; margin-left: 14px;
    padding-left: 14px; border-left: 1px solid #E4E0DA;
  }
  .hero-avatar-stack-imgs { display: inline-flex; }
  .hero-avatar-stack-imgs img {
    width: 24px; height: 24px; border-radius: 50%; object-fit: cover;
    border: 2px solid #fff; margin-left: -8px;
    box-shadow: 0 2px 6px rgba(0,0,0,.12);
    animation: stackIn .5s var(--ease) both;
  }
  .hero-avatar-stack-imgs img:first-child { margin-left: 0; }
  .hero-avatar-stack-imgs img:nth-child(1) { animation-delay: .1s; }
  .hero-avatar-stack-imgs img:nth-child(2) { animation-delay: .18s; }
  .hero-avatar-stack-imgs img:nth-child(3) { animation-delay: .26s; }
  .hero-avatar-stack-imgs img:nth-child(4) { animation-delay: .34s; }
  @keyframes stackIn { from { opacity: 0; transform: translateY(8px) scale(.6); } to { opacity: 1; transform: translateY(0) scale(1); } }
  .hero-avatar-stack-label {
    font-size: 11px; font-weight: 700; color: #4A4A4A; white-space: nowrap;
  }

  @media (max-width: 1024px) {
    .hero-section { min-height: auto; padding: 30px 0 52px; }
    .hero-container { grid-template-columns: 1fr; text-align: center; padding-top: 4px; gap: 20px; }
    .hero-content { max-width: 650px; margin: 0 auto; min-height: auto; }
    .hero-eyebrow-wrap, .hero-actions, .hero-trust, .hero-controls { justify-content: center; }
    .hero-desc { margin-left: auto; margin-right: auto; }
    .hero-visual { max-width: 560px; margin: 0 auto; }
    .hero-caption-wrap { right: 15%; bottom: 5%; }
    .hero-match-card { right: 0; bottom: -5%; }
    .hero-typing { left: 0; top: 10%; }
    .hero-online-badge { right: 2%; top: 2%; }
    .hero-love-counter { left: -2%; bottom: 30%; }
    .hero-testimonial { right: 0; top: 55%; }
    .hero-voice { left: 0; bottom: 5%; }
    .hero-emoji-row { bottom: -6%; }
    .hero-quiz { left: 55%; top: 2%; }
    .hero-avatar-stack { display: none; }
  }
  @media (max-width: 600px) {
    .hero-section { padding: 24px 0 52px; }
    .hero-container { padding: 0 16px; gap: 18px; }
    .hero-heading { font-size: clamp(37px, 10vw, 49px); margin-bottom: 16px; }
    .hero-desc { font-size: 14px; line-height: 1.65; margin-bottom: 20px; }
    .hero-actions { width: 100%; gap: 9px; }
    .hero-btn-primary, .hero-btn-secondary { width: 100%; min-height: 47px; }
    .hero-trust { margin-top: 20px; }
    .hero-trust-item { padding: 6px 10px; font-size: 11px; }
    .hero-trust-item:first-child { padding-left: 10px; }
    .hero-trust-item + .hero-trust-item { border-left: 0; }
    .hero-caption-wrap { right: 7%; bottom: 4%; }
    .hero-caption { font-size: clamp(22px, 6vw, 30px); }
    .hero-float--one { left: 3%; }
    .hero-float--three { left: 6%; }
    .hero-chip { width: 32px; height: 32px; }
    .hero-chip svg { width: 15px; height: 15px; }
    .hero-content { transform: translate3d(0, calc(var(--scroll-progress) * -12px), 0); }
    .hero-visual { transform: translate3d(0, calc(var(--scroll-progress) * -18px), 0) scale(calc(1 + var(--scroll-progress) * 0.03)); }
    .hero-match-card { transform: scale(.8) translateZ(120px) rotate(3deg); right: -10%; bottom: -12%; }
    .hero-typing { transform: scale(.8) translateZ(100px) rotate(-4deg); left: -10%; top: 5%; }
    .hero-online-badge { transform: scale(.85) translateZ(130px) rotate(2deg); right: -4%; top: 0%; }
    .hero-love-counter { transform: scale(.85) translateZ(110px) rotate(-3deg); left: -8%; bottom: 25%; }
    .hero-testimonial { display: none; }
    .hero-voice { transform: scale(.85) translateZ(95px) rotate(-2deg); left: -6%; bottom: 2%; }
    .hero-emoji-row { transform: translate(-50%, 0) translateZ(140px) scale(.9); bottom: -8%; }
    .hero-quiz { display: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    .hero-section *, .hero-section *::before, .hero-section *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
    .hero-stage, .hero-float, .hero-particles span, .hero-scroll-cue, .hero-match-card, .hero-typing, .hero-match-heart, .hero-online-badge, .hero-love-counter, .hero-testimonial, .hero-voice, .hero-emoji-row, .hero-quiz, .hero-sparkles { animation: none !important; }
    .hero-bg::before, .hero-bg::after { animation: none !important; }
    .hero-lines path, .hero-underline path, .hero-swoosh path { stroke-dashoffset: 0 !important; }
    .slide-content > *, .hero-trust-item, .hero-controls { opacity: 1 !important; transform: none !important; }
    .hero-word-inner { transform: none !important; }
    .hero-content, .hero-visual { transform: none !important; opacity: 1 !important; }
    .hero-image--out { display: none; }
    .hero-btn-primary::after { display: none; }
    .hero-voice-wave span { animation: none !important; }
  }
`

const enhanceStyles = `
  .rnet-tilt { transform: perspective(1000px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)) translateZ(0); transition: transform .25s cubic-bezier(.2,.8,.2,1), box-shadow .4s ease; transform-style: preserve-3d; will-change: transform; }
  .rnet-trust-slot { perspective: 900px; }
  .rnet-float-item { position: relative; display: flex; flex-direction: column; align-items: center; text-align: center; text-decoration: none; color: inherit; padding: 10px 6px; transform-style: preserve-3d; }
  .rnet-icon-float { animation: rnetIconFloat 5s ease-in-out infinite; animation-delay: var(--float-delay, 0s); }
  @keyframes rnetIconFloat { 0%, 100% { translate: 0 0; } 50% { translate: 0 -6px; } }

  .rnet-3d-icon { width: 58px; height: 58px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: linear-gradient(145deg, #FFFFFF, #F1EEE9); color: #D11F2E; margin-bottom: 14px; box-shadow: 0 10px 22px -10px rgba(0,0,0,.25), 0 1px 0 #fff inset, 0 0 0 1px rgba(14,14,14,.05); transform: translateZ(30px); transition: transform .4s ease, box-shadow .4s ease, background .4s ease, color .4s ease; }
  .rnet-float-item:hover .rnet-3d-icon { transform: translateZ(50px) scale(1.08) rotate(-5deg); background: #D11F2E; color: #fff; box-shadow: 0 16px 28px -10px rgba(209,31,46,.45); }
  .rnet-3d-title { font-size: 16px; font-weight: 800; color: #0E0E0E; margin: 0 0 6px; transform: translateZ(15px); }
  .rnet-3d-desc { font-size: 14px; line-height: 1.6; color: #5F5F5F; margin: 0; transform: translateZ(5px); }

  .rnet-line-divider { display: flex; align-items: center; justify-content: center; gap: 14px; padding: 12px 0; }
  .rnet-line-divider::before, .rnet-line-divider::after { content: ''; height: 1px; width: 70px; background: linear-gradient(90deg, transparent, #E8C9CC); }
  .rnet-line-divider::after { background: linear-gradient(270deg, transparent, #E8C9CC); }
  .rnet-line-divider svg { color: #D11F2E; animation: rnetBeat 2.8s ease-in-out infinite; }
  @keyframes rnetBeat { 0%, 100% { transform: scale(1); } 20% { transform: scale(1.18); } 40% { transform: scale(1); } 60% { transform: scale(1.1); } }

  @media (prefers-reduced-motion: reduce) {
    .rnet-tilt { transition: none !important; transform: none !important; }
    .rnet-icon-float, .rnet-line-divider svg { animation: none !important; }
    .rnet-3d-icon, .rnet-3d-title, .rnet-3d-desc { transform: none !important; }
  }
`

/* ===== NEW: 3D EXPERIENCE CARDS STYLES (Matches Screenshot) ===== */
const experienceStyles = `
  .rnet-exp-scene { 
    position: relative; 
    perspective: 1200px; 
    width: 100%;
    height: 100%;
  }

  /* The main 3D Card */
  .rnet-exp-card {
    position: relative; 
    width: 100%; 
    height: 100%;
    border-radius: 20px; 
    background: #fff; 
    display: flex; 
    flex-direction: column; 
    isolation: isolate;
    box-shadow: 0 10px 30px -10px rgba(0,0,0,.08), 0 4px 10px -6px rgba(0,0,0,.04);
    transform-style: preserve-3d; 
    will-change: transform;
    transition: transform .5s cubic-bezier(.2,.8,.2,1), box-shadow .5s cubic-bezier(.2,.8,.2,1);
  }
  
  /* Hover state for the card - deeper shadow, stronger lift */
  .rnet-exp-card:hover {
    box-shadow: 0 30px 60px -15px rgba(0,0,0,.15), 0 10px 25px -10px rgba(209,31,46,.1);
  }

  /* Image Container */
  .rnet-exp-media {
    position: relative; 
    height: 220px; 
    border-radius: 20px 20px 0 0; 
    overflow: hidden;
    transform-style: preserve-3d;
  }
  
  .rnet-exp-media img {
    width: 100%; 
    height: 100%; 
    object-fit: cover; 
    display: block;
    scale: 1.15; 
    transform: translateZ(0);
    transition: scale 1.2s cubic-bezier(.2,.8,.2,1), filter .8s ease;
    filter: brightness(.95);
    will-change: transform, scale;
  }
  
  .rnet-exp-card:hover .rnet-exp-media img {
    scale: 1.02; 
    filter: brightness(1.05);
  }

  /* Floating Tag (First dates, etc) */
  .rnet-exp-tag {
    position: absolute; 
    top: 16px; 
    left: 16px; 
    z-index: 2;
    display: inline-flex; 
    align-items: center; 
    gap: 6px;
    padding: 6px 14px; 
    border-radius: 999px;
    background: rgba(255,255,255,.95); 
    backdrop-filter: blur(8px);
    font-size: 12px; 
    font-weight: 600; 
    color: #0E0E0E;
    box-shadow: 0 4px 12px rgba(0,0,0,.1);
    transform: translateZ(30px);
    transition: transform .4s ease;
  }
  
  .rnet-exp-card:hover .rnet-exp-tag {
    transform: translateZ(50px) translateY(-2px);
  }
  .rnet-exp-tag svg { color: #D11F2E; flex: none; }

  /* Content Body */
  .rnet-exp-body {
    padding: 20px 24px 24px; 
    display: flex; 
    flex-direction: column; 
    gap: 10px;
    background: #fff; 
    flex: 1; 
    border-radius: 0 0 20px 20px;
    transform: translateZ(15px);
  }
  
  .rnet-exp-title {
    font-family: 'Playfair Display', Georgia, serif;
    font-size: 20px; 
    font-weight: 500; 
    line-height: 1.3; 
    color: #0E0E0E; 
    margin: 0;
    transition: color .3s ease;
  }
  
  .rnet-exp-card:hover .rnet-exp-title { 
    color: #A8121F; 
  }
  
  .rnet-exp-desc { 
    font-size: 14px; 
    line-height: 1.6; 
    color: #666; 
    margin: 0; 
    flex: 1;
  }

  /* Animated Link / Button */
  .rnet-exp-link {
    margin-top: 6px; 
    display: inline-flex; 
    align-items: center; 
    gap: 8px;
    font-size: 13px; 
    font-weight: 700; 
    color: #0E0E0E; 
    text-decoration: none;
    position: relative; 
    width: fit-content;
    transition: gap .3s ease, color .3s ease;
  }
  
  .rnet-exp-link::after {
    content: ''; 
    position: absolute; 
    left: 0; 
    right: 100%; 
    bottom: -2px; 
    height: 2px;
    background: #D11F2E;
    transition: right .3s ease;
  }
  
  .rnet-exp-link:hover { 
    color: #A8121F; 
    gap: 12px; 
  }
  
  .rnet-exp-link:hover::after { 
    right: 0; 
  }
  
  .rnet-exp-link svg { 
    transition: transform .3s ease; 
  }
  
  .rnet-exp-link:hover svg { 
    transform: translateX(3px); 
  }

  /* Responsive adjustments */
  @media (max-width: 720px) {
    .rnet-exp-media { height: 200px; }
    .rnet-exp-body { padding: 18px 20px 20px; }
    .rnet-exp-title { font-size: 18px; }
  }

  @media (prefers-reduced-motion: reduce) {
    .rnet-exp-card, .rnet-exp-media img, .rnet-exp-tag, .rnet-exp-link, .rnet-exp-title {
      animation: none !important; 
      transition: none !important;
      scale: 1 !important;
      transform: none !important;
    }
  }
`

const premiumStyles = `
  .rnet-premium-section { position: relative; width: 100%; padding: clamp(52px, 7vw, 100px) 0; isolation: isolate; background: #fff; }
  .rnet-premium-container { width: 100%; max-width: 1280px; margin: 0 auto; padding: 0 clamp(16px, 4vw, 48px); }
  .rnet-premium-eyebrow { display: inline-flex; align-items: center; gap: 10px; font-size: 11px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: #A8121F; margin-bottom: 16px; }
  .rnet-premium-eyebrow::before { content: ''; width: 28px; height: 1.5px; background: #D11F2E; border-radius: 999px; }
  .rnet-premium-heading { font-family: 'Playfair Display', Georgia, serif; font-weight: 500; font-size: clamp(30px, 4.2vw, 52px); line-height: 1.08; letter-spacing: -.02em; color: #0E0E0E; margin: 0; }
  .rnet-premium-heading em { font-style: italic; color: #A8121F; }
  .rnet-premium-sub { margin-top: 18px; max-width: 540px; font-size: clamp(14px, 1.5vw, 16px); line-height: 1.7; color: #5A5A5A; }

  /* ============ COMMUNITY ============ */
  .rnet-community-section { background: radial-gradient(circle at 88% 12%, #FDF1F2 0%, transparent 42%), #fff; overflow: hidden; }
  .rnet-community-grid { display: grid; grid-template-columns: 1fr; gap: clamp(32px, 5vw, 64px); align-items: center; }
  @media (min-width: 960px) { .rnet-community-grid { grid-template-columns: 1.02fr 1fr; } }
  .rnet-community-visual { position: relative; min-height: 420px; perspective: 1400px; }
  .rnet-community-card { position: absolute; margin: 0; border-radius: 22px; overflow: hidden; background: #fff; border: 5px solid #fff; box-shadow: 0 34px 60px -30px rgba(0,0,0,.28), 0 12px 24px -12px rgba(0,0,0,.14); transform-style: preserve-3d; transition: transform .6s var(--ease, cubic-bezier(.2,.8,.2,1)), box-shadow .6s ease; will-change: transform; }
  .rnet-community-card img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform .8s cubic-bezier(.2,.8,.2,1); }
  .rnet-community-card:hover img { transform: scale(1.06); }
  .rnet-community-card--a { width: 58%; height: 62%; top: 0; left: 0; z-index: 3; transform: rotate(-2.5deg) translateZ(30px); translate: calc(var(--px, 0) * -10px) calc(var(--py, 0) * -10px); }
  .rnet-community-card--b { width: 52%; height: 56%; bottom: 0; right: 0; z-index: 2; transform: rotate(3deg) translateZ(10px); translate: calc(var(--px, 0) * 8px) calc(var(--py, 0) * 8px); }
  .rnet-community-card--c { width: 40%; height: 34%; bottom: 8%; left: 6%; z-index: 4; transform: rotate(-1.5deg) translateZ(50px); translate: calc(var(--px, 0) * -16px) calc(var(--py, 0) * 12px); }
  .rnet-community-card--a:hover { transform: rotate(-2.5deg) translateZ(60px) scale(1.02); }
  .rnet-community-card--b:hover { transform: rotate(3deg) translateZ(30px) scale(1.02); }
  .rnet-community-card--c:hover { transform: rotate(-1.5deg) translateZ(80px) scale(1.03); }
  .rnet-community-card-label { position: absolute; left: 14px; bottom: 14px; z-index: 2; display: inline-flex; align-items: center; gap: 7px; padding: 7px 13px; border-radius: 999px; background: rgba(255,255,255,.82); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); font-size: 11px; font-weight: 700; color: #0E0E0E; border: 1px solid rgba(255,255,255,.7); box-shadow: 0 6px 16px -6px rgba(0,0,0,.2); }
  .rnet-community-card-label svg { color: #D11F2E; flex: none; }
  .rnet-community-glass { position: absolute; top: 46%; right: -6%; z-index: 6; width: min(240px, 62%); padding: 16px 18px; border-radius: 18px; background: rgba(255,255,255,.72); backdrop-filter: blur(18px) saturate(140%); -webkit-backdrop-filter: blur(18px) saturate(140%); border: 1px solid rgba(255,255,255,.85); box-shadow: 0 20px 40px -18px rgba(0,0,0,.3), 0 1px 0 rgba(255,255,255,.9) inset; transform: rotate(-3deg) translateZ(90px) translate3d(calc(var(--px, 0) * 18px), calc(var(--py, 0) * 14px), 0); animation: rnetFloatSoft 6s ease-in-out infinite; }
  .rnet-community-glass-icon { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 50%; background: linear-gradient(145deg, #FDF1F2, #F6E1E3); color: #A8121F; margin-bottom: 8px; box-shadow: 0 4px 10px rgba(0,0,0,.08); }
  .rnet-community-glass-title { font-size: 13.5px; font-weight: 800; color: #0E0E0E; margin: 0 0 3px; line-height: 1.3; }
  .rnet-community-glass-text { font-size: 12px; line-height: 1.5; color: #666; margin: 0; }
  @keyframes rnetFloatSoft { 0%, 100% { translate: 0 0; } 50% { translate: 0 -9px; } }

  .rnet-community-chips { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 28px; }
  .rnet-community-chip { display: inline-flex; align-items: center; gap: 8px; padding: 9px 15px; border-radius: 999px; background: #fff; border: 1px solid #EAE6E1; font-size: 12.5px; font-weight: 650; color: #0E0E0E; box-shadow: 0 4px 12px -6px rgba(0,0,0,.14); transition: transform .3s ease, box-shadow .3s ease, border-color .3s ease; }
  .rnet-community-chip svg { color: #D11F2E; flex: none; }
  .rnet-community-chip:hover { transform: translateY(-3px); border-color: #D11F2E; box-shadow: 0 12px 24px -10px rgba(0,0,0,.25); }

  /* ============ BUTTONS ============ */
  .rnet-btn-dark, .rnet-btn-light { position: relative; overflow: hidden; isolation: isolate; display: inline-flex; align-items: center; gap: 10px; padding: 14px 28px; border-radius: 999px; font-size: 14px; font-weight: 700; text-decoration: none; transition: transform .3s ease, box-shadow .3s ease, background .3s ease, border-color .3s ease, color .3s ease; }
  .rnet-btn-dark, .rnet-btn-light { background: #fff; color: #0E0E0E; border: 1.5px solid #EAE6E1; box-shadow: 0 10px 24px -14px rgba(0,0,0,.15); }
  .rnet-btn-dark:hover, .rnet-btn-light:hover { transform: translateY(-3px); border-color: #D11F2E; color: #A8121F; box-shadow: 0 16px 32px -12px rgba(209,31,46,.25); }
  .rnet-btn-dark::before, .rnet-btn-light::before { content: ''; position: absolute; inset: 0; z-index: -1; background: linear-gradient(110deg, transparent 30%, rgba(209,31,46,.08) 50%, transparent 70%); transform: translateX(-130%); transition: transform .9s ease; }
  .rnet-btn-dark:hover::before, .rnet-btn-light:hover::before { transform: translateX(130%); }
  .rnet-btn-dark svg, .rnet-btn-light svg { transition: transform .3s ease; }
  .rnet-btn-dark:hover svg, .rnet-btn-light:hover svg { transform: translateX(4px); }
  .rnet-community-cta { margin-top: 32px; }

  @media (max-width: 960px) {
    .rnet-community-visual { min-height: 360px; margin-bottom: 8px; }
    .rnet-community-glass { right: 2%; width: 210px; }
  }
  @media (max-width: 600px) {
    .rnet-community-visual { min-height: 300px; }
    .rnet-community-card--a { width: 64%; height: 58%; }
    .rnet-community-card--b { width: 56%; height: 50%; }
    .rnet-community-card--c { width: 44%; height: 32%; left: 2%; bottom: 4%; }
    .rnet-community-glass { position: relative; right: auto; top: auto; width: 100%; margin-top: 16px; transform: none; animation: none; }
  }

  /* ============ EXPERIENCES ============ */
  .rnet-experiences-section { background: radial-gradient(circle at 10% 20%, #F5F4F2 0%, transparent 40%), #fff; overflow: hidden; }
  .rnet-experiences-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 20px; margin-bottom: clamp(32px, 4vw, 48px); }
  .rnet-experiences-track { display: grid; grid-template-columns: 1fr; gap: 24px; }
  @media (min-width: 720px) { .rnet-experiences-track { grid-template-columns: repeat(3, 1fr); } }
  .rnet-experience-slot { display: flex; }
  .rnet-experiences-foot { margin-top: clamp(28px, 4vw, 44px); display: flex; justify-content: center; }

  /* ============ SAFETY ============ */
  .rnet-safety-section { background: radial-gradient(circle at 82% 8%, #F5F4F2 0%, transparent 45%), radial-gradient(circle at 12% 96%, #FDF1F2 0%, transparent 40%), #fff; overflow: hidden; }
  .rnet-safety-layout { display: grid; grid-template-columns: 1fr; gap: clamp(40px, 5vw, 72px); align-items: center; }
  @media (min-width: 1024px) { .rnet-safety-layout { grid-template-columns: 1fr 1.05fr; } }

  .rnet-safety-visual { position: relative; width: 100%; max-width: 560px; margin: 0 auto; perspective: 1200px; }
  .rnet-scene { position: relative; width: 100%; aspect-ratio: 1 / 1.05; transform-style: preserve-3d; }
  .rnet-scene-glow { inset: 10% 10% 10% 10%; border-radius: 50%; z-index: 0; background: radial-gradient(ellipse at 50% 45%, rgba(209,31,46,.15) 0%, rgba(255,255,255,0) 68%); filter: blur(30px); transform: translateZ(-100px); animation: rnetBreathe 6s ease-in-out infinite; pointer-events: none; }
  @keyframes rnetBreathe { 0%, 100% { scale: 1; opacity: .8; } 50% { scale: 1.1; opacity: 1; } }

  .rnet-3d-card { position: absolute; border-radius: 24px; overflow: hidden; background: #fff; box-shadow: 0 20px 40px -10px rgba(0,0,0,.25), 0 0 0 1px rgba(14,14,14,.05); transform-style: preserve-3d; transition: transform .4s cubic-bezier(.2,.8,.2,1), box-shadow .4s ease; animation: rnetFloatSoft 6s ease-in-out infinite; }
  .rnet-3d-card img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .rnet-3d-card::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, transparent 50%, rgba(0,0,0,.4) 100%); pointer-events: none; }
  .rnet-3d-card--main { top: 10%; left: 15%; width: 60%; height: 70%; z-index: 3; transform: translate3d(calc(var(--px, 0) * 20px), calc(var(--py, 0) * 20px), 40px) rotateY(-4deg) rotateX(4deg); animation-delay: -1s; }
  .rnet-3d-card--sec1 { top: 0%; right: 5%; width: 45%; height: 50%; z-index: 2; transform: translate3d(calc(var(--px, 0) * -10px), calc(var(--py, 0) * -10px), -20px) rotateY(6deg) rotateX(-2deg); animation-delay: -3s; }
  .rnet-3d-card--sec2 { bottom: 5%; left: 0%; width: 40%; height: 45%; z-index: 4; transform: translate3d(calc(var(--px, 0) * 30px), calc(var(--py, 0) * 30px), 80px) rotateY(-6deg) rotateX(6deg); animation-delay: -5s; }

  .rnet-float-badge { position: absolute; z-index: 10; display: flex; align-items: center; gap: 8px; padding: 10px 16px; border-radius: 999px; background: rgba(255,255,255,.9); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); font-size: 12px; font-weight: 800; color: #0E0E0E; box-shadow: 0 10px 20px -8px rgba(0,0,0,.2), 0 0 0 1px rgba(255,255,255,.5) inset; transform-style: preserve-3d; animation: rnetFloatSoft 5s ease-in-out infinite; }
  .rnet-float-badge svg { color: #D11F2E; }
  .rnet-float-badge--1 { top: 15%; left: 5%; z-index: 5; transform: translate3d(calc(var(--px, 0) * 40px), calc(var(--py, 0) * 40px), 100px) rotate(-3deg); animation-delay: -2s; }
  .rnet-float-badge--2 { bottom: 20%; right: 0%; z-index: 5; transform: translate3d(calc(var(--px, 0) * 50px), calc(var(--py, 0) * 50px), 120px) rotate(4deg); animation-delay: -4s; }

  .rnet-float-glass { position: absolute; z-index: 6; padding: 14px; border-radius: 16px; background: rgba(255,255,255,.75); backdrop-filter: blur(16px); box-shadow: 0 20px 30px -10px rgba(0,0,0,.15), 0 0 0 1px rgba(255,255,255,.8) inset; transform-style: preserve-3d; animation: rnetFloatSoft 7s ease-in-out infinite; }
  .rnet-float-glass--priv { top: 35%; right: 2%; width: 180px; transform: translate3d(calc(var(--px, 0) * 35px), calc(var(--py, 0) * 35px), 90px) rotate(2deg); }
  .rnet-panel-row { display: flex; align-items: center; gap: 10px; }
  .rnet-panel-icon { flex: none; width: 32px; height: 32px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; background: #0E0E0E; color: #fff; }
  .rnet-panel-title { font-size: 12px; font-weight: 800; color: #0E0E0E; margin: 0; }
  .rnet-panel-sub { font-size: 10px; color: #6B6B6B; margin: 0; }
  .rnet-toggle { margin-left: auto; width: 30px; height: 18px; border-radius: 99px; background: #D11F2E; position: relative; flex: none; }
  .rnet-toggle::after { content: ''; position: absolute; top: 3px; right: 3px; width: 12px; height: 12px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.4); }

  .rnet-safety-pillars { display: flex; flex-direction: column; gap: 14px; margin-top: 28px; }
  .rnet-pillar-slot { perspective: 900px; }
  .rnet-pillar { position: relative; display: flex; align-items: flex-start; gap: 16px; padding: 20px 22px; border-radius: 18px; background: #fff; overflow: hidden; box-shadow: 0 12px 28px -18px rgba(0,0,0,.22), 0 0 0 1px #EEEBE6; transition: transform .25s cubic-bezier(.2,.8,.2,1), box-shadow .4s ease; }
  .rnet-pillar::before { content: ''; position: absolute; inset: 0; border-radius: inherit; padding: 1.5px; pointer-events: none; background: linear-gradient(120deg, transparent 20%, #D11F2E 45%, #0E0E0E 55%, transparent 80%) 200% 0 / 250% 100%; -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); mask-composite: exclude; opacity: 0; transition: opacity .3s ease, background-position 1.1s ease; }
  .rnet-pillar::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(115deg, transparent 35%, rgba(209,31,46,.12) 50%, transparent 65%); transform: translateX(-120%); transition: transform 1s ease; }
  .rnet-pillar:hover { box-shadow: 0 26px 44px -22px rgba(0,0,0,.3), 0 0 0 1px transparent; }
  .rnet-pillar:hover::before { opacity: 1; background-position: -60% 0; }
  .rnet-pillar:hover::after { transform: translateX(120%); }
  .rnet-pillar-icon { flex: none; width: 46px; height: 46px; border-radius: 14px; display: inline-flex; align-items: center; justify-content: center; background: linear-gradient(145deg, #FFFFFF, #EFECE7); color: #0E0E0E; transform: translateZ(24px); box-shadow: 0 8px 16px -8px rgba(0,0,0,.28), 0 1px 0 #fff inset, 0 0 0 1px rgba(14,14,14,.05); transition: transform .4s ease, background .4s ease, color .4s ease; scale: 0; rotate: -20deg; }
  .rnet-safety-pillars.is-inview .rnet-pillar-icon { animation: rnetPop .8s cubic-bezier(.2,1.3,.3,1) calc(.25s + var(--i) * .13s) forwards; }
  @keyframes rnetPop { to { scale: 1; rotate: 0deg; } }
  .rnet-pillar:hover .rnet-pillar-icon { transform: translateZ(40px) scale(1.08); background: #D11F2E; color: #fff; }
  .rnet-pillar-body { flex: 1; min-width: 0; transform: translateZ(10px); }
  .rnet-pillar-title { font-size: 15px; font-weight: 800; color: #0E0E0E; margin: 0 0 4px; letter-spacing: -.01em; }
  .rnet-pillar-desc { font-size: 13px; line-height: 1.6; color: #666; margin: 0; }
  .rnet-pillar-accent { position: absolute; top: 14px; right: 16px; font-family: 'Playfair Display', Georgia, serif; font-size: 15px; font-style: italic; color: #D9D4CC; transition: color .3s ease; }
  .rnet-pillar:hover .rnet-pillar-accent { color: #D11F2E; }

  .rnet-safety-cta-row { margin-top: 28px; display: flex; flex-wrap: wrap; align-items: center; gap: 16px; }
  .rnet-safety-note { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; color: #7A7A7A; }
  .rnet-safety-note svg { color: #D11F2E; }

  @media (max-width: 600px) {
    .rnet-scene { aspect-ratio: 1 / 1.1; }
    .rnet-3d-card--main { width: 75%; left: 10%; height: 60%; }
    .rnet-3d-card--sec1 { width: 50%; top: -5%; }
    .rnet-3d-card--sec2 { width: 45%; bottom: -5%; left: -5%; }
    .rnet-float-glass--priv { display: none; }
    .rnet-float-badge--1 { top: 5%; }
    .rnet-float-badge--2 { bottom: 5%; }
    .rnet-pillar { padding: 16px; gap: 13px; }
    .rnet-pillar-icon { width: 40px; height: 40px; border-radius: 12px; }
    .rnet-pillar-accent { display: none; }
  }

  /* ============ CTA ============ */
  .rnet-cta-card { width: 100%; border-radius: 1.75rem; background: #FDF1F2; border: 1px solid #F3D3D6; box-shadow: 0 8px 30px rgba(209,31,46,.06); padding: 1.75rem 2rem; display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: 1.5rem; transition: box-shadow .3s ease; }
  .rnet-cta-card:hover { box-shadow: 0 18px 44px rgba(209,31,46,.12); }
  @media (min-width: 640px) { .rnet-cta-card { flex-direction: row; } }
  .rnet-cta-lines path { fill: none; stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset 2.2s cubic-bezier(.2,.8,.2,1) .3s; }
  .rnet-cta-card.is-inview .rnet-cta-lines path { stroke-dashoffset: 0; animation: rnetHeartbeat 2s ease-in-out 2s infinite; }
  @keyframes rnetHeartbeat { 0%, 100% { transform: scale(1); } 15% { transform: scale(1.1); } 30% { transform: scale(1); } 45% { transform: scale(1.05); } }

  @media (prefers-reduced-motion: reduce) {
    .rnet-community-card, .rnet-community-card img, .rnet-community-chip,
    .rnet-experience-card, .rnet-experience-media img, .rnet-btn-dark, .rnet-btn-light,
    .rnet-pillar, .rnet-pillar-icon, .rnet-experience-tag { transition: none !important; animation: none !important; }
    .rnet-community-glass, .rnet-scene-glow, .rnet-glass::after, .rnet-layer { animation: none !important; }
    .rnet-layer { opacity: 1 !important; }
    .rnet-experience-media img, .rnet-scene-portrait img { scale: 1 !important; }
    .rnet-pillar-icon { scale: 1 !important; rotate: 0deg !important; animation: none !important; }
    .rnet-shield-check, .rnet-cta-lines path { stroke-dashoffset: 0 !important; animation: none !important; }
    .rnet-panel-bars span { scale: 1 1 !important; transition: none !important; }
  }
`

const revealStyles = `
  [data-animate], [data-animate-stagger] > * { opacity: 0; transform: translate3d(0, 26px, 0); transition: opacity .95s cubic-bezier(.2,.8,.2,1), transform .95s cubic-bezier(.2,.8,.2,1), filter .95s cubic-bezier(.2,.8,.2,1); will-change: opacity, transform, filter; }
  [data-animate].is-inview, [data-animate-stagger].is-inview > * { opacity: 1; transform: translate3d(0, 0, 0); filter: blur(0); }
  [data-animate="fade-up"] { transform: translate3d(0, 30px, 0); }
  [data-animate="fade-right"] { transform: translate3d(-40px, 0, 0); }
  [data-animate="fade-left"] { transform: translate3d(40px, 0, 0); }
  [data-animate="zoom-in"] { transform: scale(.94) translate3d(0, 16px, 0); }
  [data-animate="blur-in"] { transform: translate3d(0, 12px, 0); filter: blur(8px); }
  [data-animate="fade-up"].is-inview, [data-animate="fade-right"].is-inview, [data-animate="fade-left"].is-inview, [data-animate="zoom-in"].is-inview { transform: translate3d(0, 0, 0) scale(1); }
  [data-animate="blur-in"].is-inview { transform: translate3d(0, 0, 0); filter: blur(0); }
  [data-animate-stagger] > * { transition-delay: calc(var(--stagger-index, 0) * var(--stagger-step, 90ms)); transform: translate3d(0, 24px, 0); }
  [data-animate-stagger].is-inview > * { transform: translate3d(0, 0, 0); }
  @media (prefers-reduced-motion: reduce) { [data-animate], [data-animate-stagger] > * { opacity: 1 !important; transform: none !important; filter: none !important; transition: none !important; } }
`

/* ======================= HOOKS ======================= */

function useTilt({ max = 6 } = {}) {
  const ref = useRef(null)
  const frame = useRef(0)
  const reset = useCallback(() => { cancelAnimationFrame(frame.current); const el = ref.current; if (!el) return; el.style.setProperty('--tilt-x', '0deg'); el.style.setProperty('--tilt-y', '0deg'); el.style.setProperty('--px', '0'); el.style.setProperty('--py', '0'); }, [])
  const onPointerMove = useCallback((event) => {
    const el = ref.current
    if (!el || event.pointerType !== 'mouse' || prefersReducedMotion()) return
    const rect = el.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width - 0.5
    const py = (event.clientY - rect.top) / rect.height - 0.5
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty('--tilt-x', `${(-py * max).toFixed(2)}deg`)
      el.style.setProperty('--tilt-y', `${(px * max).toFixed(2)}deg`)
      el.style.setProperty('--px', px.toFixed(3))
      el.style.setProperty('--py', py.toFixed(3))
    })
  }, [max])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  return { ref, handlers: { onPointerMove, onPointerLeave: reset } }
}

function useParallax() {
  const ref = useRef(null)
  const frame = useRef(0)
  const onPointerMove = useCallback((event) => {
    const el = ref.current
    if (!el || event.pointerType !== 'mouse' || prefersReducedMotion()) return
    const rect = el.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width - 0.5
    const py = (event.clientY - rect.top) / rect.height - 0.5
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => { el.style.setProperty('--px', px.toFixed(3)); el.style.setProperty('--py', py.toFixed(3)) })
  }, [])
  const onPointerLeave = useCallback(() => { cancelAnimationFrame(frame.current); const el = ref.current; if (!el) return; el.style.setProperty('--px', '0'); el.style.setProperty('--py', '0') }, [])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  return { ref, handlers: { onPointerMove, onPointerLeave } }
}

function useHeroScrollProgress(sectionRef) {
  useEffect(() => {
    if (prefersReducedMotion()) return undefined
    const el = sectionRef.current
    if (!el) return undefined
    let raf = 0
    const update = () => {
      const rect = el.getBoundingClientRect()
      const p = Math.max(0, Math.min(1, -rect.top / (rect.height * 0.8)))
      el.style.setProperty('--scroll-progress', p.toFixed(3))
    }
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf) }
  }, [sectionRef])
}

/* ======================= HERO ======================= */

function MagneticLink({ className, children, strength = 0.28, ...rest }) {
  const ref = useRef(null)
  const frame = useRef(0)
  const onPointerMove = useCallback((event) => {
    const el = ref.current
    if (!el || event.pointerType !== 'mouse' || prefersReducedMotion()) return
    const r = el.getBoundingClientRect()
    const x = (event.clientX - (r.left + r.width / 2)) * strength
    const y = (event.clientY - (r.top + r.height / 2)) * strength
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => { el.style.setProperty('--mx', `${x.toFixed(1)}px`); el.style.setProperty('--my', `${y.toFixed(1)}px`) })
  }, [strength])
  const onPointerLeave = useCallback(() => { cancelAnimationFrame(frame.current); const el = ref.current; if (!el) return; el.style.setProperty('--mx', '0px'); el.style.setProperty('--my', '0px') }, [])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  return <Link ref={ref} className={className} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave} {...rest}>{children}</Link>
}

function Headline({ text }) {
  const str = String(text || '').trim()
  const match = str.match(/^(.+?[.!?])\s+(.+)$/)
  const lines = match ? [{ text: match[1], accent: false }, { text: match[2], accent: true }] : [{ text: str, accent: false }]
  let w = 0
  return lines.map((line, i) => {
    const words = line.text.split(/\s+/)
    return (
      <span key={i} className={`hero-line ${line.accent ? 'hero-line--accent' : ''}`}>
        {words.map((word, j) => (
          <span key={j}>
            <span className="hero-word"><span className="hero-word-inner" style={{ '--w': w++ }}>{word}</span></span>
            {j < words.length - 1 ? ' ' : null}
          </span>
        ))}
        {line.accent && <svg className="hero-underline" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path pathLength="1" d="M2 8 C 80 2, 200 2, 298 7" /></svg>}
      </span>
    )
  })
}

function CursorHearts({ sectionRef }) {
  useEffect(() => {
    if (prefersReducedMotion()) return undefined
    const el = sectionRef.current
    if (!el) return undefined
    let last = 0
    const hearts = ['❤️', '💕', '💖', '💗', '✨']
    const onMove = (e) => {
      const now = Date.now()
      if (now - last < 220) return
      last = now
      const heart = document.createElement('span')
      heart.className = 'hero-cursor-heart'
      heart.textContent = hearts[Math.floor(Math.random() * hearts.length)]
      heart.style.left = `${e.clientX}px`
      heart.style.top = `${e.clientY}px`
      document.body.appendChild(heart)
      window.setTimeout(() => heart.remove(), 1100)
    }
    el.addEventListener('pointermove', onMove, { passive: true })
    return () => el.removeEventListener('pointermove', onMove)
  }, [sectionRef])
  return null
}

function TestimonialBubble() {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (prefersReducedMotion()) return undefined
    const t = window.setInterval(() => setI((v) => (v + 1) % TESTIMONIALS.length), 5200)
    return () => window.clearInterval(t)
  }, [])
  const t = TESTIMONIALS[i]
  return (
    <div className="hero-testimonial" aria-live="polite" aria-atomic="true">
      <div className="hero-testimonial-stars">
        {[0, 1, 2, 3, 4].map((k) => <Star key={k} size={9} fill="currentColor" />)}
      </div>
      <p className="hero-testimonial-quote">"{t.text}"</p>
      <p className="hero-testimonial-name"><BadgeCheck size={11} /> {t.name}</p>
    </div>
  )
}

function LoveCounter() {
  const [count, setCount] = useState(1247)
  useEffect(() => {
    if (prefersReducedMotion()) return undefined
    const t = window.setInterval(() => {
      setCount((c) => c + Math.floor(Math.random() * 3) + 1)
    }, 4200)
    return () => window.clearInterval(t)
  }, [])
  return (
    <div className="hero-love-counter">
      <p className="hero-love-label"><Flame size={10} /> Live right now</p>
      <p className="hero-love-number">{count.toLocaleString()}</p>
      <p className="hero-love-sub">conversations today</p>
    </div>
  )
}

function EmojiReactions() {
  const [reacted, setReacted] = useState({})
  const [pops, setPops] = useState([])

  const react = (idx, emoji) => {
    setReacted((r) => ({ ...r, [idx]: (r[idx] || 0) + 1 }))
    const id = `${Date.now()}-${idx}`
    setPops((p) => [...p, { id, emoji, idx }])
    window.setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 1000)
  }

  return (
    <div className="hero-emoji-row" role="group" aria-label="React to this">
      {EMOJI_REACTIONS.map((r, idx) => (
        <button
          key={r.emoji}
          type="button"
          className={`hero-emoji-btn ${reacted[idx] ? 'is-reacted' : ''}`}
          onClick={() => react(idx, r.emoji)}
          aria-label={r.label}
          style={{ position: 'relative' }}
        >
          {r.emoji}
          {reacted[idx] ? <span className="hero-emoji-count">{reacted[idx]}</span> : null}
          {pops.filter((p) => p.idx === idx).map((p) => (
            <span key={p.id} className="hero-emoji-pop">{p.emoji}</span>
          ))}
        </button>
      ))}
    </div>
  )
}

function MiniQuiz() {
  const [picked, setPicked] = useState(null)
  const options = ['Long walks', 'Deep talks', 'Shared laughs']
  return (
    <div className="hero-quiz">
      <p className="hero-quiz-label">What matters to you?</p>
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          className={`hero-quiz-option ${picked === opt ? 'is-picked' : ''}`}
          onClick={() => setPicked(opt)}
        >
          {picked === opt ? '✓ ' : ''}{opt}
        </button>
      ))}
    </div>
  )
}

function SparkleField() {
  const sparkles = [
    { top: '18%', left: '42%', delay: '0s', dur: '7s' },
    { top: '28%', left: '62%', delay: '1.4s', dur: '8s' },
    { top: '55%', left: '34%', delay: '2.2s', dur: '6.5s' },
    { top: '72%', left: '72%', delay: '.8s', dur: '9s' },
    { top: '44%', left: '18%', delay: '3.6s', dur: '7.5s' },
    { top: '62%', left: '88%', delay: '2.8s', dur: '6s' },
  ]
  return (
    <div className="hero-sparkles" aria-hidden="true">
      {sparkles.map((s, i) => (
        <span
          key={i}
          className="hero-sparkle"
          style={{ top: s.top, left: s.left, animationDelay: s.delay, animationDuration: s.dur }}
        />
      ))}
    </div>
  )
}

function AvatarStack() {
  const imgs = [
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=60&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=60&q=80',
    'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=60&q=80',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=60&q=80',
  ]
  return (
    <div className="hero-avatar-stack" aria-hidden="true">
      <div className="hero-avatar-stack-imgs">
        {imgs.map((src, i) => <img key={i} src={src} alt="" loading="lazy" />)}
      </div>
      <span className="hero-avatar-stack-label">+127 matched today</span>
    </div>
  )
}

function HeroSection({ landing = false }) {
  const { settings, hidden } = useLandingData()
  const { user } = useAuth()
  const [slideState, setSlideState] = useState({ index: 0, dir: 1, tick: 0 })
  const [userPaused, setUserPaused] = useState(() => prefersReducedMotion())
  const [hoverPaused, setHoverPaused] = useState(false)
  const [tabHidden, setTabHidden] = useState(false)
  const [offscreen, setOffscreen] = useState(false)
  const sectionRef = useRef(null)
  const { ref: tiltRef, handlers } = useTilt({ max: 5 })

  useHeroScrollProgress(sectionRef)

  const { index, dir, tick } = slideState
  const count = SLIDES.length
  const playing = !userPaused && !hoverPaused && !tabHidden && !offscreen

  const go = useCallback((n, d) => {
    setSlideState((s) => {
      const next = ((n % count) + count) % count
      if (next === s.index) return s
      return { index: next, dir: d ?? (next > s.index ? 1 : -1), tick: s.tick + 1 }
    })
  }, [count])

  useEffect(() => {
    if (!playing) return undefined
    const timer = window.setTimeout(() => go(index + 1, 1), SLIDE_INTERVAL)
    return () => window.clearTimeout(timer)
  }, [playing, index, go])

  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  useEffect(() => {
    const el = sectionRef.current
    if (!el || !('IntersectionObserver' in window)) return undefined
    const io = new IntersectionObserver(([e]) => setOffscreen(!e.isIntersecting), { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  if (hidden?.('landing.heroEnabled')) return null

  const slide = SLIDES[index]
  const headline = settings?.['landing.heroHeadline'] || slide.headline
  const description = settings?.['landing.heroSubheadline'] || slide.description
  const primaryLabel = settings?.['landing.heroPrimaryCta'] || slide.primaryLabel
  const secondaryLabel = settings?.['landing.heroSecondaryCta'] || slide.secondaryLabel

  const rawTarget = intendedDestination?.() || '/register'
  const primaryTarget = user && (rawTarget === '/register' || rawTarget === '/login') ? '/discover' : rawTarget
  const handlePrimaryClick = () => { if (!user) rememberIntended?.('/discover') }

  const scrollNext = () => {
    document.getElementById('why-road')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }

  return (
    <section
      ref={sectionRef}
      className={`hero-section ${landing ? 'is-landing' : ''}`}
      aria-roledescription="carousel"
      aria-label="ROAD.rw human connections"
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocus={() => setHoverPaused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHoverPaused(false) }}
    >
      <style>{heroStyles}</style>
      <CursorHearts sectionRef={sectionRef} />
      <SparkleField />

      <div className="hero-bg" aria-hidden="true" />
      <svg className="hero-lines" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path pathLength="1" d="M-20 470 C 220 380, 380 560, 560 420 S 860 180, 1020 250" />
        <path pathLength="1" d="M-20 140 C 180 220, 360 60, 600 150 S 880 330, 1020 90" />
      </svg>
      <div className="hero-particles" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => <span key={i} style={{ '--i': i }} />)}
      </div>

      <div className="hero-container">
        {/* LEFT SIDE */}
        <div className="hero-content">
          <div key={index} className="slide-content" role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${count}`} aria-live={playing ? 'off' : 'polite'}>
            <div className="hero-eyebrow-wrap">
              <span className="hero-eyebrow">{slide.eyebrow}</span>
              <span className="hero-eyebrow-line" aria-hidden="true" />
            </div>
            <h1 className="hero-heading"><Headline text={headline} /></h1>
            <p className="hero-desc">{description}</p>
            <div className="hero-actions">
              <MagneticLink to={primaryTarget} onClick={handlePrimaryClick} className="hero-btn-primary">
                {primaryLabel}
                <ArrowRight size={16} aria-hidden="true" className="hero-arrow" />
              </MagneticLink>
              <MagneticLink to="/how-it-works" className="hero-btn-secondary" strength={0.2}>
                <Play size={12} fill="currentColor" aria-hidden="true" />
                {secondaryLabel}
              </MagneticLink>
            </div>
          </div>

          <div className="hero-controls">
            <button type="button" className="hero-ctrl" onClick={() => go(index - 1, -1)} aria-label="Previous slide"><ChevronLeft size={16} aria-hidden="true" /></button>
            <button type="button" className="hero-ctrl" onClick={() => setUserPaused((p) => !p)} aria-label={userPaused ? 'Resume slideshow' : 'Pause slideshow'}>
              {userPaused ? <Play size={13} fill="currentColor" aria-hidden="true" /> : <Pause size={13} fill="currentColor" aria-hidden="true" />}
            </button>
            <button type="button" className="hero-ctrl" onClick={() => go(index + 1, 1)} aria-label="Next slide"><ChevronRight size={16} aria-hidden="true" /></button>
            <div className="hero-dots" role="group" aria-label="Choose slide">
              {SLIDES.map((s, i) => (
                <button key={s.eyebrow} type="button" className="hero-dot" data-active={i === index} aria-label={`Go to slide ${i + 1}`} aria-current={i === index ? 'true' : undefined} onClick={() => go(i)} />
              ))}
            </div>
          </div>

          <div className="hero-trust">
            <div className="hero-trust-item" style={{ '--t': 0 }}><ShieldCheck size={21} strokeWidth={1.8} aria-hidden="true" />Safe &amp; Secure</div>
            <div className="hero-trust-item" style={{ '--t': 1 }}><Users size={21} strokeWidth={1.8} aria-hidden="true" />Real People</div>
            <div className="hero-trust-item" style={{ '--t': 2 }}><Globe size={21} strokeWidth={1.8} aria-hidden="true" />Across Rwanda</div>
            <AvatarStack />
          </div>
        </div>

        {/* RIGHT SIDE: Rich interactive stage */}
        <div className="hero-visual">
          <div ref={tiltRef} {...handlers} className="hero-image-wrap rnet-tilt">
            <div className="hero-stage">
              {tick > 0 && <img key={`out-${tick}`} src={HERO_IMAGE} alt="" aria-hidden="true" data-dir={dir} className="hero-image hero-image--out" decoding="async" />}
              <img key={`in-${tick}`} src={HERO_IMAGE} alt="Couple smiling together" data-dir={dir} className={`hero-image ${tick > 0 ? 'hero-image--in' : ''}`} width="650" height="560" decoding="async" fetchPriority="high" />
            </div>

            <div className="hero-floating" aria-hidden="true">
              {['one', 'two', 'three', 'four'].map((n) => <span key={n} className={`hero-float hero-float--heart hero-float--${n}`}><Heart /></span>)}
              <span className="hero-float hero-chip hero-chip--link"><Link2 /></span>
              <span className="hero-float hero-chip hero-chip--spark"><Sparkles /></span>
              <span className="hero-float hero-float--glow" />
            </div>

            <div className="hero-online-badge" aria-hidden="true">
              <span className="hero-online-dot" />
              127 online now
            </div>

            <LoveCounter />
            <TestimonialBubble />

            <div className="hero-voice" aria-hidden="true">
              <span className="hero-voice-icon"><Mic size={14} /></span>
              <span className="hero-voice-wave">
                <span /><span /><span /><span /><span /><span />
              </span>
              <span className="hero-voice-time">0:14</span>
            </div>

            <div className="hero-match-card" aria-hidden="true">
              <div className="hero-match-inner">
                <img src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=100&q=80" alt="" className="hero-match-img" />
                <div className="hero-match-text">
                  <p className="hero-match-title">It's a Match!</p>
                  <p className="hero-match-sub">You both love hiking.</p>
                </div>
                <div className="hero-match-heart"><Heart size={16} fill="currentColor" /></div>
              </div>
            </div>

            <div className="hero-typing" aria-hidden="true">
              <div className="hero-typing-dot" />
              <div className="hero-typing-dot" />
              <div className="hero-typing-dot" />
            </div>

            <MiniQuiz />
            <EmojiReactions />

            <div key={`cap-${index}`} className="hero-caption-wrap" aria-hidden="true">
              <p className="hero-caption">{slide.caption}</p>
              <svg className="hero-swoosh" viewBox="0 0 200 18" focusable="false"><path pathLength="1" d="M4 13 C45 3 120 2 196 9" /></svg>
            </div>
          </div>
        </div>
      </div>

      <button type="button" className="hero-scroll-cue" onClick={scrollNext} aria-label="Scroll to the next section"><ChevronDown size={18} aria-hidden="true" /></button>
    </section>
  )
}

/* ======================= WHY ROAD ======================= */

function TrustCard({ Icon, title, desc, to, index }) {
  const { ref, handlers } = useTilt({ max: 7 })
  return (
    <div className="rnet-trust-slot">
      <Link to={to} ref={ref} {...handlers} className="rnet-float-item rnet-tilt" style={{ '--float-delay': `${index * -0.9}s` }} aria-label={`${title}. ${desc}`}>
        <div className="rnet-3d-icon rnet-icon-float"><Icon size={24} aria-hidden="true" focusable="false" /></div>
        <h3 className="rnet-3d-title">{title}</h3>
        <p className="rnet-3d-desc">{desc}</p>
      </Link>
    </div>
  )
}

function TrustStrip() {
  return (
    <section id="why-road" className="rnet-container w-full py-10" aria-labelledby="why-road-heading">
      <div className="rnet-section-header-lines mb-8" data-animate="blur-in">
        <h2 className="font-serif text-2xl font-medium tracking-tight text-slate-900 sm:text-3xl" id="why-road-heading">
          Why <span className="italic text-warm">ROAD?</span>
        </h2>
      </div>
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4" data-animate-stagger data-stagger-step="90">
        {TRUST_ITEMS.map((item, i) => <TrustCard key={item.title} index={i} {...item} />)}
      </div>
    </section>
  )
}

/* ======================= COMMUNITY EXPERIENCE ======================= */

function CommunityExperienceSection() {
  const { ref, handlers } = useParallax()
  return (
    <section className="rnet-premium-section rnet-community-section" aria-labelledby="community-heading">
      <div className="rnet-premium-container">
        <div className="rnet-community-grid">
          <div data-animate="fade-right">
            <div ref={ref} {...handlers} className="rnet-community-visual">
              <figure className="rnet-community-card rnet-community-card--a">
                <img src={COMMUNITY_MOMENTS[0].img} alt="Friends laughing together" loading="lazy" />
                <figcaption className="rnet-community-card-label"><Heart size={12} /> {COMMUNITY_MOMENTS[0].label}</figcaption>
              </figure>
              <figure className="rnet-community-card rnet-community-card--b">
                <img src={COMMUNITY_MOMENTS[1].img} alt="People sharing a meal" loading="lazy" />
                <figcaption className="rnet-community-card-label"><Users size={12} /> {COMMUNITY_MOMENTS[1].label}</figcaption>
              </figure>
              <figure className="rnet-community-card rnet-community-card--c">
                <img src={COMMUNITY_MOMENTS[2].img} alt="Friends across cultures connecting" loading="lazy" />
              </figure>
              <div className="rnet-community-glass" aria-hidden="true">
                <div className="rnet-community-glass-icon"><MessagesSquare size={16} /></div>
                <p className="rnet-community-glass-title">"I found my people."</p>
                <p className="rnet-community-glass-text">Shared interests turned into real friendships — across cities and cultures.</p>
              </div>
            </div>
          </div>

          <div data-animate="fade-left" data-delay="120">
            <span className="rnet-premium-eyebrow">Community Experience</span>
            <h2 id="community-heading" className="rnet-premium-heading">You belong somewhere.<br /><em>Find your people.</em></h2>
            <p className="rnet-premium-sub">ROAD is built on real human connection — the kind that starts with a shared interest and grows into genuine friendship. Whether you're near or far, you'll find people who get you, celebrate you, and make the world feel a little smaller.</p>
            <div className="rnet-community-chips" data-animate-stagger data-stagger-step="110">
              <div><span className="rnet-community-chip"><HeartHandshake size={14} /> Shared interests</span></div>
              <div><span className="rnet-community-chip"><MessagesSquare size={14} /> Meaningful conversations</span></div>
              <div><span className="rnet-community-chip"><Globe size={14} /> Across cultures</span></div>
            </div>
            <Link to="/community" className="rnet-btn-dark rnet-community-cta">Step into the community <ArrowRight size={16} /></Link>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ======================= SHARED EXPERIENCES — 3D ANIMATED ======================= */

function ExperienceCard3D({ exp, index }) {
  const { ref, handlers } = useTilt({ max: 8 }) // 8 degrees tilt
  const Icon = exp.Icon

  return (
    <div className="rnet-exp-scene" data-animate="fade-up" data-delay={index * 120}>
      <article ref={ref} {...handlers} className="rnet-exp-card">
        
        {/* 3D Image Layer */}
        <div className="rnet-exp-media">
          <img src={exp.img} alt={exp.title} loading="lazy" />
          
          {/* Floating Category Tag */}
          <span className="rnet-exp-tag">
            <Icon size={12} /> {exp.tag}
          </span>
        </div>

        {/* 3D Content Layer */}
        <div className="rnet-exp-body">
          <h3 className="rnet-exp-title">{exp.title}</h3>
          <p className="rnet-exp-desc">{exp.desc}</p>
          
          <Link to="/experiences" className="rnet-exp-link">
            Explore experiences <ArrowRight size={14} />
          </Link>
        </div>
      </article>
    </div>
  )
}

function SharedExperiencesSection() {
  return (
    <section className="rnet-premium-section rnet-experiences-section" aria-labelledby="experiences-heading">
      <style>{experienceStyles}</style>
      <div className="rnet-premium-container">
        
        {/* Header - Matches Screenshot */}
        <div className="rnet-experiences-head" data-animate="fade-up">
          <div style={{ maxWidth: 600 }}>
            <span className="rnet-premium-eyebrow">Shared Experiences</span>
            <h2 id="experiences-heading" className="rnet-premium-heading">
              Moments that become<br /><em>memories.</em>
            </h2>
          </div>
          <p className="rnet-premium-sub" style={{ marginTop: 0, maxWidth: 380 }}>
            The best connections aren't found in a profile — they're built in the moments you share. Discover places, activities, and experiences designed to bring people closer.
          </p>
        </div>

        {/* 3-Column Grid */}
        <div className="rnet-experiences-track">
          {SHARED_EXPERIENCES.map((exp, i) => (
            <ExperienceCard3D key={exp.title} exp={exp} index={i} />
          ))}
        </div>

        {/* Center CTA Button */}
        <div className="rnet-experiences-foot" data-animate="fade-up">
          <Link to="/experiences" className="rnet-btn-dark">
            Discover shared experiences <ArrowRight size={16} />
          </Link>
        </div>
        
      </div>
    </section>
  )
}

/* ======================= SAFETY ======================= */

function SafetyScene() {
  const { ref, handlers } = useTilt({ max: 7 })
  const img1 = "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80"
  const img2 = "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=600&q=80"
  const img3 = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80"
  return (
    <div className="rnet-safety-visual" data-animate="fade-right">
      <div ref={ref} {...handlers} className="rnet-scene rnet-tilt" role="img" aria-label="A collage of real people with privacy and verification badges">
        <div className="rnet-scene-glow" aria-hidden="true" />
        <div className="rnet-3d-card rnet-3d-card--sec1"><img src={img2} alt="Smiling person" loading="lazy" /></div>
        <div className="rnet-3d-card rnet-3d-card--sec2"><img src={img3} alt="Smiling person" loading="lazy" /></div>
        <div className="rnet-3d-card rnet-3d-card--main"><img src={img1} alt="Confident person" loading="lazy" /></div>
        <div className="rnet-float-badge rnet-float-badge--1"><ShieldCheck size={16} /> Verified Profile</div>
        <div className="rnet-float-badge rnet-float-badge--2"><Heart size={16} fill="currentColor" /> Genuine Match</div>
        <div className="rnet-float-glass rnet-float-glass--priv">
          <div className="rnet-panel-row">
            <span className="rnet-panel-icon"><EyeOff size={16} /></span>
            <div>
              <p className="rnet-panel-title">Profile private</p>
              <p className="rnet-panel-sub">You choose who sees</p>
            </div>
            <span className="rnet-toggle" />
          </div>
        </div>
      </div>
    </div>
  )
}

function SafetyPillar({ Icon, title, desc, accent, index }) {
  const { ref, handlers } = useTilt({ max: 4 })
  return (
    <div className="rnet-pillar-slot">
      <article ref={ref} {...handlers} className="rnet-pillar rnet-tilt" style={{ '--i': index }}>
        <span className="rnet-pillar-icon"><Icon size={20} aria-hidden="true" /></span>
        <div className="rnet-pillar-body">
          <h3 className="rnet-pillar-title">{title}</h3>
          <p className="rnet-pillar-desc">{desc}</p>
        </div>
        <span className="rnet-pillar-accent" aria-hidden="true">{accent}</span>
      </article>
    </div>
  )
}

function SafetyTrustSection() {
  return (
    <section className="rnet-premium-section rnet-safety-section" aria-labelledby="safety-heading">
      <div className="rnet-premium-container">
        <div className="rnet-safety-layout">
          <SafetyScene />
          <div>
            <div data-animate="fade-left" data-delay="120">
              <span className="rnet-premium-eyebrow">Safety &amp; Trust</span>
              <h2 id="safety-heading" className="rnet-premium-heading">Connection should feel<br /><em>effortlessly safe.</em></h2>
              <p className="rnet-premium-sub">We believe you should never have to choose between openness and security. ROAD is engineered so your privacy, your account, and your peace of mind are protected — at every step of your journey.</p>
            </div>
            <div className="rnet-safety-pillars" data-animate-stagger data-stagger-step="130">
              {SAFETY_PILLARS.map((p, i) => <SafetyPillar key={p.title} index={i} {...p} />)}
            </div>
            <div className="rnet-safety-cta-row" data-animate="fade-up">
              <Link to="/safety-center" className="rnet-btn-light">Visit the Safety Center <ArrowRight size={16} /></Link>
              <span className="rnet-safety-note"><Shield size={14} /> 24/7 moderation &amp; support</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ======================= DIVIDER ======================= */

function HeartDivider() {
  return (
    <div className="rnet-line-divider" aria-hidden="true" data-animate="zoom-in">
      <Heart size={14} />
    </div>
  )
}

/* ======================= CTA ======================= */

function JoinCtaSection({ user, onCtaClick }) {
  return (
    <section className="rnet-container w-full py-8">
      <div className="rnet-cta-card" data-animate="zoom-in">
        <div className="flex items-center gap-6">
          <div className="hidden sm:block shrink-0 rnet-cta-lines" style={{ color: '#D11F2E' }} aria-hidden="true">
            <svg width="64" height="42" viewBox="0 0 100 50" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path pathLength="1" d="M25 35 C 5 20, 10 10, 25 15 C 40 20, 50 30, 50 40 C 50 30, 60 20, 75 15 C 90 10, 95 20, 75 35" />
              <path pathLength="1" opacity="0.45" strokeWidth="1" d="M30 25 C 20 15, 5 30, 20 40 C 35 50, 60 50, 75 40" />
            </svg>
          </div>
          <div className="text-center sm:text-left">
            <h2 className="font-serif text-[1.7rem] sm:text-[2rem] font-medium text-slate-900 leading-tight">Your next chapter <span className="italic text-warm">could start here.</span></h2>
            <p className="mt-1 text-sm text-slate-500">Make space for a connection that feels real.</p>
          </div>
        </div>
        <Link to={user ? '/discover' : '/register'} onClick={onCtaClick} className="rnet-btn-dark shrink-0 justify-center">Join ROAD Today <ArrowRight size={16} /></Link>
      </div>
    </section>
  )
}

/* ======================= MAIN PAGE ======================= */

export default function Landing() {
  const { user } = useAuth()
  const location = useLocation()

  const active = SECTION_MAP[location.pathname] || 'home'
  const isHome = active === 'home'

  const [introDone, setIntroDone] = useState(true)
  const [heroReady, setHeroReady] = useState(false)
  const [progress, setProgress] = useState(0)
  const landingRef = useRef(null)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [location.pathname])

  useEffect(() => {
    if (!isHome) return undefined
    if (prefersReducedMotion()) { setIntroDone(true); return undefined }

    let seen = false
    try { seen = window.sessionStorage.getItem(LOADER_FLAG) === '1' } catch (error) { void error }
    if (seen) { setIntroDone(true); return undefined }

    setIntroDone(false)
    const startedAt = performance.now()
    let raf = 0
    const tick = (now) => {
      const pct = Math.min(100, Math.round(((now - startedAt) / TIMING.intro) * 100))
      setProgress(pct)
      if (pct < 100) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    const hide = window.setTimeout(() => {
      try { window.sessionStorage.setItem(LOADER_FLAG, '1') } catch (error) { void error }
      setIntroDone(true)
    }, TIMING.intro)

    return () => { window.clearTimeout(hide); cancelAnimationFrame(raf) }
  }, [isHome])

  useEffect(() => {
    if (!isHome) { setHeroReady(true); return undefined }
    const delay = prefersReducedMotion() ? 0 : TIMING.heroStagger
    const fire = window.setTimeout(() => setHeroReady(true), delay)
    return () => window.clearTimeout(fire)
  }, [isHome])

  useEffect(() => {
    return initMotion(landingRef.current, { staggerStep: 60, maxStagger: 6 })
  }, [location.pathname])

  const handleCtaClick = () => {
    if (!user) {
      rememberIntended(intendedDestination({ pathname: location.pathname, search: location.search }))
    }
  }

  return (
    <LandingMotionProvider value>
      <SlideshowProvider>
        <div className={`relative isolate flex min-h-screen flex-col overflow-x-hidden rnet-landing landing-animated ${isHome ? '' : 'rnet-marketing'} ${heroReady ? 'rnet-hero-ready' : ''}`}>
          <style>{customStyles}</style>
          <style>{enhanceStyles}</style>
          <style>{premiumStyles}</style>
          <style>{revealStyles}</style>

          <div ref={landingRef} className="flex flex-1 flex-col">
            <ScrollProgressBar />

            {!introDone && (
              <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white" role="status" aria-label="Loading ROAD">
                <Heart className="h-12 w-12 animate-pulse" style={{ color: '#D11F2E' }} />
                <span className="mt-3 font-serif text-2xl font-bold tracking-tight text-slate-900">ROAD.rw</span>
                <span className="mt-2 text-sm font-semibold text-slate-500">{progress}%</span>
              </div>
            )}

            <Navbar landing revealDelay={isHome ? (prefersReducedMotion() ? 0 : TIMING.heroStagger) : 0} />

            <div className="relative z-10 flex-1 pt-[82px]">
              {isHome ? (
                <div>
                  <HeroSection landing />
                  <TrustStrip />
                </div>
              ) : (
                <LandingContent active={active} />
              )}

              {isHome && <HeartDivider />}
              {isHome && <CommunityExperienceSection />}
              {isHome && <SharedExperiencesSection />}
              {isHome && <SafetyTrustSection />}
              {isHome && <JoinCtaSection user={user} onCtaClick={handleCtaClick} />}
            </div>

            <SiteFooter landing={isHome} />
          </div>
        </div>
      </SlideshowProvider>
    </LandingMotionProvider>
  )
}