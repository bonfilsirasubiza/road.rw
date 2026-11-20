import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  LockKeyhole,
  MapPin,
  MessageCircle,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import PremiumLandingNav from '../components/landing/PremiumLandingNav'
import PremiumLandingFooter from '../components/landing/PremiumLandingFooter'
import { resolveHeroSlides } from '../components/landing/heroSlides'
import { TIMING } from '../components/landing/landingMotion'
import useLandingAuth from '../components/landing/useLandingAuth'
import useLandingData from '../components/landing/useLandingData'
import initMotion, { prefersReducedMotion } from '../components/motion/dataReveal'
import ScrollProgressBar from '../components/motion/ScrollProgressBar'
import useCardTilt from '../components/motion/useCardTilt'
import '../styles/landing-scroll.css'
import '../styles/landing-premium.css'
import '../styles/homepage-cinematic.css'

const SLIDE_INTERVAL = 6500
const FALLBACK_IMAGE = '/assets/images/1529156069898-49953e39b3ac.jpg'
const HERO_TITLE = [
  { words: ['Find', 'Your', 'People.'] },
  { words: ['Feel', 'at', 'Home.'], accent: true },
]
const HERO_COPY = 'Real connections begin with feeling understood. Discover people who share your interests, your values, and the experiences that make life meaningful. Your next meaningful connection could start here.'
const CAPTIONS = [
  'Real people, real moments',
  'Friendship, love and everything between',
  'Find your people wherever you are',
]
const STORY_IMAGES = {
  embrace: '/assets/images/1543269865-cbf427effbad.jpg',
  friends: '/assets/images/1529634597503-139d3726fed5.jpg',
  coffee: '/assets/images/1506157786151-b8491531f063.jpg',
  together: '/assets/images/1516589178581-6cd7833ae3b2.jpg',
  group: '/assets/images/1521737604893-d14cc237f11d.jpg',
  walk: '/assets/images/1500534314209-a25ddb2bd429.jpg',
  table: '/assets/images/1517248135467-4c7edcad34c4.jpg',
  event: '/assets/images/1519671482749-fd09be7ccebf.jpg',
}

const FEATURES = [
  {
    Icon: Sparkles,
    title: 'Discover people who fit',
    text: 'Shared interests, values and intent make introductions feel natural.',
    image: STORY_IMAGES.friends,
    imageAlt: 'Friends laughing together in warm light',
  },
  {
    Icon: BadgeCheck,
    title: 'Verified by design',
    text: 'Real profiles, checked before conversations begin.',
    image: '/assets/images/1531545514256-b1400bc00f31.jpg',
    imageAlt: 'People meeting and talking in a bright city',
  },
  {
    Icon: MessageCircle,
    title: 'Introductions, not noise',
    text: 'Say hello with clear intent and let the conversation grow.',
  },
  {
    Icon: LockKeyhole,
    title: 'Privacy in your hands',
    text: 'Choose what you share, and stay in control of every step.',
    image: STORY_IMAGES.coffee,
    imageAlt: 'Friends sharing a quiet coffee together',
  },
]

const STEPS = [
  {
    Icon: Sparkles,
    num: '01',
    title: 'Discover',
    text: 'Meet people whose interests and values feel familiar.',
  },
  {
    Icon: MessageCircle,
    num: '02',
    title: 'Connect',
    text: 'Start with a clear hello. Let something real grow.',
  },
  {
    Icon: MapPin,
    num: '03',
    title: 'Share',
    text: 'Turn nearby moments into plans you can actually make.',
  },
  {
    Icon: Users,
    num: '04',
    title: 'Build',
    text: 'Keep showing up. Trust grows one conversation at a time.',
  },
  {
    Icon: Heart,
    num: '05',
    title: 'Belong',
    text: 'Find the circle where you feel known, not just visible.',
  },
]

