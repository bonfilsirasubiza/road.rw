import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  ChevronDown,
  Eye,
  LockKeyhole,
  MessageCircleHeart,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import {
  CurveDivider,
  PUBLIC_IMAGES,
  PublicShell,
  onImageError,
  usePublicCta,
} from '../../components/public/publicPageFx'

const GUIDES = [
  {
    Icon: Sparkles,
    title: 'Respectful interactions',
    summary: 'Start with care and give people room to respond.',
    body: 'An introduction is a request to connect, not an unsolicited message. Treat the person on the other side as a real person: be clear, be kind and accept a no with grace.',
    points: ['Ask before moving into a deeper conversation', 'Respect boundaries and response times', 'Keep the tone human, not transactional'],
  },
  {
    Icon: LockKeyhole,
    title: 'Protecting personal information',
    summary: 'Choose what you share, and when.',
    body: 'Share only the details that feel right at the time. Privacy and visibility controls help you decide what appears on your profile and how you are found.',
    points: ['Review profile visibility settings', 'Be cautious with addresses and financial details', 'Use the block tool when a boundary is crossed'],
  },
  {
    Icon: UserCheck,
    title: 'Verification and first conversations',
    summary: 'Safer beginnings are built into the experience.',
    body: 'ROAD.rw supports email and phone verification, plus identity and selfie verification with a trust score. First messaging and media-sending are gated by verification requirements.',
    points: ['Email and phone verification', 'Identity and selfie verification', 'Verification gates on first messages and media'],
  },
  {
    Icon: Eye,
    title: 'Recognising suspicious behaviour',
    summary: 'Notice the signals that something feels off.',
    body: 'Be cautious of pressure, inconsistent identity details, requests to move off-platform immediately or any request for money. Trust your instinct and use the available reporting tools.',
    points: ['Pressure to reply or meet immediately', 'Stories that keep changing', 'Requests for money or private documents'],
  },
  {
    Icon: MessageCircleHeart,
    title: 'Block and report',
    summary: 'Clear tools when something is not right.',
    body: 'Block and report flows are available to members and providers. Reports go into an admin abuse queue, with spot-check tooling to review concerns.',
    points: ['Block directly from the interaction', 'Report behaviour with context', 'Reports reviewed through the abuse queue'],
  },
  {
    Icon: ShieldCheck,
    title: 'Community and moderation',
    summary: 'Ongoing care beyond individual reports.',
    body: 'Media moderation, compliance and privacy administration are part of the admin console. These tools support a community where respect is the standard.',
    points: ['Media moderation', 'Compliance administration', 'Privacy administration'],
  },
]

export default function SafetyTrust() {
  const [open, setOpen] = useState(() => new Set([0]))
  const { requireAuth } = usePublicCta()

  const toggle = (index) => {
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  return (
    <PublicShell pageClass="sf-page" title="Safety">
      <section className="sf-opening">
        <div className="public-container">
          <div className="sf-opening-grid">
            <div className="sf-opening-copy" data-animate="fade-right">
              <div className="public-eyebrow"><ShieldCheck size={13} aria-hidden="true" /> Trust, safety and privacy</div>
              <h1 className="public-title">
                Your connections deserve <em>care and respect.</em>
              </h1>
              <p className="public-lead">
                ROAD.rw is built for responsible interactions. Verification, clear reporting and privacy controls shape the experience, while good judgement still matters on both sides.
              </p>
              <div className="public-actions">
                <button type="button" className="public-btn public-btn--red" onClick={() => requireAuth('/safety/report')}>
                  Report a concern
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
                <Link to="/safety-center" className="public-btn public-btn--ghost">
                  Safety resources
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
            <div className="sf-opening-photo public-mask" data-animate="fade-left">
              <img src={PUBLIC_IMAGES.walk} alt="Two people walking with space and ease" loading="eager" onError={onImageError} />
              <span>Care is part of the journey.</span>
            </div>
          </div>
        </div>
        <CurveDivider fill="#ffffff" stroke="rgba(216,15,69,0.16)" />
      </section>

      <section className="public-section sf-guide" aria-labelledby="sf-guide-title">
        <div className="public-container">
          <header className="public-section-head public-section-head--center" data-animate="fade-up">
            <div className="public-eyebrow">Practical guidance</div>
            <h2 id="sf-guide-title" className="public-section-title">
              Know what to expect, and what to <em>look out for.</em>
            </h2>
            <p className="public-lead">Open a section to read more. These guides describe how ROAD.rw works and how to look after yourself.</p>
          </header>

          <div className="sf-accordion">
            {GUIDES.map(({ Icon, title, summary, body, points }, index) => {
              const isOpen = open.has(index)
              return (
                <article className={`sf-accordion-item${isOpen ? ' is-open' : ''}`} key={title} data-animate="fade-up">
                  <button
                    type="button"
                    className="sf-accordion-trigger"
                    onClick={() => toggle(index)}
                    aria-expanded={isOpen}
                    aria-controls={`sf-panel-${index}`}
                  >
                    <span className="sf-accordion-icon"><Icon size={19} aria-hidden="true" /></span>
                    <span className="sf-accordion-title"><strong>{title}</strong><small>{summary}</small></span>
                    <ChevronDown size={19} aria-hidden="true" className="sf-accordion-chevron" />
                  </button>
                  <div className="sf-accordion-wrap" id={`sf-panel-${index}`} role="region" hidden={!isOpen}>
                    <div className="sf-accordion-body">
                      <p>{body}</p>
                      <ul>
                        {points.map((point) => <li key={point}><Check size={15} aria-hidden="true" /> {point}</li>)}
                      </ul>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="public-section public-section--warm sf-notes" aria-labelledby="sf-notes-title">
        <div className="public-container">
          <div className="sf-notes-grid">
            <div data-animate="fade-right">
              <div className="public-eyebrow">A shared responsibility</div>
              <h2 id="sf-notes-title" className="public-section-title">
                Safer connection is something we <em>build together.</em>
              </h2>
              <p className="public-lead">We provide the tools and review processes. You decide what feels right, what you share and when to step away.</p>
            </div>
            <div className="sf-note-cards" data-animate="fade-left">
              {[
                { label: 'Your pace', text: 'There is no rush to reply, meet or share more than you want to.' },
                { label: 'Your details', text: 'Keep private information private until trust has grown.' },
                { label: 'Your tools', text: 'Block, report and privacy controls are there when you need them.' },
              ].map(({ label, text }, index) => (
                <article className={`sf-note-card sf-note-card--${index + 1}`} key={label}>
                  <span>0{index + 1}</span>
                  <div><h3>{label}</h3><p>{text}</p></div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="sf-final" aria-labelledby="sf-final-title">
        <div className="public-container">
          <div className="sf-final-inner" data-animate="zoom-in">
            <ShieldCheck size={30} aria-hidden="true" />
            <h2 id="sf-final-title" className="public-section-title">
              Build connections with care, respect, and confidence.
            </h2>
            <p className="public-lead">Find support, review your privacy choices or reach the safety tools when you need them.</p>
            <div className="sf-final-links">
              <Link to="/support/help">Help Center <ArrowRight size={14} aria-hidden="true" /></Link>
              <button type="button" onClick={() => requireAuth('/settings')}>Privacy controls <ArrowRight size={14} aria-hidden="true" /></button>
              <button type="button" onClick={() => requireAuth('/safety/report')}>Report a concern <ArrowRight size={14} aria-hidden="true" /></button>
              <Link to="/safety-center">Safety resources <ArrowRight size={14} aria-hidden="true" /></Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  )
}
