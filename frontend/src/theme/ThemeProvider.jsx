import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ThemeContext, themes } from './ThemeContext'
import { isPortalRoute } from '../config/portalRoutes'

const STORAGE_KEY = 'roadnet_theme'

/* The landing page now honours the visitor's theme choice like every other
   route. It used to be pinned light, which made the navbar toggle appear to do
   nothing on `/`. The light canvas is still the *default* on first visit (see
   initialTheme); it is simply no longer forced. */
const LIGHT_ONLY_PATHS = new Set()

function coerce(next) {
  return next === themes.dark ? themes.dark : themes.sunrise
}

function initialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === themes.dark || saved === themes.sunrise) return saved
  } catch {
    /* storage unavailable (private mode / blocked) — fall through to default */
  }
  // White is the default default for the public landing experience so the hero,
  // photos, and product messaging feel premium and bright on first visit.
  return themes.sunrise
}

export default function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(initialTheme)
  const { pathname } = useLocation()

  /* The individual member portal is always the light white theme (Section 0:
     "every individual portal page must be white"). `theme` itself is untouched,
     so a visitor's stored dark preference still applies on the public routes and
     comes straight back when they leave the portal. */
  const portal = isPortalRoute(pathname)
  const lightOnly = LIGHT_ONLY_PATHS.has(pathname) || portal
  const effective = lightOnly ? themes.sunrise : theme

  const setTheme = (next) => {
    const target = coerce(next)
    setThemeState(target)
    try {
      localStorage.setItem(STORAGE_KEY, target)
    } catch {
      /* storage unavailable — the choice simply does not persist */
    }
  }

  const toggle = () => setTheme(effective === themes.dark ? themes.sunrise : themes.dark)

  // Every attribute below is re-derived from the effective theme on both
  // directions of the round trip, so nothing can survive a Light -> Dark -> Light
  // cycle. Kept in sync with the pre-paint bootstrap in index.html.
  useEffect(() => {
    const d = effective === themes.dark
    const root = document.documentElement
    root.classList.toggle('rd-dark', d)
    root.classList.toggle('rd-sunrise', !d)
    root.style.colorScheme = d ? 'dark' : 'light'
    /* On the landing page we want a clean white canvas so the slideshow imagery,
       glass panels, and product copy all read as premium rather than warm-rose
       heavy. */
    const pageColor = d ? '#120B0E' : '#ffffff'
    root.style.backgroundColor = pageColor
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', d ? '#120B0E' : '#ffffff')
  }, [effective, lightOnly])

  // Keep tabs in step so the second tab never renders with stale colours.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== STORAGE_KEY) return
      if (e.newValue === themes.dark || e.newValue === themes.sunrise) {
        setThemeState(e.newValue)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Dark keeps the gradient canvas; every glass surface above it blurs what is
  // behind, and a flat fill would make `backdrop-filter` read as plain grey.
  // Light is a flat fill, because the glass surfaces below expect a quiet field
  // rather than another gradient competing with them.
  const canvas =
    effective === themes.dark
      ? 'radial-gradient(125% 85% at 10% -12%, #33121C 0%, #1B0A11 46%, #0C0508 100%)'
      : '#ffffff'

  return (
    <ThemeContext.Provider value={{ theme: effective, setTheme, toggle, lightOnly }}>
      <div aria-hidden="true" className="fixed inset-0 -z-10" style={{ background: canvas }} />
      {children}
    </ThemeContext.Provider>
  )
}