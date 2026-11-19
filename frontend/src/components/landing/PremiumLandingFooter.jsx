import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import {
  FacebookIcon,
  InstagramIcon,
  LinkedInIcon,
  XIcon,
  YoutubeIcon,
} from '../Footer'

const COLUMNS = [
  {
    title: 'Explore',
    links: [
      { label: 'Find a Connection', to: '/discover', protected: true },
      { label: 'Our Story', to: '/about' },
      { label: 'How It Works', to: '/how-it-works' },
      { label: 'Features', to: '/features' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Safety Center', to: '/safety-center' },
      { label: 'Help Center', to: '/support/help' },
      { label: 'Community Guidelines', to: '/community' },
    ],
  },
  {
    title: 'Discover',
    links: [
      { label: 'Shared Experiences', to: '/experiences/browse' },
      { label: 'Communities', to: '/community' },
      { label: 'Our Story', to: '/about' },
    ],
  },
]

const SOCIALS = [
  { Icon: FacebookIcon, label: 'Facebook', key: 'social.facebookUrl', fallback: 'https://facebook.com/roadnet' },
  { Icon: InstagramIcon, label: 'Instagram', key: 'social.instagramUrl', fallback: 'https://instagram.com/roadnet' },
  { Icon: XIcon, label: 'X', key: 'social.xUrl', fallback: 'https://x.com/roadnet' },
  { Icon: YoutubeIcon, label: 'YouTube', key: 'social.youtubeUrl', fallback: 'https://youtube.com/roadnet' },
  { Icon: LinkedInIcon, label: 'LinkedIn', key: 'social.linkedinUrl', fallback: 'https://linkedin.com/company/roadnet' },
]

export default function PremiumLandingFooter({ onJoin, settings }) {
  const year = new Date().getFullYear()

  return (
    <footer className="rp-footer" aria-labelledby="rp-footer-title">
      <div className="rp-container">
        <div className="rp-footer-grid">
          <div className="rp-footer-intro" data-animate="fade-up">
            <h2 id="rp-footer-title" className="rp-brand-word">ROAD<span>.rw</span></h2>
            <p>Real people. Meaningful connections. A warmer way to meet, built around who you are and what you are looking for.</p>
            <div className="rp-footer-tagline">
              <Heart size={15} fill="currentColor" aria-hidden="true" />
              Connect · Belong · Thrive
            </div>
          </div>

          <div className="rp-footer-columns" data-animate-stagger data-stagger-step="80">
            {COLUMNS.map((column) => (
              <div className="rp-footer-col" key={column.title}>
                <h3>{column.title}</h3>
                <ul>
                  {column.links.map((link) => (
                    <li key={link.label}>
                      {link.protected ? (
                        <button type="button" onClick={onJoin}>{link.label}</button>
                      ) : (
                        <Link to={link.to}>{link.label}</Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="rp-footer-bottom">
          <span>© {year} ROAD.rw. All rights reserved.</span>
          <div className="rp-socials" aria-label="Social media">
            {SOCIALS.map(({ Icon, label, key, fallback }) => (
              <a
                key={label}
                href={settings?.[key] || fallback}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
              >
                <Icon size={16} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
