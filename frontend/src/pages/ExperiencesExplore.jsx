import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CalendarHeart,
  Clock,
  Compass,
  Heart,
  HeartHandshake,
  MapPin,
  MessageCircleHeart,
  Mountain,
  Palette,
  Play,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
} from 'lucide-react'
import {
  CurveDivider,
  PUBLIC_IMAGES,
  PublicShell,
  onImageError,
  usePublicCta,
  useScrollParallax,
} from '../components/public/publicPageFx'
import { useRef } from 'react'

const FEATURED_EXPERIENCES = [
  { id: 1, cat: 'Travel', title: 'Mountain Getaway', location: 'Kigali, Rwanda', duration: '2 Days - 1 Night', price: '120,000 FRW', image: PUBLIC_IMAGES.nature },
  { id: 2, cat: 'Wellness', title: 'Couple Wellness Spa', location: 'Kigali, Rwanda', duration: '2 Hours', price: '80,000 FRW', image: PUBLIC_IMAGES.couple },
  { id: 3, cat: 'Events', title: 'Cultural Festival', location: 'Kigali, Rwanda', duration: '1 Day', price: '45,000 FRW', image: PUBLIC_IMAGES.event },
]

const POPULAR_CATEGORIES = [
  { id: 1, key: 'Travel', label: 'Travel', Icon: Mountain },
  { id: 2, key: 'Wellness', label: 'Wellness', Icon: Heart },
  { id: 3, key: 'Events', label: 'Events', Icon: Ticket },
  { id: 4, key: 'Cultural', label: 'Cultural Experiences', Icon: Palette },
  { id: 5, key: 'Shared', label: 'Shared Activities', Icon: Users },
]

const MODES = [
  {
    key: 'discover',
    label: 'Discover',
    Icon: Compass,
    eyebrow: 'Discover',
    headline: 'Meet people through the things you love.',
    text: 'Start with shared ground. Interests, values and where you are give every introduction a more natural beginning.',
    note: 'People over first impressions',
    image: PUBLIC_IMAGES.friends,
  },
  {
    key: 'connect',
    label: 'Connect',
    Icon: HeartHandshake,
    eyebrow: 'Connect',
    headline: 'Turn a hello into a real conversation.',
    text: 'Introductions are a respectful request to connect. Verification gates help keep the first steps calm and safer.',
    note: 'Consent-first hellos',
    image: PUBLIC_IMAGES.embrace,
  },
  {
    key: 'share',
    label: 'Share',
    Icon: MessageCircleHeart,
    eyebrow: 'Share',
    headline: 'Talk about what actually matters.',
    text: 'Profiles make room for intent, everyday life and the details that help two people understand each other.',
    note: 'Context, not a perfect score',
    image: PUBLIC_IMAGES.coffee,
  },
  {
    key: 'community',
    label: 'Community',
    Icon: CalendarHeart,
    eyebrow: 'Community',
    headline: 'Let connection grow in shared moments.',
    text: 'Community experiences give people something to enjoy together, with no pressure to perform or impress.',
    note: 'Room to belong',
    image: PUBLIC_IMAGES.group,
  },
]

const STORY = [
  {
    kicker: 'Shared interests',
    title: 'A natural way to begin.',
    text: 'The easiest conversations often start with something both people already love. ROAD.rw surfaces those threads without reducing anyone to a single detail.',
    image: PUBLIC_IMAGES.table,
    alt: 'People sharing a meal and conversation',
  },
  {
    kicker: 'Clear compatibility context',
    title: 'Understand before you say hello.',
    text: 'See values, interests, intent and location as a breakdown, not a verdict. You decide what feels worth exploring.',
    image: PUBLIC_IMAGES.together,
    alt: 'Two people walking and talking together',
  },
  {
    kicker: 'Respectful introductions',
    title: 'The first step belongs to both people.',
    text: 'An introduction is a request, never an unsolicited message. Verification gates shape safer first conversations.',
    image: PUBLIC_IMAGES.city,
    alt: 'People meeting in a bright urban setting',
  },
]