const GALLERY = [
  { image: STORY_IMAGES.coffee, alt: 'Friends sharing coffee across a table', title: 'Coffee with intent', text: 'Small plans, real conversation.', className: 'rp-gallery-card--one' },
  { image: STORY_IMAGES.friends, alt: 'Friends laughing together outdoors', title: 'Shared interests', text: 'Find your kind of people.', className: 'rp-gallery-card--two' },
  { image: STORY_IMAGES.walk, alt: 'People walking together in a city', title: 'Nearby moments', text: 'Connection where you are.', className: 'rp-gallery-card--three' },
  { image: STORY_IMAGES.table, alt: 'A group gathered around a table', title: 'Better together', text: 'Experiences worth sharing.', className: 'rp-gallery-card--four' },
  { image: STORY_IMAGES.event, alt: 'People at a lively community event', title: 'Real community', text: 'A place to keep returning to.', className: 'rp-gallery-card--five' },
]

function slideRole(index, active, count) {
  if (index === active) return 'active'
  if (count > 1 && (active - 1 + count) % count === index) return 'prev'
  if (count > 1 && (active + 1) % count === index) return 'next'
  return 'hidden'
}

function onImageError(event) {
  const image = event.currentTarget
  image.onerror = null
  image.removeAttribute('srcset')
  image.src = FALLBACK_IMAGE
}

function useScrollParallax(ref) {
  useEffect(() => {
    const node = ref.current
    if (!node || prefersReducedMotion()) return undefined

    let frame = 0
    const update = () => {
      frame = 0
      const rect = node.getBoundingClientRect()
      const relative = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight
      node.style.setProperty('--rp-par', Math.max(-1, Math.min(1, relative)).toFixed(3))
    }
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      node.style.removeProperty('--rp-par')
    }
  }, [ref])
}

function CurveDivider({ fill, stroke }) {
  return (
    <svg className="rp-curve" viewBox="0 0 1440 96" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0,64 C340,4 1090,126 1440,46 L1440,96 L0,96 Z" fill={fill} />
      <path d="M0,64 C340,4 1090,126 1440,46" fill="none" stroke={stroke} strokeWidth="2" />
    </svg>
  )
}

