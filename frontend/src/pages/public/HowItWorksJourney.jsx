import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarHeart,
  Compass,
  HeartHandshake,
  LockKeyhole,
  MapPin,
  MessageCircleHeart,
  Sparkles,
  UserRound,
  UsersRound,
} from 'lucide-react'
import {
  CurveDivider,
  PUBLIC_IMAGES,
  PublicShell,
  onImageError,
  useActiveOnScroll,
  usePublicCta,
} from '../../components/public/publicPageFx'

const STEP_IDS = ['how-step-1', 'how-step-2', 'how-step-3', 'how-step-4', 'how-step-5']

const STEPS = [
  {
    id: STEP_IDS[0],
    number: '01',
    Icon: UserRound,
    eyebrow: 'Step one',
    title: 'Create a profile that feels like you.',
    text: 'Share what matters: your interests, what you are looking for and where life is happening. A clear profile helps the right people understand you sooner.',
    detail: 'Profiles are editable at any time.',
  },
  {
    id: STEP_IDS[1],
    number: '02',
    Icon: Compass,
    eyebrow: 'Step two',
    title: 'Discover people with intention.',
    text: 'Browse people and experiences, then narrow by what matters to you. Discovery is designed around real context, not just who happens to be closest.',
    detail: 'Search, filters and local suggestions.',
  },
  {
    id: STEP_IDS[2],
    number: '03',
    Icon: Sparkles,
    eyebrow: 'Step three',
    title: 'See compatibility clearly.',
    text: 'A clear breakdown of values, interests, intent and location helps you decide whether to say hello. It is context, not a verdict.',
    detail: 'No opaque ranking, no invented certainty.',
  },
  {
    id: STEP_IDS[3],
    number: '04',
    Icon: MessageCircleHeart,
    eyebrow: 'Step four',
    title: 'Start with an introduction.',
    text: 'An introduction is a request to connect, never an unsolicited message. Verification gates protect first conversations so every hello has a safer beginning.',
    detail: 'Conversation gates apply to first messages.',
  },
  {
    id: STEP_IDS[4],
    number: '05',
    Icon: HeartHandshake,
    eyebrow: 'Step five',
    title: 'Build connection over time.',
    text: 'Move from hello to conversation, shared experiences and community moments at your own pace. The best connections are allowed to grow.',
    detail: 'Community experiences keep the journey human.',
  },
]

