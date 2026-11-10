import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { useDark } from './landing/SectionShell'

export function FacebookIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.23.2 2.23.2v2.45h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12Z" />
    </svg>
  )
}

export function InstagramIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" {...props}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function XIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.09 4.13H5.12l11.96 15.64Z" />
    </svg>
  )
}

export function YoutubeIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  )
}

export function LinkedInIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm7 0h3.83v1.64h.05c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1V21h-4v-5.6c0-1.34-.02-3.06-1.87-3.06-1.87 0-2.15 1.46-2.15 2.96V21h-4V9Z" />
    </svg>
  )
}

// Custom Logo Icon matching your image
function FooterLogo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <svg viewBox="0 0 48 48" className="h-8 w-8 sm:h-9 sm:w-9" fill="none" aria-hidden="true">
        <path
          d="M24 3.5C15.4 3.5 8.5 10.4 8.5 19c0 11.2 15.5 25.5 15.5 25.5S39.5 30.2 39.5 19C39.5 10.4 32.6 3.5 24 3.5Z"
          fill="#ED174C"
        />
        <path
          d="M24 28s-8-5.1-8-10.7a4.9 4.9 0 0 1 8-3.8 4.9 4.9 0 0 1 8 3.8C32 22.9 24 28 24 28Z"
          fill="white"
        />
      </svg>
      <span className="font-sans text-[20px] sm:text-[22px] font-extrabold leading-none tracking-[-1px] text-[#111B38]">
        ROAD<span className="text-[#ED174C]">.rw</span>
      </span>
    </Link>
  )
}

const FOOTER_LINKS = [
  {
    label: 'Explore',
    links: [
      { label: 'Find a Connection', to: '/discover' },
      { label: 'Our Story', to: '/about' },
      { label: 'Stories', to: '/moments' },
    ],
  },
  {
    label: 'Support',
    links: [
      { label: 'Help Center', to: '/safety-center' },
      { label: 'Safety', to: '/safety-center' },
      { label: 'Contact Us', to: '/contact' },
    ],
  },
  {
    label: 'Legal',
    links: [
      { label: 'Terms of Service', to: '/terms' },
      { label: 'Privacy Policy', to: '/privacy' },
      { label: 'Community Guidelines', to: '/guidelines' },
    ],
  },
]

const SOCIAL_KEYS = [
  { Icon: FacebookIcon, label: 'Facebook', fallback: 'https://facebook.com/roadnet', key: 'social.facebookUrl' },
  { Icon: InstagramIcon, label: 'Instagram', fallback: 'https://instagram.com/roadnet', key: 'social.instagramUrl' },
  { Icon: XIcon, label: 'X (Twitter)', fallback: 'https://x.com/roadnet', key: 'social.xUrl' },
  { Icon: YoutubeIcon, label: 'YouTube', fallback: 'https://youtube.com/roadnet', key: 'social.youtubeUrl' },
  { Icon: LinkedInIcon, label: 'LinkedIn', fallback: 'https://linkedin.com/company/roadnet', key: 'social.linkedinUrl' },
]

export default function SiteFooter({ landing = false }) {
  const d = useDark()
  const brandName = 'ROAD.rw'
  const currentYear = new Date().getFullYear()

  return (
    <footer
      className={`relative mt-auto w-full overflow-hidden border-t ${
        landing
          ? 'border-white/50 bg-white'
          : `border-slate-100 ${d ? 'bg-[#0B1120] text-white' : 'bg-white text-slate-900'}`
      }`}
      data-animate="fade-up"
    >
      {/* MASSIVE SIDE SPACING MAINTAINED */}
      <div className="mx-auto w-full max-w-[1700px] px-16 py-12 sm:px-24 lg:px-40 lg:py-16">
        
        <div className="flex flex-col gap-12 lg:flex-row lg:items-start lg:justify-between">
          
          {/* Left Side: Logo and Tagline */}
          <div className="flex-shrink-0 lg:w-1/4">
            <FooterLogo />
            <p className={`mt-4 text-[15px] font-medium ${d ? 'text-slate-400' : 'text-slate-500'}`}>
              Real People. Meaningful Connections.
            </p>
          </div>

          {/* Right Side: Links & Socials */}
          <div className="flex flex-col gap-12 md:flex-row md:items-start md:gap-20 lg:w-3/4 lg:justify-end lg:gap-24">
            
            {/* Link Columns */}
            <div className="grid grid-cols-2 gap-x-12 gap-y-10 sm:grid-cols-3 md:gap-x-16 lg:gap-x-24">
              {FOOTER_LINKS.map((group) => (
                <div key={group.label}>
                  <h4 className={`mb-5 text-[15px] font-bold ${d ? 'text-white' : 'text-slate-900'}`}>
                    {group.label}
                  </h4>
                  <ul className="space-y-3">
                    {group.links.map(({ label, to, href }) => (
                      <li key={label}>
                        {href ? (
                          <a href={href} className={`text-[15px] transition hover:text-primary ${d ? 'text-slate-400' : 'text-slate-500'}`}>
                            {label}
                          </a>
                        ) : (
                          <Link to={to} className={`text-[15px] transition hover:text-primary ${d ? 'text-slate-400' : 'text-slate-500'}`}>
                            {label}
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Social Icons */}
            <div className="flex items-start md:pt-1">
              <div className="flex flex-nowrap items-center gap-3">
                {SOCIAL_KEYS.map(({ Icon, label, href }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition ${
                      d
                        ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-primary'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* Bottom Bar */}
        <div className={`mt-16 flex flex-col items-center justify-between border-t pt-8 sm:flex-row ${
          d ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'
        }`}>
          <p className="text-[15px]">
            Â© {currentYear} {brandName}. All rights reserved.
          </p>
          <div className="mt-4 flex items-center gap-3 text-[15px] sm:mt-0">
            <span>Connect</span>
            <span className="text-slate-300">Â·</span>
            <span>Belong</span>
            <span className="text-slate-300">Â·</span>
            <span>Thrive</span>
            <Heart className="ml-1 h-5 w-5 text-primary" fill="currentColor" />
          </div>
        </div>

      </div>
    </footer>
  )
}
