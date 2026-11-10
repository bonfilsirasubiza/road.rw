
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, X, ArrowRight, Heart } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'Features', to: '/features' },
  { label: 'Experiences', to: '/experiences/browse' },
  { label: 'Safety', to: '/safety-center' },
  { label: 'Community', to: '/community' },
]

const NAVBAR_HEIGHT = 82

function RoadMark({ className = 'h-11 w-11' }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="road-pin-gradient"
          x1="10"
          y1="4"
          x2="38"
          y2="44"
        >
          <stop offset="0%" stopColor="#FF315B" />
          <stop offset="100%" stopColor="#D6003D" />
        </linearGradient>
      </defs>

      <path
        d="M24 3.5C15.4 3.5 8.5 10.4 8.5 19c0 11.2 15.5 25.5 15.5 25.5S39.5 30.2 39.5 19C39.5 10.4 32.6 3.5 24 3.5Z"
        fill="url(#road-pin-gradient)"
      />

      <path
        d="M24 28s-8-5.1-8-10.7a4.9 4.9 0 0 1 8-3.8 4.9 4.9 0 0 1 8 3.8C32 22.9 24 28 24 28Z"
        fill="white"
      />
    </svg>
  )
}

function isActiveLink(pathname, target) {
  if (target === '/') {
    return pathname === '/'
  }

  return pathname === target || pathname.startsWith(`${target}/`)
}

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const location = useLocation()
  const { user } = useAuth()

  // Close mobile menu whenever the route changes.
  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  // Lock background scrolling while mobile navigation is open.
  useEffect(() => {
    if (!mobileMenuOpen) return

    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [mobileMenuOpen])

  const closeMobileMenu = () => {
    setMobileMenuOpen(false)
  }

  return (
    <>
      {/* =========================================
          PERMANENT FIXED MAIN NAVBAR
          NEVER HIDE OR MOVE ON SCROLL
      ========================================= */}

      <header
        id="road-main-navbar"
        className="
          fixed
          inset-x-0
          top-0
          z-[9999]
          h-[82px]
          w-full
          border-b
          border-slate-200/60
          bg-white/85
          shadow-[0_10px_40px_-10px_rgba(0,0,0,0.06)]
          backdrop-blur-md
          font-sans
        "
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          width: '100%',
          height: `${NAVBAR_HEIGHT}px`,
          zIndex: 9999,
          transform: 'none',
          transition: 'none',
          visibility: 'visible',
        }}
      >
        <div
          className="
            mx-auto
            flex
            h-full
            max-w-[1440px]
            items-center
            justify-between
            px-5
            sm:px-8
            lg:px-11
          "
        >
          {/* BRAND LOGO */}

          <Link
            to="/"
            onClick={closeMobileMenu}
            aria-label="ROAD.rw Home"
            className="group flex shrink-0 items-center gap-2.5 font-sans"
          >
            <RoadMark className="h-11 w-11 transition-transform duration-300 group-hover:-translate-y-0.5" />

            <span className="text-[27px] font-extrabold leading-none tracking-[-1.5px] text-[#111B38]">
              ROAD<span className="text-[#ED174C]">.rw</span>
            </span>
          </Link>

          {/* DESKTOP NAVIGATION */}

          <nav
            className="hidden flex-1 items-center justify-center font-sans lg:flex"
            aria-label="Main navigation"
          >
            <ul className="flex items-center gap-7 font-sans xl:gap-9 2xl:gap-11">
              {NAV_LINKS.map((link) => {
                const active = isActiveLink(
                  location.pathname,
                  link.to
                )

                return (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      aria-current={active ? 'page' : undefined}
                      className={`
                        group
                        relative
                        inline-flex
                        h-12
                        items-center
                        whitespace-nowrap
                        font-sans
                        text-[13px]
                        font-medium
                        tracking-[-0.2px]
                        transition-colors
                        duration-300
                        xl:text-[13.5px]
                        ${
                          active
                            ? 'text-[#ED174C]'
                            : 'text-[#111B38] hover:text-[#ED174C]'
                        }
                      `}
                    >
                      {link.label}

                      <span
                        className={`
                          absolute
                          bottom-[5px]
                          left-0
                          h-[2px]
                          w-full
                          origin-center
                          rounded-full
                          bg-[#ED174C]
                          transition-transform
                          duration-300
                          ease-out
                          ${
                            active
                              ? 'scale-x-100'
                              : 'scale-x-0 group-hover:scale-x-100'
                          }
                        `}
                      />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          {/* DESKTOP AUTHENTICATION ACTIONS */}

          <div className="hidden shrink-0 items-center gap-5 font-sans lg:flex">
            {user ? (
              <Link
                to="/discover"
                className="
                  group
                  inline-flex
                  items-center
                  gap-2
                  rounded-full
                  bg-gradient-to-r
                  from-[#F01750]
                  to-[#D6003D]
                  px-6
                  py-3
                  text-[13px]
                  font-bold
                  text-white
                  shadow-[0_5px_16px_rgba(237,23,76,0.20)]
                  transition-all
                  duration-300
                  hover:-translate-y-0.5
                  hover:shadow-[0_8px_22px_rgba(237,23,76,0.30)]
                "
              >
                Dashboard

                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="
                    px-2
                    py-3
                    text-[13px]
                    font-semibold
                    text-[#17213D]
                    transition-colors
                    hover:text-[#ED174C]
                  "
                >
                  Sign In
                </Link>

                <Link
                  to="/register"
                  className="
                    group
                    inline-flex
                    items-center
                    gap-2.5
                    rounded-full
                    bg-gradient-to-r
                    from-[#F01750]
                    to-[#D6003D]
                    px-6
                    py-3
                    text-[13px]
                    font-bold
                    text-white
                    shadow-[0_5px_16px_rgba(237,23,76,0.20)]
                    transition-all
                    duration-300
                    hover:-translate-y-0.5
                    hover:shadow-[0_9px_24px_rgba(237,23,76,0.32)]
                  "
                >
                  Join the Community

                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </>
            )}
          </div>

          {/* MOBILE MENU BUTTON */}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="
              flex
              h-10
              w-10
              items-center
              justify-center
              rounded-full
              border
              border-[#FCE0E7]
              bg-[#FFF5F7]
              text-[#E50946]
              transition-all
              duration-200
              hover:bg-[#FFE7ED]
              lg:hidden
            "
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="road-mobile-navigation"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </header>

      {/* =========================================
          MOBILE NAVIGATION OVERLAY
      ========================================= */}

      <div
        id="road-mobile-navigation"
        className={`
          fixed
          inset-0
          z-[10000]
          bg-white
          font-sans
          transition-all
          duration-300
          lg:hidden
          ${
            mobileMenuOpen
              ? 'visible translate-y-0 opacity-100'
              : 'invisible pointer-events-none -translate-y-3 opacity-0'
          }
        `}
        aria-hidden={!mobileMenuOpen}
      >
        <div className="flex h-full flex-col overflow-y-auto px-6 pb-8 pt-5 font-sans">
          {/* MOBILE BRAND */}

          <div className="flex items-center justify-between border-b border-slate-100 pb-5">
            <Link
              to="/"
              onClick={closeMobileMenu}
              className="flex items-center gap-2"
            >
              <RoadMark className="h-10 w-10" />

              <span className="text-[25px] font-extrabold leading-none tracking-[-1.2px] text-[#111B38]">
                ROAD<span className="text-[#ED174C]">.rw</span>
              </span>
            </Link>

            <button
              type="button"
              onClick={closeMobileMenu}
              aria-label="Close navigation"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFF0F4] text-[#ED174C]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* MOBILE LINKS */}

          <nav
            className="flex flex-1 flex-col gap-2 py-8"
            aria-label="Mobile navigation"
          >
            {NAV_LINKS.map((link, index) => {
              const active = isActiveLink(
                location.pathname,
                link.to
              )

              return (
                <Link
                  key={link.to}
                  to={link.to}
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  onClick={closeMobileMenu}
                  aria-current={active ? 'page' : undefined}
                  className={`
                    group
                    flex
                    items-center
                    justify-between
                    rounded-xl
                    px-5
                    py-[17px]
                    text-[15px]
                    font-medium
                    tracking-[-0.2px]
                    transition-all
                    duration-300
                    ${
                      active
                        ? 'bg-[#FFF1F4] text-[#ED174C]'
                        : 'text-[#17213D] hover:bg-[#FFF7F8] hover:text-[#ED174C]'
                    }
                  `}
                  style={{
                    animation: mobileMenuOpen
                      ? `roadMobileEntry .35s ease ${index * 45}ms both`
                      : 'none',
                  }}
                >
                  <span>{link.label}</span>

                  {active && (
                    <Heart className="h-[17px] w-[17px] fill-[#ED174C] text-[#ED174C]" />
                  )}
                </Link>
              )
            })}
          </nav>

          {/* MOBILE AUTHENTICATION ACTIONS */}

          <div className="flex flex-col gap-3 border-t border-slate-100 pt-6">
            {user ? (
              <Link
                to="/discover"
                onClick={closeMobileMenu}
                tabIndex={mobileMenuOpen ? 0 : -1}
                className="
                  flex
                  items-center
                  justify-center
                  gap-2
                  rounded-full
                  bg-gradient-to-r
                  from-[#F01750]
                  to-[#D6003D]
                  px-6
                  py-4
                  text-sm
                  font-bold
                  text-white
                  shadow-lg
                  shadow-[#ED174C]/20
                "
              >
                Go to Dashboard

                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={closeMobileMenu}
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  className="
                    flex
                    items-center
                    justify-center
                    rounded-full
                    border
                    border-[#F4C6D2]
                    px-6
                    py-4
                    text-sm
                    font-bold
                    text-[#ED174C]
                    transition-colors
                    hover:bg-[#FFF5F7]
                  "
                >
                  Sign In
                </Link>

                <Link
                  to="/register"
                  onClick={closeMobileMenu}
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  className="
                    flex
                    items-center
                    justify-center
                    gap-2
                    rounded-full
                    bg-gradient-to-r
                    from-[#F01750]
                    to-[#D6003D]
                    px-6
                    py-4
                    text-sm
                    font-bold
                    text-white
                    shadow-lg
                    shadow-[#ED174C]/20
                  "
                >
                  Join the Community

                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>

          <p className="mt-6 text-center text-xs font-medium tracking-[0.1px] text-slate-400">
            Real People. Meaningful Connections.
          </p>
        </div>
      </div>

      {/* MOBILE MENU ANIMATION */}

      <style>{`
        @keyframes roadMobileEntry {
          from {
            opacity: 0;
            transform: translateY(8px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </>
  )
}
