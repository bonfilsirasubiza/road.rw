import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Play, ShieldCheck, Users, Globe } from 'lucide-react'

import useLandingData from './landing/useLandingData'
import { useAuth } from '../context/AuthContext'
import { rememberIntended, intendedDestination } from '../utils/authRedirect'

const HERO_IMAGE = '/hero_image2.png'

/* Slideshow content data */
const SLIDES = [
  {
    eyebrow: 'Real Connections. Lasting Love.',
    headline: 'Find your person. Build something beautiful.',
    description: 'Meet genuine people, discover meaningful connections, and create relationships that feel like home â€” wherever you are.',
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
  }
]

const STYLES = `
.hero-section {
  --ease: cubic-bezier(.2,.8,.2,1);
  --red: #D80F45;
  --red-deep: #B8002F;
  --navy: #111B38;
  --text: #334155;
  position: relative;
  width: 100%;
  min-height: clamp(500px, 74vh, 700px);
  padding: 10px 0 18px;
  background: #ffffff;
  font-family: 'Inter', ui-sans-serif, system-ui, -apple-system, sans-serif;
  color: var(--navy);
  overflow: hidden;
  display: flex;
  align-items: center;
}
.hero-section *, .hero-section *::before, .hero-section *::after { box-sizing: border-box; }
.hero-section :focus-visible { outline: 2px solid var(--red); outline-offset: 3px; border-radius: 8px; }

/* The soft pink glow background */
.hero-bg {
  position: absolute; inset: 0; z-index: 0; pointer-events: none;
  background:
    radial-gradient(circle at 75% 30%, #FFE6EE 0%, transparent 45%),
    radial-gradient(circle at 10% 80%, #FFF6F8 0%, transparent 40%);
}

.hero-container {
  width: 100%;
  max-width: 1440px;
  margin: 0 auto;
  padding: 0 1.25rem;
  display: grid;
  grid-template-columns: 1fr 1.1fr;
  gap: 32px;
  align-items: center;
}

@media (min-width: 640px) {
  .hero-container { padding: 0 2rem; }
}

@media (min-width: 1024px) {
  .hero-container { padding: 0 2.75rem; }
}

/* ---------- LEFT CONTENT (Slideshow) ---------- */
.hero-content { 
  position: relative; 
  z-index: 2; 
  max-width: 580px;
  /* Using a fixed height container so the layout doesn't jump when text changes */
  min-height: 400px; 
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.slide-content {
  animation: fadeInContent 0.8s var(--ease) forwards;
}

.hero-eyebrow-wrap {
  display: flex; align-items: center; gap: 14px; margin-bottom: 18px;
}
.hero-eyebrow { font-size: 11px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: var(--red); }
.hero-eyebrow-line { height: 1px; width: 56px; background: #f4a6b8; }

.hero-heading {
  margin: 0 0 24px;
  font-family: 'Playfair Display', Georgia, serif;
  font-size: clamp(44px, 4.7vw, 74px);
  font-weight: 500;
  line-height: 1.05;
  letter-spacing: -0.02em;
  color: var(--navy);
}
.hero-line { display: block; }
.hero-line--accent { font-style: italic; color: var(--red); }

.hero-desc {
  max-width: 440px;
  margin: 0 0 32px;
  font-size: 16.5px;
  line-height: 1.7;
  color: var(--text);
}

/* Buttons */
.hero-actions {
  display: flex; align-items: center; flex-wrap: wrap; gap: 14px;
}
.hero-btn-primary {
  display: inline-flex; align-items: center; gap: 10px;
  min-height: 52px; padding: 0 30px;
  border-radius: 999px;
  background: linear-gradient(to right, #E8124F, var(--red-deep));
  color: #fff; font-size: 14px; font-weight: 600; text-decoration: none;
  box-shadow: 0 12px 24px -8px rgba(216, 15, 69, .45);
  transition: transform .3s var(--ease), box-shadow .3s var(--ease);
}
.hero-btn-primary svg { transition: transform .3s var(--ease); }
.hero-btn-primary:hover { transform: translateY(-2px); box-shadow: 0 16px 30px -8px rgba(216, 15, 69, .55); }
.hero-btn-primary:hover svg { transform: translateX(4px); }

.hero-btn-secondary {
  display: inline-flex; align-items: center; gap: 10px;
  min-height: 52px; padding: 0 26px;
  border: 1.5px solid #f4a6b8; border-radius: 999px;
  background: rgba(255,255,255,.85);
  color: var(--red); font-size: 14px; font-weight: 600; text-decoration: none;
  transition: background .3s ease, border-color .3s ease, transform .3s var(--ease);
}
.hero-btn-secondary:hover { background: #FFF1F5; border-color: var(--red); transform: translateY(-2px); }

/* Trust row with dividers */
.hero-trust {
  display: flex; flex-wrap: wrap; align-items: center;
  margin-top: 44px;
}
.hero-trust-item {
  display: flex; align-items: center; gap: 10px;
  padding: 4px 22px;
  font-size: 12.5px; font-weight: 600; color: var(--navy);
}
.hero-trust-item:first-child { padding-left: 0; }
.hero-trust-item + .hero-trust-item { border-left: 1px solid #e2e8f0; }
.hero-trust-item svg { color: var(--red); flex: none; }

/* ---------- RIGHT VISUAL (No borders, No shapes, Pure Image) ---------- */
.hero-visual {
  position: relative;
  z-index: 1;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Completely transparent container with NO borders or shapes */
.hero-image-wrap {
  position: relative;
  width: 100%;
  max-width: 650px;
  height: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  border-radius: 0;
  box-shadow: none;
}

/* The raw image itself with no special effects */
.hero-image {
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: center;
  display: block;
  border: none;
  border-radius: 0;
  box-shadow: none;
  animation: fadeInVisual 1.2s var(--ease) both;
}

/* Decorative Heart Outline */
.hero-hearts {
  position: absolute; z-index: 3; top: 10%; left: 0; width: 80%;
  pointer-events: none;
}
.hero-hearts path {
  fill: none; stroke: #F0517D; stroke-width: .7; stroke-linecap: round; stroke-linejoin: round; opacity: .65;
}

/* Handwritten caption */
.hero-caption-wrap {
  position: absolute; z-index: 4; right: 10%; bottom: 10%;
  transform: rotate(-6deg);
  text-align: right;
  animation: fadeInContent 0.8s var(--ease) forwards;
}
.hero-caption {
  margin: 0;
  font-family: 'Playfair Display', Georgia, serif;
  font-style: italic; font-weight: 500;
  font-size: clamp(28px, 3vw, 44px); line-height: 1.1;
  color: var(--navy);
  max-width: 7.5em;
  text-shadow: 0 0 14px rgba(255,255,255,.95), 0 0 4px rgba(255,255,255,.9);
}
.hero-swoosh { display: block; width: clamp(110px, 12vw, 190px); margin: 4px 0 0 auto; }
.hero-swoosh path {
  fill: none; stroke: var(--red); stroke-width: 2; stroke-linecap: round;
}

/* Keyframes */
@keyframes fadeInContent { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes fadeInVisual { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: none; } }

/* ---------- Responsive ---------- */
@media (max-width: 1024px) {
  .hero-container { 
    grid-template-columns: 1fr; 
    text-align: center; 
    padding-top: 4px; 
    gap: 36px; 
  }
  .hero-content { max-width: 600px; margin: 0 auto; min-height: auto; }
  .hero-eyebrow-wrap, .hero-actions, .hero-trust { justify-content: center; }
  .hero-desc { margin-left: auto; margin-right: auto; }
  .hero-visual { max-width: 560px; margin: 0 auto; }
  .hero-caption-wrap { right: 15%; bottom: 5%; }
}
@media (max-width: 600px) {
  .hero-btn-primary, .hero-btn-secondary { width: 100%; justify-content: center; }
  .hero-trust { margin-top: 32px; }
  .hero-trust-item { padding: 6px 12px; }
  .hero-trust-item:first-child { padding-left: 12px; }
  .hero-trust-item + .hero-trust-item { border-left: 0; }
}
`

