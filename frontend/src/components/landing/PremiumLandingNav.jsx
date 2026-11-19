import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Menu, X } from 'lucide-react'

const LINKS = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'Experience', to: '/experiences/browse' },
  { label: 'Features', to: '/features' },
  { label: 'Safety', to: '/safety-center' },
  { label: 'Community', to: '/community' },
]

function currentLink(pathname) {
  let best = -1
  let bestLength = -1

  LINKS.forEach((link, index) => {
    if (link.to === '/') {
      if (pathname === '/' && bestLength < 1) {
        best = index
        bestLength = 1
      }
      return
    }

    const matches = pathname === link.to || pathname.startsWith(`${link.to}/`)
    if (matches && link.to.length > bestLength) {
      best = index
      bestLength = link.to.length
    }
  })

  return best
}

export default function PremiumLandingNav() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const activeIndex = currentLink(pathname)

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <>
      <header
        className="rp-nav"
        style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9000 }}
      >
        <div className="rp-container rp-nav-inner">
          <Link to="/" className="rp-brand" aria-label="ROAD.rw home">
            <svg viewBox="0 0 48 48" className="rp-brand-mark" fill="none" aria-hidden="true">
              <path
                d="M24 3.5C15.4 3.5 8.5 10.4 8.5 19c0 11.2 15.5 25.5 15.5 25.5S39.5 30.2 39.5 19C39.5 10.4 32.6 3.5 24 3.5Z"
                fill="#D80F45"
              />
              <path
                d="M24 28s-8-5.1-8-10.7a4.9 4.9 0 0 1 8-3.8 4.9 4.9 0 0 1 8 3.8C32 22.9 24 28 24 28Z"
                fill="white"
              />
            </svg>
            <span className="rp-brand-word">ROAD<span>.rw</span></span>
          </Link>

          <nav className="rp-nav-links" aria-label="Main navigation">
            {LINKS.map((link, index) => {
              const active = index === activeIndex
              return (
                <Link
                  key={link.label}
                  to={link.to}
                  className={`rp-nav-link${active ? ' is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>

          <div className="rp-nav-actions">
            <Link to="/login" className="rp-nav-login">Login</Link>
            <Link to="/register" className="rp-btn rp-btn--red" aria-label="Join ROAD.NET">
              <span>Join ROAD.NET</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <button
              type="button"
              className="rp-menu-btn"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-controls="rp-mobile-menu"
              aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      {open && (
        <nav id="rp-mobile-menu" className="rp-mobile-panel" aria-label="Mobile navigation">
          {LINKS.map((link, index) => {
            const active = index === activeIndex
            return (
              <Link
                key={link.label}
                to={link.to}
                className={`rp-mobile-link${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            )
          })}
          <div className="rp-mobile-actions">
            <Link to="/login" className="rp-btn rp-btn--light" onClick={() => setOpen(false)}>Login</Link>
            <Link to="/register" className="rp-btn rp-btn--red" onClick={() => setOpen(false)}>
              Join ROAD.NET
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </nav>
      )}
    </>
  )
}
