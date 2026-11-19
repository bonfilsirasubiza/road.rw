import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Globe2, Heart, ShieldCheck, Sparkles, UserCheck } from 'lucide-react'
import {
  CurveDivider,
  PUBLIC_IMAGES,
  PublicShell,
  onImageError,
  usePublicCta,
  useScrollParallax,
} from '../../components/public/publicPageFx'

const STORY = [
  {
    kicker: 'Why ROAD.rw exists',
    title: 'Meeting someone should feel human.',
    text: 'ROAD.rw began with a simple idea: connection should feel honest, intentional and safe. We are building a place where values, everyday life and real intent come before quick judgments.',
    image: PUBLIC_IMAGES.welcome,
    alt: 'Friends sharing a warm, relaxed moment outdoors',
  },
  {
    kicker: 'The problem we address',
    title: 'Discovery should not reduce people to a first impression.',
    text: 'Too many platforms reward speed over understanding. ROAD.rw gives people room to say what they are looking for, discover shared ground and approach each other with clarity.',
    image: PUBLIC_IMAGES.coffee,
    alt: 'Two people having a thoughtful conversation over coffee',
  },
  {
    kicker: 'Our vision',
    title: 'A warmer way to meet, near and far.',
    text: 'We imagine a platform where people across Rwanda and beyond can find friendship, companionship or love without losing the human part of the experience.',
    image: PUBLIC_IMAGES.city,
    alt: 'People meeting and talking together in a bright city',
  },
  {
    kicker: 'Our mission',
    title: 'Make meaningful introductions easier.',
    text: 'Our mission is to help people connect with purpose. Profiles explain who someone is, compatibility shows what may align, and introductions give both people a respectful way to begin.',
    image: PUBLIC_IMAGES.together,
    alt: 'Two people walking together in warm evening light',
  },
  {
    kicker: 'Our approach',
    title: 'Trust, clarity and community in one place.',
    text: 'Verification, conversation gates, reporting tools and community experiences work together. The goal is not more noise. It is a better chance of finding someone worth knowing.',
    image: PUBLIC_IMAGES.embrace,
    alt: 'Two people sharing a caring embrace',
  },
]

const VALUES = [
  {
    Icon: UserCheck,
    title: 'Consent first',
    text: 'An introduction is a request, never an unsolicited message. The first hello should feel welcome.',
  },
  {
    Icon: ShieldCheck,
    title: 'Safety by design',
    text: 'Verified profiles, clear reporting and human moderation are part of the foundation.',
  },
  {
    Icon: Globe2,
    title: 'Local to global',
    text: 'From Kigali to Brussels, meet people where life actually happens.',
  },
]