/* First sentence on its own line, the rest in the italic red accent. */
function Headline({ text }) {
  const str = String(text || '').trim()
  const m = str.match(/^(.+?[.!?])\s+(.+)$/)
  const lines = m ? [{ t: m[1], accent: false }, { t: m[2], accent: true }] : [{ t: str, accent: false }]
  return lines.map((line, li) => (
    <span key={li} className={`hero-line ${line.accent ? 'hero-line--accent' : ''}`}>
      {line.t}
    </span>
  ))
}

export default function HeroSection({ landing = false }) {
  const { settings, hidden } = useLandingData()
  const { user } = useAuth()
  const [currentSlide, setCurrentSlide] = useState(0)

  // Autoplay Slideshow
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % SLIDES.length)
    }, 6000) // Changes every 6 seconds
    return () => clearInterval(timer)
  }, [])

  if (hidden?.('landing.heroEnabled')) return null

  const activeSlide = SLIDES[currentSlide]
  
  // Use settings if provided, otherwise use the slideshow data
  const eyebrow = activeSlide.eyebrow
  const headline = settings?.['landing.heroHeadline'] || activeSlide.headline
  const description = settings?.['landing.heroSubheadline'] || activeSlide.description
  const primaryLabel = settings?.['landing.heroPrimaryCta'] || activeSlide.primaryLabel
  const secondaryLabel = settings?.['landing.heroSecondaryCta'] || activeSlide.secondaryLabel
  const caption = activeSlide.caption

  const rawTarget = intendedDestination?.() || '/register'
  const primaryTarget = user && (rawTarget === '/register' || rawTarget === '/login') ? '/discover' : rawTarget

  const handlePrimaryClick = () => { if (!user) rememberIntended?.('/discover') }

  return (
    <section className={`hero-section ${landing ? 'is-landing' : ''}`} aria-label="ROAD.rw human connections">
      <style>{STYLES}</style>
      <div className="hero-bg" aria-hidden="true" />

      <div className="hero-container">
        {/* LEFT: Slideshow Content */}
        <div className="hero-content">
          {/* Key forces React to re-render and trigger the animation on slide change */}
          <div key={currentSlide} className="slide-content">
            <div className="hero-eyebrow-wrap">
              <span className="hero-eyebrow">{eyebrow}</span>
              <span className="hero-eyebrow-line" aria-hidden="true" />
            </div>

            <h1 className="hero-heading"><Headline text={headline} /></h1>

            <p className="hero-desc">{description}</p>

            <div className="hero-actions">
              <Link to={primaryTarget} onClick={handlePrimaryClick} className="hero-btn-primary">
                {primaryLabel}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link to="/how-it-works" className="hero-btn-secondary">
                <Play size={12} fill="currentColor" aria-hidden="true" />
                {secondaryLabel}
              </Link>
            </div>
          </div>

          {/* Trust Row stays static below the slideshow */}
          <div className="hero-trust">
            <div className="hero-trust-item"><ShieldCheck size={22} strokeWidth={1.8} aria-hidden="true" /> Safe &amp; Secure</div>
            <div className="hero-trust-item"><Users size={22} strokeWidth={1.8} aria-hidden="true" /> Real People</div>
            <div className="hero-trust-item"><Globe size={22} strokeWidth={1.8} aria-hidden="true" /> Across Rwanda</div>
          </div>
        </div>

        {/* RIGHT: Single Image */}
        <div className="hero-visual">
          
          <div className="hero-image-wrap">
            <img
              src={HERO_IMAGE}
              alt="Couple smiling together"
              className="hero-image"
            />

            {/* Caption moves with the slideshow */}
            <div key={currentSlide} className="hero-caption-wrap" aria-hidden={false}>
              <p className="hero-caption">{caption}</p>
              <svg className="hero-swoosh" viewBox="0 0 200 18" aria-hidden="true" focusable="false">
                <path pathLength="1" d="M4 13 C45 3 120 2 196 9" />
              </svg>
            </div>
          </div>

          <svg className="hero-hearts" viewBox="0 0 520 330" aria-hidden="true" focusable="false">
            <g transform="translate(10 50) rotate(-12 50 45) scale(2.4)">
              <path d="M50 88 C10 58 0 32 14 16 C28 0 46 6 50 22 C54 6 72 0 86 16 C100 32 90 58 50 88 Z" />
            </g>
            <g transform="translate(200 -6) rotate(10 50 45) scale(3.1)">
              <path d="M50 88 C10 58 0 32 14 16 C28 0 46 6 50 22 C54 6 72 0 86 16 C100 32 90 58 50 88 Z" />
            </g>
          </svg>
        </div>
      </div>
    </section>
  )
}
