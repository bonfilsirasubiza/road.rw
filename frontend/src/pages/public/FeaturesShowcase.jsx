import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BellRing,
  CalendarHeart,
  Compass,
  LockKeyhole,
  MapPin,
  MessageCircleHeart,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserRound,
  UsersRound,
} from 'lucide-react'
import {
  CurveDivider,
  PUBLIC_IMAGES,
  PublicShell,
  onImageError,
  usePublicCta,
  useScrollParallax,
} from '../../components/public/publicPageFx'
import { useRef } from 'react'

const FEATURES = [
  {
    id: 'profiles',
    number: '01',
    Icon: UserRound,
    eyebrow: 'Profiles',
    title: 'Profiles that feel like you.',
    text: 'Share your interests, what you are looking for and where life is happening. Give people a real sense of who you are before a conversation begins.',
    detail: 'Editable at any time',
  },
  {
    id: 'discovery',
    number: '02',
    Icon: Compass,
    eyebrow: 'Discovery',
    title: 'Compatibility with useful context.',
    text: 'Discover people through values, interests, intent and location. The breakdown helps you decide whether to say hello without pretending to predict connection.',
    detail: 'Context, not a verdict',
  },
  {
    id: 'interests',
    number: '03',
    Icon: UsersRound,
    eyebrow: 'Shared ground',
    title: 'Interests and place, together.',
    text: 'Find people around shared activities and the city you actually live in. Local context makes a first hello feel less random.',
    detail: 'Kigali and beyond',
  },
  {
    id: 'conversation',
    number: '04',
    Icon: MessageCircleHeart,
    eyebrow: 'Conversation',
    title: 'A respectful way to begin.',
    text: 'Introductions are a request to connect, not an unsolicited message. Verification gates shape safer first conversations.',
    detail: 'Consent-first introductions',
  },
  {
    id: 'experiences',
    number: '05',
    Icon: CalendarHeart,
    eyebrow: 'Community',
    title: 'Experiences worth sharing.',
    text: 'Community experiences turn connection into something you can enjoy together, from shared meals to local activities.',
    detail: 'Real moments, low pressure',
  },
  {
    id: 'control',
    number: '06',
    Icon: SlidersHorizontal,
    eyebrow: 'Your control',
    title: 'Preferences that stay yours.',
    text: 'Account, notification, privacy and visibility controls help you decide what you share and how you use ROAD.rw.',
    detail: 'Settings you can use',
  },
]

function FeatureVisual({ id }) {
  if (id === 'profiles') {
    return (
      <div className="ft-visual ft-visual--profile" key={id} data-animate="fade-up">
        <div className="ft-profile-card">
          <div className="ft-profile-photo public-mask"><img src={PUBLIC_IMAGES.portrait} alt="Sample profile portrait" onError={onImageError} /></div>
          <div className="ft-profile-copy">
            <span className="ft-sample">Sample profile</span>
            <h4>Let the real details lead.</h4>
            <div className="ft-chips"><span><MapPin size={12} aria-hidden="true" /> Kigali</span><span><Sparkles size={12} aria-hidden="true" /> Open to connection</span></div>
          </div>
        </div>
      </div>
    )
  }

  if (id === 'discovery') {
    return (
      <div className="ft-visual ft-visual--discovery" key={id} data-animate="fade-up">
        <div className="ft-discovery-board">
          {[PUBLIC_IMAGES.welcome, PUBLIC_IMAGES.coffee, PUBLIC_IMAGES.together].map((image, index) => (
            <div className={`ft-discovery-photo public-mask ft-discovery-photo--${index + 1}`} key={image}><img src={image} alt="Discovery preview" onError={onImageError} /></div>
          ))}
          <div className="ft-discovery-facts">
            {['Values', 'Interests', 'Intent', 'Location'].map((label) => <span key={label}>{label}</span>)}
          </div>
        </div>
      </div>
    )
  }

  if (id === 'interests') {
    return (
      <div className="ft-visual ft-visual--interests" key={id} data-animate="fade-up">
        <div className="ft-interest-map">
          <div className="ft-interest-center"><MapPin size={20} aria-hidden="true" /><span>Your city</span></div>
          {['Coffee', 'Music', 'Walking', 'Culture', 'Food'].map((label, index) => (
            <span className={`ft-interest-node ft-interest-node--${index + 1}`} key={label}>{label}</span>
          ))}
          <svg viewBox="0 0 360 300" preserveAspectRatio="none" aria-hidden="true"><path d="M180 150 L58 62 M180 150 L300 62 M180 150 L64 246 M180 150 L298 238 M180 150 L180 34" /></svg>
        </div>
      </div>
    )
  }

  if (id === 'conversation') {
    return (
      <div className="ft-visual ft-visual--conversation" key={id} data-animate="fade-up">
        <div className="ft-message-card">
          <div className="ft-message-head"><LockKeyhole size={14} aria-hidden="true" /> Introduction request</div>
          <div className="ft-message-bubble">Would you like to connect?</div>
          <div className="ft-message-bubble ft-message-bubble--reply">Sample interface</div>
          <div className="ft-message-actions"><span>Respond</span><span>Decline</span></div>
          <p>Verification gates apply to first conversations.</p>
        </div>
      </div>
    )
  }

  if (id === 'experiences') {
    return (
      <div className="ft-visual ft-visual--experiences" key={id} data-animate="fade-up">
        <div className="ft-experience-collage">
          <div className="public-mask"><img src={PUBLIC_IMAGES.meal} alt="Shared meal" onError={onImageError} /></div>
          <div className="public-mask"><img src={PUBLIC_IMAGES.event} alt="Local event" onError={onImageError} /></div>
          <div className="public-mask"><img src={PUBLIC_IMAGES.walk} alt="Group walk" onError={onImageError} /></div>
          <span><CalendarHeart size={14} aria-hidden="true" /> Community moments</span>
        </div>
      </div>
    )
  }

  return (
    <div className="ft-visual ft-visual--control" key={id} data-animate="fade-up">
      <div className="ft-control-card">
        <div className="ft-control-head"><SlidersHorizontal size={15} aria-hidden="true" /> Privacy & visibility</div>
        {['Profile visibility', 'Notification preferences', 'Who can see your details'].map((label, index) => (
          <div className="ft-control-row" key={label}><span>{label}</span><i className={index === 1 ? 'is-on' : ''} /></div>
        ))}
        <p>Sample settings interface</p>
      </div>
    </div>
  )
}