function JourneyVisual({ active }) {
  if (active === 0) {
    return (
      <div className="how-visual-panel how-visual-profile" key="profile" data-animate="fade-up">
        <div className="how-visual-label">Sample profile</div>
        <div className="how-profile-card">
          <div className="how-profile-photo public-mask">
            <img src={PUBLIC_IMAGES.portrait} alt="Sample profile portrait" onError={onImageError} />
          </div>
          <div className="how-profile-info">
            <div className="how-profile-line" />
            <div className="how-profile-line how-profile-line--short" />
            <div className="how-profile-chips">
              <span><MapPin size={12} aria-hidden="true" /> Kigali</span>
              <span><UsersRound size={12} aria-hidden="true" /> Open to friendship</span>
            </div>
          </div>
        </div>
        <p>Profile preview · illustrative</p>
      </div>
    )
  }

  if (active === 1) {
    return (
      <div className="how-visual-panel how-visual-discover" key="discover" data-animate="fade-up">
        <div className="how-visual-label">Discovery view</div>
        <div className="how-discover-mosaic">
          {[PUBLIC_IMAGES.welcome, PUBLIC_IMAGES.coffee, PUBLIC_IMAGES.together, PUBLIC_IMAGES.friends].map((image, index) => (
            <div className={`how-discover-tile how-discover-tile--${index + 1} public-mask`} key={image}>
              <img src={image} alt="Discovery preview" onError={onImageError} />
            </div>
          ))}
          <div className="how-discover-chip"><Compass size={13} aria-hidden="true" /> Intent matters</div>
        </div>
        <p>Context before quick judgments</p>
      </div>
    )
  }

  if (active === 2) {
    return (
      <div className="how-visual-panel how-visual-compat" key="compat" data-animate="fade-up">
        <div className="how-visual-label">Compatibility context</div>
        <div className="how-compat-orbit">
          <div className="how-compat-core"><Sparkles size={22} aria-hidden="true" /><span>You</span></div>
          {['Values', 'Interests', 'Intent', 'Location'].map((label, index) => (
            <div className={`how-compat-node how-compat-node--${index + 1}`} key={label}>{label}</div>
          ))}
          <svg viewBox="0 0 320 260" preserveAspectRatio="none" aria-hidden="true">
            <path d="M160 130 L56 54 M160 130 L262 54 M160 130 L70 210 M160 130 L254 206" />
          </svg>
        </div>
        <div className="how-compat-bars">
          {['Values', 'Interests', 'Intent', 'Location'].map((label) => (
            <div key={label}><span>{label}</span><i /><span>Context</span></div>
          ))}
        </div>
      </div>
    )
  }

  if (active === 3) {
    return (
      <div className="how-visual-panel how-visual-intro" key="intro" data-animate="fade-up">
        <div className="how-visual-label">Introduction flow</div>
        <div className="how-intro-card">
          <div className="how-intro-avatars">
            <img src={PUBLIC_IMAGES.portrait} alt="Sample member" onError={onImageError} />
            <span><ArrowRight size={14} aria-hidden="true" /></span>
            <img src={PUBLIC_IMAGES.coffee} alt="Sample connection" onError={onImageError} />
          </div>
          <h4>Say hello with intention.</h4>
          <p>An introduction is a request, not a message.</p>
          <div className="how-intro-button">Request an introduction</div>
          <div className="how-intro-note"><LockKeyhole size={13} aria-hidden="true" /> Verification gates protect first conversations</div>
        </div>
      </div>
    )
  }

  return (
    <div className="how-visual-panel how-visual-moments" key="moments" data-animate="fade-up">
      <div className="how-visual-label">Community moments</div>
      <div className="how-moments-grid">
        <div className="how-moments-main public-mask">
          <img src={PUBLIC_IMAGES.group} alt="People sharing a community experience" onError={onImageError} />
        </div>
        <div className="how-moments-side">
          <div className="public-mask"><img src={PUBLIC_IMAGES.meal} alt="A shared meal" onError={onImageError} /></div>
          <div className="public-mask"><img src={PUBLIC_IMAGES.walk} alt="People walking together" onError={onImageError} /></div>
        </div>
      </div>
      <div className="how-moments-chip"><CalendarHeart size={13} aria-hidden="true" /> Sample experiences</div>
    </div>
  )
}