function scrollToId(id) {
  const node = document.getElementById(id)
  if (node) node.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function ExperiencesExplore() {
  const navigate = useNavigate()
  const { requireAuth } = usePublicCta()
  const stageRef = useRef(null)
  const [mode, setMode] = useState('discover')
  const [cat, setCat] = useState(null)
  const [saved, setSaved] = useState(() => new Set())
  useScrollParallax(stageRef)

  const activeMode = MODES.find((item) => item.key === mode) || MODES[0]
  const visible = (cat ? FEATURED_EXPERIENCES.filter((item) => item.cat === cat) : FEATURED_EXPERIENCES).slice(0, 3)
  const onBook = () => navigate('/register')

  const toggleSaved = (id) => {
    setSaved((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const showAll = () => {
    setCat(null)
    scrollToId('featured')
  }

  return (
    <PublicShell pageClass="exp-page" title="Experience">
      <section className="exp-opening">
        <div className="public-container">
          <div className="exp-opening-grid">
            <div className="exp-opening-copy" data-animate="fade-right">
              <div className="public-eyebrow"><Sparkles size={13} aria-hidden="true" /> Experience ROAD.rw</div>
              <h1 className="public-title">
                Explore a world of <em>meaningful possibilities.</em>
              </h1>
              <p className="public-lead">
                From the first spark of shared interest to a real-world moment together, ROAD.rw makes room for connection that feels natural, considered and memorable.
              </p>
              <div className="public-actions">
                <button type="button" className="public-btn public-btn--red" onClick={() => scrollToId('featured')}>
                  Explore Now
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
                <button type="button" className="public-btn public-btn--ghost" onClick={() => scrollToId('exp-explorer')}>
                  <Play size={14} fill="currentColor" aria-hidden="true" />
                  See how it works
                </button>
              </div>
              <ul className="exp-trust-list" aria-label="Experience principles">
                {[
                  { Icon: ShieldCheck, label: 'Safer first steps' },
                  { Icon: Compass, label: 'Shared context' },
                  { Icon: CalendarHeart, label: 'Room to belong' },
                ].map(({ Icon, label }) => (
                  <li key={label}><Icon size={18} aria-hidden="true" /> {label}</li>
                ))}
              </ul>
            </div>

            <div className="exp-stage" ref={stageRef} data-animate="zoom-in">
              <div className="exp-stage-glow" aria-hidden="true" />
              <div className="exp-stage-card exp-stage-card--back" data-tilt="7">
                <img src={PUBLIC_IMAGES.cover} alt="People sharing time together" loading="eager" onError={onImageError} />
              </div>
              <div className="exp-stage-card exp-stage-card--mid" data-tilt="7">
                <img src={PUBLIC_IMAGES.coffee} alt="A thoughtful conversation over coffee" loading="eager" onError={onImageError} />
              </div>
              <div className="exp-stage-card exp-stage-card--front" data-tilt="7">
                <img src={PUBLIC_IMAGES.group} alt="A shared community experience" loading="eager" onError={onImageError} />
                <span>Your next memory.</span>
              </div>
              <div className="exp-stage-chip exp-stage-chip--top"><MapPin size={14} aria-hidden="true" /> Kigali & beyond</div>
              <div className="exp-stage-chip exp-stage-chip--bottom"><Heart size={14} fill="currentColor" aria-hidden="true" /> Shared moments</div>
            </div>
          </div>
        </div>
        <CurveDivider fill="#fff8f7" stroke="rgba(216,15,69,0.16)" />
      </section>

      <section id="exp-explorer" className="public-section exp-explorer" aria-labelledby="exp-explorer-title">
        <div className="public-container">
          <header className="public-section-head public-section-head--center" data-animate="fade-up">
            <div className="public-eyebrow">Choose a direction</div>
            <h2 id="exp-explorer-title" className="public-section-title">
              What kind of connection are you <em>looking for?</em>
            </h2>
            <p className="public-lead">Select an experience to change the story and the visual in front of you.</p>
          </header>

          <div className="exp-mode-tabs" role="tablist" aria-label="Experience categories" data-animate="fade-up">
            {MODES.map(({ key, label, Icon }) => (
              <button
                type="button"
                role="tab"
                aria-selected={mode === key}
                key={key}
                className={`exp-mode-tab${mode === key ? ' is-active' : ''}`}
                onClick={() => setMode(key)}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="exp-mode-stage" key={activeMode.key} data-animate="fade-up">
            <div className="exp-mode-copy">
              <div className="public-eyebrow">{activeMode.eyebrow}</div>
              <h3>{activeMode.headline}</h3>
              <p>{activeMode.text}</p>
              <div className="exp-mode-note"><activeMode.Icon size={15} aria-hidden="true" /> {activeMode.note}</div>
            </div>
            <div className="exp-mode-visual public-mask">
              <img src={activeMode.image} alt={activeMode.headline} onError={onImageError} />
              <div className="exp-mode-caption">ROAD.rw experience direction</div>
            </div>
          </div>
        </div>
      </section>

      <section className="public-section exp-showcase" aria-labelledby="exp-showcase-title">
        <div className="public-container">
          <header className="public-section-head" data-animate="fade-up">
            <div className="public-eyebrow">Experience ROAD.rw</div>
            <h2 id="exp-showcase-title" className="public-section-title">
              More than a profile. A <em>way to meet.</em>
            </h2>
          </header>

          <div className="exp-panels">
            <article className="exp-panel exp-panel--people" data-animate="zoom-in">
              <div className="exp-panel-media public-mask">
                <img src={PUBLIC_IMAGES.welcome} alt="People meeting in a relaxed setting" onError={onImageError} />
              </div>
              <div className="exp-panel-copy">
                <Users size={20} aria-hidden="true" />
                <h3>Discover people</h3>
                <p>Browse with context and find people whose interests and intent feel aligned with yours.</p>
              </div>
            </article>

            <article className="exp-panel exp-panel--interests" data-animate="fade-right">
              <div className="exp-panel-copy">
                <Sparkles size={20} aria-hidden="true" />
                <h3>Shared interests</h3>
                <p>Start from the things that make everyday life feel like you.</p>
              </div>
              <div className="exp-interest-cloud" aria-hidden="true">
                {['Travel', 'Coffee', 'Music', 'Wellness', 'Culture', 'Books', 'Walking', 'Food'].map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            </article>

            <article className="exp-panel exp-panel--compat" data-animate="fade-left">
              <div className="exp-panel-copy">
                <Compass size={20} aria-hidden="true" />
                <h3>Clear compatibility</h3>
                <p>Values, interests, intent and location, shown as context rather than a ranking.</p>
              </div>
              <div className="exp-compat-lines" aria-hidden="true">
                {['Values', 'Interests', 'Intent', 'Location'].map((item, index) => (
                  <div key={item}><span>{item}</span><i style={{ width: `${70 - index * 9}%` }} /></div>
                ))}
              </div>
            </article>

            <article className="exp-panel exp-panel--conversation" data-animate="zoom-in">
              <div className="exp-conversation" aria-hidden="true">
                <div className="exp-bubble exp-bubble--one">A thoughtful hello.</div>
                <div className="exp-bubble exp-bubble--two">A real conversation.</div>
                <div className="exp-bubble exp-bubble--three">Room to reply in your own time.</div>
              </div>
              <div className="exp-panel-copy">
                <MessageCircleHeart size={20} aria-hidden="true" />
                <h3>Conversation with care</h3>
                <p>Introductions begin respectfully, and verification gates protect first conversations.</p>
              </div>
            </article>

            <article className="exp-panel exp-panel--moments" data-animate="fade-up">
              <div className="exp-panel-copy">
                <CalendarHeart size={20} aria-hidden="true" />
                <h3>Community moments</h3>
                <p>Shared experiences let connection grow around something real.</p>
              </div>
              <div className="exp-moment-grid">
                {[PUBLIC_IMAGES.meal, PUBLIC_IMAGES.walk, PUBLIC_IMAGES.event].map((image, index) => (
                  <div className={`exp-moment exp-moment--${index + 1} public-mask`} key={image}>
                    <img src={image} alt="Community moment" onError={onImageError} />
                  </div>
                ))}
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="public-section public-section--warm exp-story" aria-labelledby="exp-story-title">
        <div className="public-container">
          <header className="public-section-head public-section-head--center" data-animate="fade-up">
            <div className="public-eyebrow">The experience, in detail</div>
            <h2 id="exp-story-title" className="public-section-title">
              From interest to <em>intention.</em>
            </h2>
          </header>
          <div className="exp-story-rows">
            {STORY.map((item, index) => (
              <article className={`exp-story-row${index % 2 ? ' is-flipped' : ''}`} key={item.kicker} data-animate={index % 2 ? 'fade-left' : 'fade-right'}>
                <div className="exp-story-media public-mask"><img src={item.image} alt={item.alt} onError={onImageError} /></div>
                <div className="exp-story-copy">
                  <span>0{index + 1}</span>
                  <div className="public-eyebrow">{item.kicker}</div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="featured" className="public-section exp-featured" aria-labelledby="exp-featured-title">
        <div className="public-container">
          <header className="public-section-head public-section-head--center" data-animate="fade-up">
            <div className="public-eyebrow">Sample listings</div>
            <h2 id="exp-featured-title" className="public-section-title">
              Find your next <em>memory.</em>
            </h2>
            <p className="public-lead">Choose a category to filter the sample experiences below.</p>
          </header>

          <div className="exp-category-tabs" data-animate="fade-up" aria-label="Featured experience filters">
            {POPULAR_CATEGORIES.map(({ id, key, label, Icon }) => (
              <button
                type="button"
                key={id}
                aria-pressed={cat === key}
                className={`exp-category-tab${cat === key ? ' is-active' : ''}`}
                onClick={() => {
                  setCat(cat === key ? null : key)
                  scrollToId('featured')
                }}
              >
                <Icon size={16} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          <button type="button" className="exp-view-all" onClick={showAll}>
            {cat ? `Showing ${cat} — view all experiences` : 'View all experiences'}
            <ArrowRight size={14} aria-hidden="true" />
          </button>

          {visible.length === 0 ? (
            <div className="exp-empty" data-animate="fade-up">
              <p>No sample experiences in this category yet.</p>
              <button type="button" className="public-btn public-btn--ghost" onClick={() => setCat(null)}>Show all experiences</button>
            </div>
          ) : (
            <div className="exp-experience-grid">
              {visible.map((item) => {
                const isSaved = saved.has(item.id)
                return (
                  <article className="exp-experience-card" key={item.id} data-tilt="6" data-animate="zoom-in">
                    <div className="exp-experience-media public-mask">
                      <img src={item.image} alt={item.title} loading="lazy" onError={onImageError} />
                      <span>Sample listing</span>
                      <button
                        type="button"
                        className={`exp-save${isSaved ? ' is-saved' : ''}`}
                        onClick={() => toggleSaved(item.id)}
                        aria-pressed={isSaved}
                        aria-label={isSaved ? `Remove ${item.title} from saved` : `Save ${item.title}`}
                      >
                        <Heart size={17} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="exp-experience-body">
                      <h3>{item.title}</h3>
                      <div className="exp-experience-meta">
                        <span><MapPin size={14} aria-hidden="true" /> {item.location}</span>
                        <span><Clock size={14} aria-hidden="true" /> {item.duration}</span>
                      </div>
                      <div className="exp-experience-foot">
                        <div><small>Starting from</small><strong>{item.price}</strong></div>
                        <button type="button" className="public-btn public-btn--red" onClick={onBook}>Book now</button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </section>

      <section className="exp-final" aria-labelledby="exp-final-title">
        <div className="public-container">
          <div className="exp-final-inner" data-animate="zoom-in">
            <div className="exp-final-copy">
              <div className="public-eyebrow">Start somewhere real</div>
              <h2 id="exp-final-title" className="public-section-title">
                There's more to discover. Start exploring.
              </h2>
              <p className="public-lead">Meet people with context, begin with respect and build toward something worth remembering.</p>
              <div className="public-actions">
                <button type="button" className="public-btn public-btn--red" onClick={() => scrollToId('exp-explorer')}>
                  Explore experiences
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
                <button type="button" className="public-btn public-btn--ghost" onClick={() => requireAuth('/experiences')}>
                  Browse live experiences
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="exp-final-photo public-mask">
              <img src={PUBLIC_IMAGES.sunset} alt="Two people looking toward a warm horizon" onError={onImageError} />
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  )
}
