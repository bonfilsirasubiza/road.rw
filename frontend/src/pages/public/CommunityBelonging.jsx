import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarHeart,
  HeartHandshake,
  MapPin,
  MessageCircleHeart,
  Sparkles,
  UsersRound,
} from 'lucide-react'
import {
  PUBLIC_IMAGES,
  PublicShell,
  onImageError,
  usePublicCta,
} from '../../components/public/publicPageFx'

const MOMENTS = [
  { image: PUBLIC_IMAGES.meal, label: 'A shared table', caption: 'Conversation over a meal' },
  { image: PUBLIC_IMAGES.walk, label: 'A group walk', caption: 'Time outdoors together' },
  { image: PUBLIC_IMAGES.event, label: 'A local celebration', caption: 'Culture in the room' },
  { image: PUBLIC_IMAGES.coffee, label: 'A quiet coffee', caption: 'Space to really talk' },
]

const INTERESTS = ['Travel', 'Coffee', 'Music', 'Wellness', 'Culture', 'Books', 'Food', 'Walking']

export default function CommunityBelonging() {
  const [slide, setSlide] = useState(0)
  const [paused, setPaused] = useState(false)
  const { requireAuth } = usePublicCta()

  useEffect(() => {
    if (paused || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const timer = window.setInterval(() => setSlide((current) => (current + 1) % MOMENTS.length), 6000)
    return () => window.clearInterval(timer)
  }, [paused])

  return (
    <PublicShell pageClass="cm-page" title="Community">
      <section className="cm-opening">
        <div className="cm-opening-photo">
          <img src={PUBLIC_IMAGES.group} alt="People sharing time together" loading="eager" onError={onImageError} />
        </div>
        <div className="cm-opening-overlay" />
        <div className="public-container cm-opening-inner">
          <div className="cm-opening-copy" data-animate="fade-up">
            <div className="public-eyebrow public-eyebrow--light"><UsersRound size={13} aria-hidden="true" /> Community</div>
            <h1 className="public-title">
              Connection grows when people come <em>together.</em>
            </h1>
            <p className="public-lead">
              ROAD.rw is not only about meeting one person. It is about shared interests, real moments and a community where belonging has room to grow.
            </p>
            <button type="button" className="public-btn public-btn--light" onClick={() => requireAuth('/communities')}>
              Join the community
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
          <div className="cm-opening-mark" aria-hidden="true"><HeartHandshake size={34} /></div>
        </div>
      </section>

      <section className="public-section cm-intro" aria-labelledby="cm-intro-title">
        <div className="public-container">
          <div className="cm-intro-grid">
            <header data-animate="fade-right">
              <div className="public-eyebrow">More than a match</div>
              <h2 id="cm-intro-title" className="public-section-title">
                Belonging begins with <em>shared ground.</em>
              </h2>
            </header>
            <div className="cm-intro-copy" data-animate="fade-left">
              <p className="public-lead">Common interests make introductions feel less like a leap and more like a conversation already waiting to happen.</p>
              <p>Community experiences give that conversation somewhere to go. You can connect over food, travel, culture, wellness or simply a good walk through the city.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="public-section cm-interests" aria-labelledby="cm-interests-title">
        <div className="public-container">
          <div className="cm-interests-layout">
            <div className="cm-interests-media" data-animate="fade-right">
              <div className="cm-interest-main public-mask"><img src={PUBLIC_IMAGES.table} alt="People sharing a table" onError={onImageError} /></div>
              <div className="cm-interest-side public-mask"><img src={PUBLIC_IMAGES.friends} alt="Friends spending time together" onError={onImageError} /></div>
              <div className="cm-interest-pin"><MapPin size={14} aria-hidden="true" /> Meet around what you love</div>
            </div>
            <div className="cm-interests-copy" data-animate="fade-left">
              <div className="public-eyebrow">A shared interests</div>
              <h2 id="cm-interests-title" className="public-section-title">
                Find your people through the <em>things you love.</em>
              </h2>
              <p>Interests are a softer, more human way into connection. They give everyone something real to talk about before the conversation gets personal.</p>
              <div className="cm-interest-chips" aria-hidden="true">
                {INTERESTS.map((item, index) => <span key={item} className={`cm-chip cm-chip--${(index % 4) + 1}`}>{item}</span>)}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="public-section public-section--warm cm-moments" aria-labelledby="cm-moments-title">
        <div className="public-container">
          <header className="public-section-head" data-animate="fade-up">
            <div className="public-eyebrow">B real human moments</div>
            <h2 id="cm-moments-title" className="public-section-title">
              The best connections are <em>lived, not curated.</em>
            </h2>
          </header>

          <div
            className="cm-slideshow"
            data-animate="zoom-in"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocusCapture={() => setPaused(true)}
            onBlurCapture={() => setPaused(false)}
          >
            <div className="cm-slide public-mask" key={MOMENTS[slide].image}>
              <img src={MOMENTS[slide].image} alt={MOMENTS[slide].label} onError={onImageError} />
            </div>
            <div className="cm-slide-caption">
              <span>0{slide + 1} / 0{MOMENTS.length}</span>
              <div><strong>{MOMENTS[slide].label}</strong><small>{MOMENTS[slide].caption}</small></div>
            </div>
            <div className="cm-slide-dots" aria-label="Community moments slideshow">
              {MOMENTS.map((moment, index) => (
                <button
                  type="button"
                  key={moment.label}
                  className={index === slide ? 'is-active' : ''}
                  onClick={() => setSlide(index)}
                  aria-label={`Show ${moment.label}`}
                  aria-current={index === slide ? 'true' : undefined}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="public-section cm-experiences" aria-labelledby="cm-experiences-title">
        <div className="public-container">
          <div className="cm-experiences-layout">
            <div className="cm-experiences-copy" data-animate="fade-right">
              <div className="public-eyebrow">C shared experiences</div>
              <h2 id="cm-experiences-title" className="public-section-title">
                Make room for moments that feel <em>unforced.</em>
              </h2>
              <p>Shared experiences take the pressure off a first meeting. There is something to notice, something to talk about and something to remember afterwards.</p>
              <div className="cm-experience-tags">
                <span><CalendarHeart size={14} aria-hidden="true" /> Local activities</span>
                <span><Sparkles size={14} aria-hidden="true" /> Culture &amp; wellness</span>
                <span><MessageCircleHeart size={14} aria-hidden="true" /> Conversation time</span>
              </div>
              <button type="button" className="public-btn public-btn--ghost" onClick={() => requireAuth('/communities')}>
                Explore community
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="cm-experiences-gallery" data-animate="fade-left">
              <div className="cm-gallery-one public-mask"><img src={PUBLIC_IMAGES.event} alt="A local event" onError={onImageError} /></div>
              <div className="cm-gallery-two public-mask"><img src={PUBLIC_IMAGES.meal} alt="A shared meal" onError={onImageError} /></div>
              <div className="cm-gallery-three public-mask"><img src={PUBLIC_IMAGES.sunset} alt="People together at sunset" onError={onImageError} /></div>
            </div>
          </div>
        </div>
      </section>

      <section className="cm-belong" aria-labelledby="cm-belong-title">
        <div className="cm-belong-photo public-mask">
          <img src={PUBLIC_IMAGES.cover} alt="People enjoying time together" onError={onImageError} />
        </div>
        <div className="cm-belong-overlay" />
        <div className="public-container cm-belong-inner" data-animate="fade-up">
          <div className="public-eyebrow public-eyebrow--light">D building belonging</div>
          <h2 id="cm-belong-title" className="public-section-title">
            A community feels right when you can be <em>yourself.</em>
          </h2>
          <p>ROAD.rw is built around respect, clear intentions and the freedom to connect at your own pace.</p>
        </div>
      </section>

      <section className="cm-final" aria-labelledby="cm-final-title">
        <div className="public-container">
          <div className="cm-final-inner" data-animate="zoom-in">
            <UsersRound size={30} aria-hidden="true" />
            <h2 id="cm-final-title" className="public-section-title">
              Find your place in the <em>community.</em>
            </h2>
            <p className="public-lead">Start with shared interests, join a conversation and let belonging grow from there.</p>
            <div className="public-actions">
              <button type="button" className="public-btn public-btn--red" onClick={() => requireAuth('/communities')}>
                Join the community
                <ArrowRight size={16} aria-hidden="true" />
              </button>
              <Link to="/how-it-works" className="public-btn public-btn--ghost">
                See how it works
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  )
}