export default function HowItWorksJourney() {
  const [active, goTo] = useActiveOnScroll(STEP_IDS)
  const { requireAuth } = usePublicCta()

  return (
    <PublicShell pageClass="how-page" title="How It Works">
      <section className="how-opening">
        <div className="how-opening-rail" aria-hidden="true">
          {['Profile', 'Discover', 'Connect', 'Introduce', 'Belong'].map((label, index) => (
            <span key={label}>{String(index + 1).padStart(2, '0')} / {label}</span>
          ))}
        </div>
        <div className="public-container">
          <div className="how-opening-grid">
            <div className="how-opening-copy" data-animate="fade-right">
              <div className="public-eyebrow"><Compass size={13} aria-hidden="true" /> How it works</div>
              <h1 className="public-title">
                Simple steps. More <em>meaningful connections.</em>
              </h1>
              <p className="public-lead">
                ROAD.rw brings the journey into focus: know yourself, discover with context, say hello respectfully and let connection grow.
              </p>
              <button type="button" className="public-btn public-btn--red" onClick={() => goTo(0)}>
                Start the journey
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="how-opening-diagram" data-animate="fade-left" aria-hidden="true">
              {STEP_IDS.map((id, index) => (
                <button
                  type="button"
                  key={id}
                  className={`how-diagram-node how-diagram-node--${index + 1}${active === index ? ' is-active' : ''}`}
                  onClick={() => goTo(index)}
                  tabIndex={-1}
                >
                  <span>{String(index + 1).padStart(2, '0')}</span>
                </button>
              ))}
              <svg viewBox="0 0 520 420" preserveAspectRatio="none">
                <path d="M72 330 C160 330, 170 70, 250 70 C340 70, 360 330, 448 330" />
              </svg>
            </div>
          </div>
        </div>
        <CurveDivider fill="#fff8f7" stroke="rgba(216,15,69,0.16)" />
      </section>

      <section className="public-section how-journey" aria-labelledby="how-journey-title">
        <div className="public-container">
          <header className="public-section-head public-section-head--center" data-animate="fade-up">
            <div className="public-eyebrow">A clear path</div>
            <h2 id="how-journey-title" className="public-section-title">
              Five steps, one <em>human journey.</em>
            </h2>
          </header>

          <div className="how-journey-layout">
            <aside className="how-journey-sticky" aria-label="Journey progress">
              <div className="how-progress-rail">
                <div className="how-progress-fill" style={{ height: `${(active / (STEPS.length - 1)) * 100}%` }} />
                {STEPS.map((step, index) => (
                  <button
                    type="button"
                    key={step.id}
                    className={`how-progress-dot${active === index ? ' is-active' : ''}${active > index ? ' is-done' : ''}`}
                    onClick={() => goTo(index)}
                    aria-label={`Go to step ${step.number}: ${step.title}`}
                    aria-current={active === index ? 'step' : undefined}
                  >
                    <span>{step.number}</span>
                  </button>
                ))}
              </div>
              <div className="how-journey-visual"><JourneyVisual active={active} /></div>
            </aside>

            <div className="how-steps">
              {STEPS.map((step, index) => (
                <article
                  id={step.id}
                  key={step.id}
                  className={`how-step${active === index ? ' is-active' : ''}`}
                  data-animate="fade-up"
                >
                  <div className="how-step-top">
                    <span className="how-step-number">{step.number}</span>
                    <step.Icon size={22} aria-hidden="true" />
                  </div>
                  <div className="public-eyebrow">{step.eyebrow}</div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                  <div className="how-step-detail"><span className="how-step-dash" /> {step.detail}</div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="how-principles public-section" aria-labelledby="how-principles-title">
        <div className="public-container">
          <div className="how-principles-grid">
            <header data-animate="fade-right">
              <div className="public-eyebrow">The details matter</div>
              <h2 id="how-principles-title" className="public-section-title">
                Built to feel clear, not <em>complicated.</em>
              </h2>
            </header>
            <div className="how-principle-list" data-animate="fade-left">
              {[
                { Icon: LockKeyhole, title: 'Safer first steps', text: 'Verification gates and clear reporting tools shape the beginning.' },
                { Icon: Sparkles, title: 'Honest context', text: 'Compatibility is a breakdown, not a promise or a score to chase.' },
                { Icon: CalendarHeart, title: 'Room to grow', text: 'Conversations and shared experiences move at a pace that feels right.' },
              ].map(({ Icon, title, text }) => (
                <div className="how-principle" key={title}>
                  <Icon size={20} aria-hidden="true" />
                  <div><h3>{title}</h3><p>{text}</p></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="how-final" aria-labelledby="how-final-title">
        <div className="public-container">
          <div className="how-final-inner" data-animate="zoom-in">
            <div className="how-final-photo public-mask">
              <img src={PUBLIC_IMAGES.sunset} alt="Two people looking toward a warm horizon" onError={onImageError} />
            </div>
            <div className="how-final-copy">
              <div className="public-eyebrow">Start when you are ready</div>
              <h2 id="how-final-title" className="public-section-title">
                Your journey toward meaningful connections begins here.
              </h2>
              <p className="public-lead">
                Create your profile, explore at your own pace and begin with a respectful introduction.
              </p>
              <div className="public-actions">
                <Link to="/register" className="public-btn public-btn--red">
                  Create your profile
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <button type="button" className="public-btn public-btn--ghost" onClick={() => requireAuth('/discover')}>
                  Try discovery
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  )
}