export default function Landing() {
  const rootRef = useRef(null)
  const heroVisualRef = useRef(null)
  const heroStageRef = useRef(null)
  const { requireAuth, authPrompt } = useLandingAuth()
  const { heroImages, slides, settings } = useLandingData()

  const [slideIndex, setSlideIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [inView, setInView] = useState(true)

  const openDiscover = useCallback(() => requireAuth('/discover'), [requireAuth])
  const heroSlides = useMemo(() => resolveHeroSlides(heroImages, slides), [heroImages, slides])
  const activeIndex = slideIndex % Math.max(heroSlides.length, 1)
  const activeSlide = heroSlides[activeIndex] || heroSlides[0]
  const slideCaption = activeSlide?.id?.startsWith('cms-') ? activeSlide.name : CAPTIONS[activeIndex]

  useScrollParallax(heroVisualRef)
  useCardTilt(rootRef)

  useEffect(() => {
    if (!rootRef.current) return undefined
    return initMotion(rootRef.current, { staggerStep: TIMING.stagger })
  }, [])

  useEffect(() => {
    const node = heroVisualRef.current
    if (!node || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.2 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (paused || !inView || heroSlides.length < 2 || prefersReducedMotion()) return undefined
    const timer = window.setInterval(() => {
      setSlideIndex((index) => (index + 1) % heroSlides.length)
    }, SLIDE_INTERVAL)
    return () => window.clearInterval(timer)
  }, [paused, inView, heroSlides.length])

  const goToSlide = useCallback((index) => {
    setSlideIndex((index + heroSlides.length) % heroSlides.length)
  }, [heroSlides.length])

  const onStagePointerMove = (event) => {
    if (!heroStageRef.current || prefersReducedMotion()) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width - 0.5
    const y = (event.clientY - rect.top) / rect.height - 0.5
    heroStageRef.current.style.setProperty('--rp-pointer-x', x.toFixed(3))
    heroStageRef.current.style.setProperty('--rp-pointer-y', y.toFixed(3))
  }

  const onStagePointerLeave = () => {
    if (!heroStageRef.current) return
    heroStageRef.current.style.setProperty('--rp-pointer-x', '0')
    heroStageRef.current.style.setProperty('--rp-pointer-y', '0')
  }

  return (
    <div ref={rootRef} className="rp-landing landing-animated">
      <ScrollProgressBar />
      <PremiumLandingNav onJoin={openDiscover} />

      <main>
        <section id="home" className="rp-hero" aria-labelledby="rp-hero-title">
          <div className="rp-orb rp-orb--one" aria-hidden="true" />
          <div className="rp-orb rp-orb--two" aria-hidden="true" />

          <div className="rp-container rp-hero-grid">
            <div>
              <div className="rp-kicker" data-animate="fade-down">
                <Sparkles size={14} aria-hidden="true" /> Where real connections begin
              </div>
              <h1 id="rp-hero-title" className="rp-hero-title" data-animate="fade-up">
                {HERO_TITLE.map((line, lineIndex) => (
                  <Fragment key={line.words.join('-')}>
                    <span className={`rp-hero-line${line.accent ? ' is-accent' : ''}`}>
                      {line.words.map((word, wordIndex) => (
                        <span
                          className="rp-hero-word"
                          style={{ '--word-index': lineIndex * 3 + wordIndex }}
                          key={`${lineIndex}-${word}`}
                        >
                          {word}{wordIndex < line.words.length - 1 ? ' ' : ''}
                        </span>
                      ))}
                    </span>
                    {lineIndex < HERO_TITLE.length - 1 ? ' ' : ''}
                  </Fragment>
                ))}

              </h1>
              <p className="rp-hero-copy" data-animate="fade-up" data-delay="80">{HERO_COPY}</p>
              <div className="rp-hero-actions" data-animate="fade-up" data-delay="140">
                <Link to="/register" className="rp-btn rp-btn--red">
                  Join ROAD.NET
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link to="/experiences/browse" className="rp-btn rp-btn--light">
                  Explore Connections
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              </div>
              <div className="rp-hero-proof" data-animate="fade-up" data-delay="200">
                <span className="rp-proof-chip"><Check size={14} aria-hidden="true" /> Verified profiles</span>
                <span className="rp-proof-chip"><MapPin size={14} aria-hidden="true" /> Rwanda &amp; beyond</span>
                <span className="rp-proof-chip"><Users size={14} aria-hidden="true" /> Real community</span>
              </div>
            </div>

            <div
              className="rp-hero-visual"
              ref={heroVisualRef}
              data-animate="fade-up"
              data-delay="120"
              onPointerMove={onStagePointerMove}
              onPointerLeave={onStagePointerLeave}
            >
              <span className="rp-hero-light rp-hero-light--warm" aria-hidden="true" />
              <span className="rp-hero-light rp-hero-light--cool" aria-hidden="true" />
              <div
                className="rp-photo-stage"
                ref={heroStageRef}
                onMouseEnter={() => setPaused(true)}
                onMouseLeave={() => setPaused(false)}
                onFocus={() => setPaused(true)}
                onBlur={() => setPaused(false)}
              >
                {heroSlides.map((slide, index) => {
                  const role = slideRole(index, activeIndex, heroSlides.length)
                  return (
                    <figure
                      className="rp-photo-card"
                      data-role={role}
                      key={slide.id || `${slide.src}-${index}`}
                      aria-hidden={role === 'active' ? undefined : 'true'}
                    >
                      <img
                        src={slide.src}
                        srcSet={slide.srcSet}
                        sizes="(max-width: 760px) 90vw, 380px"
                        alt={role === 'active' ? slide.alt : ''}
                        loading={index === 0 ? 'eager' : 'lazy'}
                        decoding="async"
                        onError={onImageError}
                        style={{ objectPosition: `${slide.focalPointX ?? 50}% ${slide.focalPointY ?? 30}%` }}
                      />
                    </figure>
                  )
                })}
                <div className="rp-photo-caption">
                  <Heart size={14} fill="currentColor" aria-hidden="true" />
                  {slideCaption}
                </div>
              </div>

              <div className="rp-float-mark rp-float-mark--one" aria-hidden="true"><Heart size={18} fill="currentColor" /></div>
              <div className="rp-float-mark rp-float-mark--two" aria-hidden="true"><ShieldCheck size={18} /></div>
              <div className="rp-float-mark rp-float-mark--three" aria-hidden="true"><Sparkles size={18} /></div>

              <div className="rp-slide-controls" aria-label="Hero photo controls">
                <button type="button" className="rp-slide-btn" onClick={() => goToSlide(activeIndex - 1)} aria-label="Previous photo">
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                {heroSlides.map((slide, index) => (
                  <button
                    type="button"
                    key={`dot-${slide.id || index}`}
                    className={`rp-slide-dot${index === activeIndex ? ' is-active' : ''}`}
                    onClick={() => goToSlide(index)}
                    aria-label={`Show photo ${index + 1}`}
                    aria-current={index === activeIndex ? 'true' : undefined}
                  />
                ))}
                <button
                  type="button"
                  className="rp-slide-btn"
                  onClick={() => setPaused((value) => !value)}
                  aria-label={paused ? 'Resume slideshow' : 'Pause slideshow'}
                >
                  {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
                </button>
                <button type="button" className="rp-slide-btn" onClick={() => goToSlide(activeIndex + 1)} aria-label="Next photo">
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          <CurveDivider fill="#ffffff" stroke="rgba(216,15,69,0.18)" />
        </section>

        <section id="features" className="rp-section rp-section--soft" aria-labelledby="rp-features-title">
          <div className="rp-container">
            <div className="rp-section-head rp-section-head--center" data-animate="fade-up">
              <div className="rp-kicker">Made for real connection</div>
              <h2 id="rp-features-title" className="rp-section-title">
                Thoughtful tools for <em>meaningful connection.</em>
              </h2>
              <p className="rp-section-lead">
                Every feature has one job: help the right people find each other, feel respected, and build something that lasts.
              </p>
            </div>
            <div className="rp-feature-grid" data-animate-stagger data-stagger-step="90">
              {FEATURES.map(({ Icon, title, text, image, imageAlt }) => (
                <Link className={`rp-feature-card${image ? ' rp-feature-card--visual' : ''}`} to="/features" key={title} data-tilt>
                  <span className="rp-feature-icon"><Icon size={22} aria-hidden="true" /></span>
                  {image && (
                    <div className="rp-feature-image">
                      <img src={image} alt={imageAlt} loading="lazy" decoding="async" onError={onImageError} />
                    </div>
                  )}
                  <h3>{title}</h3>
                  <p>{text}</p>
                </Link>
              ))}
            </div>
            <Link to="/how-it-works" className="rp-preview-link" data-animate="fade-up">
              See how it works
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section id="about" className="rp-section rp-about" aria-labelledby="rp-about-title">
          <div className="rp-container rp-about-grid">
            <div className="rp-about-visual" data-animate="fade-up" data-tilt>
              <div className="rp-about-photo rp-about-photo--main rp-mask">
                <img src={STORY_IMAGES.embrace} alt="Two friends embracing warmly" loading="lazy" decoding="async" onError={onImageError} />
              </div>
              <div className="rp-about-photo rp-about-photo--small rp-mask">
                <img src={STORY_IMAGES.together} alt="People enjoying time together" loading="lazy" decoding="async" onError={onImageError} />
              </div>
              <div className="rp-about-badge">
                <Heart size={18} fill="currentColor" aria-hidden="true" />
                <div>
                  <strong>Real people</strong>
                  <span>Not profiles to scroll past</span>
                </div>
              </div>
            </div>
            <div className="rp-about-copy" data-animate="fade-up" data-delay="80">
              <div className="rp-kicker">Feel understood</div>
              <h2 id="rp-about-title" className="rp-section-title">
                Discover people who <em>understand you.</em>
              </h2>
              <p className="rp-section-lead">
                Meet people whose interests, values, and experiences bring you closer.
              </p>
              <Link to="/about" className="rp-btn rp-btn--light">
                Our story
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="rp-section rp-section--soft" aria-labelledby="rp-steps-title">
          <div className="rp-container">
            <div className="rp-section-head rp-section-head--center" data-animate="fade-up">
              <div className="rp-kicker">A simpler way in</div>
              <h2 id="rp-steps-title" className="rp-section-title">
                Every connection <em>has a beginning.</em>
              </h2>
              <p className="rp-section-lead">
                Start with a conversation, share an experience, and let something meaningful grow.
              </p>
            </div>
            <div className="rp-steps" data-animate-stagger data-stagger-step="80">
              {STEPS.map(({ Icon, num, title, text }) => (
                <div className="rp-step-card" key={num} data-tilt>
                  <span className="rp-step-num">{num}</span>
                  <span className="rp-step-icon"><Icon size={22} aria-hidden="true" /></span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              ))}
              <span className="rp-step-line" aria-hidden="true" />
            </div>
          </div>
        </section>

        <section id="experiences" className="rp-section rp-gallery-section" aria-labelledby="rp-experiences-title">
          <div className="rp-container">
            <div className="rp-section-head" data-animate="fade-up">
              <div className="rp-kicker">Shared experiences</div>
              <h2 id="rp-experiences-title" className="rp-section-title">
                More than <em>meeting people.</em>
              </h2>
              <p className="rp-section-lead">
                Discover opportunities to connect, share moments, and create meaningful experiences.
              </p>
            </div>
            <div className="rp-gallery" data-animate-stagger data-stagger-step="90">
              {GALLERY.map(({ image, alt, title, text, className }) => (
                <Link className={`rp-gallery-card ${className}`} to="/experiences/browse" key={title} data-tilt>
                  <img src={image} alt={alt} loading="lazy" decoding="async" onError={onImageError} />
                  <span className="rp-gallery-caption">
                    <strong>{title}</strong>
                    <span>{text}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section id="community" className="rp-community" aria-labelledby="rp-community-title">
          <div className="rp-container rp-community-grid">
            <div data-animate="fade-up">
              <div className="rp-kicker">A place to belong</div>
              <h2 id="rp-community-title" className="rp-section-title">
                Be yourself. <em>Belong naturally.</em>
              </h2>
              <p className="rp-section-lead">
                Find a welcoming space where you can express yourself and build genuine connections.
              </p>
              <div className="rp-hero-proof">
                <span className="rp-proof-chip"><Check size={14} aria-hidden="true" /> Verified profiles</span>
                <span className="rp-proof-chip"><Users size={14} aria-hidden="true" /> Real community</span>
              </div>
              <Link to="/community" className="rp-btn rp-btn--red">
                Meet the community
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="rp-community-photos" data-animate-stagger data-stagger-step="90">
              <div className="rp-community-photo rp-community-photo--one" data-tilt>
                <img src={STORY_IMAGES.group} alt="A group of friends together" loading="lazy" decoding="async" onError={onImageError} />
              </div>
              <div className="rp-community-photo rp-community-photo--two" data-tilt>
                <img src={STORY_IMAGES.walk} alt="People walking together outdoors" loading="lazy" decoding="async" onError={onImageError} />
              </div>
              <div className="rp-community-mark">
                <Heart size={24} fill="currentColor" aria-hidden="true" />
              </div>
            </div>
          </div>
        </section>

        <section className="rp-final-cta" aria-labelledby="rp-final-title">
          <div className="rp-container">
            <div className="rp-final-card" data-animate="zoom-in" data-tilt>
              <div>
                <h2 id="rp-final-title">Your road to <em>belonging</em> starts here.</h2>
                <p>Start with one honest hello. Stay for the people who make you feel at home.</p>
              </div>
              <button type="button" className="rp-btn rp-btn--red" onClick={openDiscover}>
                Discover People
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <PremiumLandingFooter onJoin={openDiscover} settings={settings} />
      {authPrompt}
    </div>
  )
}