export default function FeaturesShowcase() {
  const stageRef = useRef(null)
  const { requireAuth } = usePublicCta()
  useScrollParallax(stageRef)

  return (
    <PublicShell pageClass="ft-page" title="Features">
      <section className="ft-opening">
        <div className="public-container">
          <div className="ft-opening-grid">
            <div className="ft-opening-copy" data-animate="fade-right">
              <div className="public-eyebrow"><Sparkles size={13} aria-hidden="true" /> Features</div>
              <h1 className="public-title">
                Everything you need to meet with <em>intention.</em>
              </h1>
              <p className="public-lead">
                ROAD.rw brings profiles, discovery, introductions and community experiences into one calmer place. Each feature has a purpose: helping the right people understand each other.
              </p>
              <button type="button" className="public-btn public-btn--red" onClick={() => requireAuth('/discover')}>
                Explore the features
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="ft-opening-stack" ref={stageRef} data-animate="zoom-in">
              <div className="ft-opening-card ft-opening-card--one" data-tilt="6">
                <div className="public-mask"><img src={PUBLIC_IMAGES.friends} alt="People connecting" onError={onImageError} /></div>
                <span><UserRound size={13} aria-hidden="true" /> Profiles</span>
              </div>
              <div className="ft-opening-card ft-opening-card--two" data-tilt="6">
                <div className="public-mask"><img src={PUBLIC_IMAGES.coffee} alt="A thoughtful conversation" onError={onImageError} /></div>
                <span><Compass size={13} aria-hidden="true" /> Discovery</span>
              </div>
              <div className="ft-opening-card ft-opening-card--three" data-tilt="6">
                <ShieldCheck size={26} aria-hidden="true" />
                <span>Safer by design</span>
              </div>
            </div>
          </div>
        </div>
        <CurveDivider fill="#ffffff" stroke="rgba(216,15,69,0.16)" />
      </section>

      <section className="public-section ft-features" aria-labelledby="ft-features-title">
        <div className="public-container">
          <header className="public-section-head public-section-head--center" data-animate="fade-up">
            <div className="public-eyebrow">Inside ROAD.rw</div>
            <h2 id="ft-features-title" className="public-section-title">
              Thoughtful tools for <em>real connection.</em>
            </h2>
          </header>

          <div className="ft-feature-list">
            {FEATURES.map((feature, index) => (
              <article
                id={`feature-${feature.id}`}
                className={`ft-feature-row${index % 2 ? ' is-reversed' : ''}`}
                key={feature.id}
                data-animate={index % 2 ? 'fade-left' : 'fade-right'}
              >
                <div className="ft-feature-copy">
                  <div className="ft-feature-top"><span>{feature.number}</span><feature.Icon size={21} aria-hidden="true" /></div>
                  <div className="public-eyebrow">{feature.eyebrow}</div>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                  <div className="ft-feature-detail"><span /> {feature.detail}</div>
                  <Link to="/how-it-works" className="ft-inline-link">See how it works <ArrowRight size={14} aria-hidden="true" /></Link>
                </div>
                <FeatureVisual id={feature.id} />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="public-section public-section--warm ft-belong" aria-labelledby="ft-belong-title">
        <div className="public-container">
          <div className="ft-belong-grid">
            <header data-animate="fade-right">
              <div className="public-eyebrow">More than matching</div>
              <h2 id="ft-belong-title" className="public-section-title">
                A place to feel <em>at ease.</em>
              </h2>
              <p className="public-lead">Notifications, privacy controls and community tools help you stay in charge of the experience.</p>
            </header>
            <div className="ft-belong-points" data-animate="fade-left">
              {[
                { Icon: BellRing, title: 'Stay informed', text: 'Event notifications keep you close to what matters.' },
                { Icon: LockKeyhole, title: 'Stay in control', text: 'Privacy and visibility choices stay with you.' },
                { Icon: ShieldCheck, title: 'Stay safer', text: 'Block, report and verification tools support respectful use.' },
              ].map(({ Icon, title, text }) => (
                <div className="ft-belong-point" key={title}><Icon size={19} aria-hidden="true" /><div><h3>{title}</h3><p>{text}</p></div></div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="ft-final" aria-labelledby="ft-final-title">
        <div className="public-container">
          <div className="ft-final-inner" data-animate="zoom-in">
            <h2 id="ft-final-title" className="public-section-title">
              The features are here. The next step is <em>yours.</em>
            </h2>
            <p className="public-lead">Create your profile or explore how the journey works before you begin.</p>
            <div className="public-actions">
              <Link to="/register" className="public-btn public-btn--red">Create your profile <ArrowRight size={16} aria-hidden="true" /></Link>
              <Link to="/how-it-works" className="public-btn public-btn--ghost">How it works <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  )
}