export default function AboutStory() {
  const stageRef = useRef(null)
  const { requireAuth } = usePublicCta()
  useScrollParallax(stageRef)

  return (
    <PublicShell pageClass="abt-page" title="About">
      <section className="abt-opening">
        <div className="public-container">
          <div className="abt-opening-grid">
            <div className="abt-opening-copy" data-animate="fade-right">
              <div className="public-eyebrow"><Heart size={13} aria-hidden="true" /> Our story</div>
              <h1 className="public-title abt-title">
                Every meaningful connection has a <em>beginning.</em>
              </h1>
              <p className="public-lead">
                ROAD.rw is a place to meet people with honesty and intention. We bring profiles, shared interests and a safer introduction experience together so connection can grow at a human pace.
              </p>
              <Link to="/how-it-works" className="public-btn public-btn--ghost">
                See how ROAD.rw works
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

            <aside className="abt-opening-aside" data-animate="fade-left">
              <div className="abt-aside-note">
                <Sparkles size={16} aria-hidden="true" />
                <span>Built around real intent, not performance.</span>
              </div>
              <div className="abt-aside-image">
                <img src={PUBLIC_IMAGES.portrait} alt="A person smiling in natural light" loading="eager" onError={onImageError} />
              </div>
              <div className="abt-aside-caption">A more considered way to begin.</div>
            </aside>
          </div>

          <div className="abt-opening-stage" ref={stageRef} data-animate="zoom-in">
            <div className="abt-stage-main public-mask">
              <img src={PUBLIC_IMAGES.cover} alt="A cinematic view of people sharing time together" loading="eager" onError={onImageError} />
            </div>
            <div className="abt-stage-detail public-mask">
              <img src={PUBLIC_IMAGES.table} alt="A warm shared table with people connecting" loading="lazy" onError={onImageError} />
            </div>
            <div className="abt-stage-badge">
              <ShieldCheck size={18} aria-hidden="true" />
              <span>Trust is part of the journey</span>
            </div>
            <svg className="abt-stage-line" viewBox="0 0 1200 520" preserveAspectRatio="none" aria-hidden="true">
              <path d="M20 470 C300 510, 780 420, 1180 40" />
            </svg>
          </div>
        </div>
        <CurveDivider fill="#ffffff" stroke="rgba(216,15,69,0.16)" />
      </section>

      <section className="public-section abt-story" aria-labelledby="abt-story-title">
        <div className="public-container">
          <header className="public-section-head" data-animate="fade-up">
            <div className="public-eyebrow">The ROAD.rw story</div>
            <h2 id="abt-story-title" className="public-section-title">
              A brand built around <em>understanding.</em>
            </h2>
            <p className="public-lead">
              Not a list of invented milestones. Just the beliefs and choices that shape how ROAD.rw works today.
            </p>
          </header>

          <div className="abt-timeline">
            {STORY.map((item, index) => (
              <article
                className={`abt-story-row${index % 2 ? ' is-flipped' : ''}`}
                key={item.kicker}
                data-animate={index % 2 ? 'fade-left' : 'fade-right'}
              >
                <div className="abt-story-media public-mask">
                  <img src={item.image} alt={item.alt} loading="lazy" onError={onImageError} />
                </div>
                <div className="abt-story-copy">
                  <span className="abt-story-index">0{index + 1}</span>
                  <div className="public-eyebrow">{item.kicker}</div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="public-section public-section--warm abt-values" aria-labelledby="abt-values-title">
        <div className="public-container">
          <header className="public-section-head public-section-head--center" data-animate="fade-up">
            <div className="public-eyebrow">What shapes us</div>
            <h2 id="abt-values-title" className="public-section-title">
              Three beliefs behind <em>every choice.</em>
            </h2>
          </header>

          <div className="abt-values-layout">
            <article className="abt-value-feature" data-animate="zoom-in">
              <UserCheck size={34} aria-hidden="true" />
              <span className="abt-value-label">01 / Consent</span>
              <h3>{VALUES[0].title}</h3>
              <p>{VALUES[0].text}</p>
            </article>

            <div className="abt-value-stack">
              {VALUES.slice(1).map(({ Icon, title, text }, index) => (
                <article className={`abt-value-note${index ? ' abt-value-note--red' : ''}`} key={title} data-animate="fade-up">
                  <Icon size={22} aria-hidden="true" />
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </article>
              ))}
            </div>

            <article className="abt-promise" data-animate="fade-up">
              <div>
                <div className="public-eyebrow">Our promise</div>
                <h3>No ads disguised as people. Ever.</h3>
                <p>Sponsored content is always labelled and kept apart from profiles. Your conversations are not for sale.</p>
              </div>
              <ul>
                {['Clear labels on promoted content', 'No hidden paywalls on replies', 'Privacy controls you can use'].map((item) => (
                  <li key={item}><Check size={15} aria-hidden="true" /> {item}</li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      <section className="abt-final" aria-labelledby="abt-final-title">
        <div className="public-container">
          <div className="abt-final-inner" data-animate="fade-up">
            <div className="abt-final-mark" aria-hidden="true"><Heart size={28} fill="currentColor" /></div>
            <h2 id="abt-final-title" className="public-section-title">
              Meaningful connections start with <em>understanding.</em>
            </h2>
            <p className="public-lead">
              Learn how the journey works, or take the first step and discover people who are looking for the same kind of connection.
            </p>
            <div className="public-actions">
              <button type="button" className="public-btn public-btn--red" onClick={() => requireAuth('/discover')}>
                Discover People
                <ArrowRight size={16} aria-hidden="true" />
              </button>
              <Link to="/how-it-works" className="public-btn public-btn--ghost">
                Explore ROAD.rw
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  )
}
