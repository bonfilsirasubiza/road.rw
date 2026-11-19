import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import PremiumLandingFooter from '../landing/PremiumLandingFooter'
import PremiumLandingNav from '../landing/PremiumLandingNav'
import useLandingAuth from '../landing/useLandingAuth'
import initMotion, { prefersReducedMotion } from '../motion/dataReveal'
import ScrollProgressBar from '../motion/ScrollProgressBar'
import useCardTilt from '../motion/useCardTilt'

const BASE = '/assets/images/'

export const PUBLIC_IMAGES = {
  welcome: `${BASE}1529156069898-49953e39b3ac.jpg`,
  embrace: `${BASE}1543269865-cbf427effbad.jpg`,
  city: `${BASE}1531545514256-b1400bc00f31.jpg`,
  friends: `${BASE}1529634597503-139d3726fed5.jpg`,
  coffee: `${BASE}1506157786151-b8491531f063.jpg`,
  together: `${BASE}1516589178581-6cd7833ae3b2.jpg`,
  cover: `${BASE}1519677100203-a0e668c92439.jpg`,
  couple: `${BASE}1511632765486-a01980e01a18.jpg`,
  sunset: `${BASE}1522673607200-164d1b6ce486.jpg`,
  table: `${BASE}1517248135467-4c7edcad34c4.jpg`,
  group: `${BASE}1521737604893-d14cc237f11d.jpg`,
  walk: `${BASE}1500534314209-a25ddb2bd429.jpg`,
  portrait: `${BASE}1494790108377-be9c29b29330.jpg`,
  nature: `${BASE}1469854523086-cc02fe5d8800.jpg`,
  meal: `${BASE}1504674900247-0877df9cc836.jpg`,
  event: `${BASE}1519671482749-fd09be7ccebf.jpg`,
}

const PublicPageContext = createContext({ requireAuth: () => {} })

export function usePublicCta() {
  return useContext(PublicPageContext)
}

export function onImageError(event) {
  const image = event.currentTarget
  image.onerror = null
  image.removeAttribute('srcset')
  image.src = PUBLIC_IMAGES.welcome
}

export function useScrollParallax(ref) {
  useEffect(() => {
    const node = ref.current
    if (!node || prefersReducedMotion()) return undefined

    let frame = 0
    const update = () => {
      frame = 0
      const rect = node.getBoundingClientRect()
      const relative = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight
      node.style.setProperty('--public-par', Math.max(-1, Math.min(1, relative)).toFixed(3))
    }
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      node.style.removeProperty('--public-par')
    }
  }, [ref])
}

export function useActiveOnScroll(ids) {
  const [active, setActive] = useState(0)
  const key = ids.join('|')

  useEffect(() => {
    const nodes = ids.map((id) => document.getElementById(id)).filter(Boolean)
    if (!nodes.length || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(nodes.indexOf(entry.target))
        })
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: 0 },
    )
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [key])

  const goTo = useCallback(
    (index) => {
      const node = document.getElementById(ids[index])
      if (node) {
        node.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
      }
    },
    [key],
  )

  return [active, goTo]
}

export function CurveDivider({ fill, stroke, flip = false }) {
  return (
    <svg
      className="public-curve"
      viewBox="0 0 1440 96"
      preserveAspectRatio="none"
      aria-hidden="true"
      style={flip ? { transform: 'rotate(180deg)' } : undefined}
    >
      <path d="M0,64 C340,4 1090,126 1440,46 L1440,96 L0,96 Z" fill={fill} />
      <path d="M0,64 C340,4 1090,126 1440,46" fill="none" stroke={stroke} strokeWidth="2" />
    </svg>
  )
}

export function PublicShell({ pageClass, title, children }) {
  const rootRef = useRef(null)
  const { requireAuth, authPrompt } = useLandingAuth()
  const openDiscover = useCallback(() => requireAuth('/discover'), [requireAuth])

  useEffect(() => {
    if (title) document.title = `${title} — ROAD.rw`
  }, [title])

  useEffect(() => {
    if (!rootRef.current) return undefined
    return initMotion(rootRef.current, { staggerStep: 100 })
  }, [])

  useCardTilt(rootRef)

  return (
    <PublicPageContext.Provider value={{ requireAuth }}>
      <div ref={rootRef} className={`public-page public-animated ${pageClass}`}>
        <ScrollProgressBar />
        <PremiumLandingNav onJoin={openDiscover} />
        <main className="public-main">{children}</main>
        <PremiumLandingFooter onJoin={openDiscover} />
        {authPrompt}
      </div>
    </PublicPageContext.Provider>
  )
}
