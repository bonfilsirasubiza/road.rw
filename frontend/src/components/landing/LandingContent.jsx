import { useEffect } from 'react'
import {
  AboutPage,
  HowItWorksPage,
  FeaturesPage,
  SafetyPage,
  ExperiencesPage,
  CommunityPage,
} from '../marketing/MarketingPages'
import CityHubsShowcase from './CityHubsShowcase'
import ContentSections from './ContentSections'
import useLandingAuth from './useLandingAuth'
import useLandingData from './useLandingData'

// The landing page is a single page: the navbar links swap this content
// area with a fade animation. The default "Home" view composes the hero,
// trust strip, possibilities, purpose, connected people and city hubs sections.
export const SECTION_IDS = {
  home: 'Home',
  about: 'About',
  'how-it-works': 'How It Works',
  features: 'Features',
  safety: 'Safety',
  experiences: 'My Experience',
  community: 'Community',
}

export default function LandingContent({ active }) {
  const { requireAuth, authPrompt } = useLandingAuth()
  const { hidden } = useLandingData()

  // scroll to top of the window on swap so each view starts fresh
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [active])

  // Every member-only landing destination routes through requireAuth, so an
  // anonymous visitor gets the "why you need an account" prompt *and* the
  // destination is remembered: after signing in or registering they land back
  // on the exact thing they clicked, not a generic dashboard. A signed-in
  // member goes straight through with no prompt.
  const goHubs = (target = '/hubs') => requireAuth(target)
  const goDiscover = () => requireAuth('/discover')
  const goBook = () => requireAuth('/experiences/browse')

  return (
    <div key={active} className="rd-anim-fade-up">
      {active === 'home' && (
        <div>
          <ContentSections />
          <CityHubsShowcase onExplore={goHubs} />
        </div>
      )}
      {active === 'about' && <AboutPage />}
      {active === 'how-it-works' && (
        <HowItWorksPage onJoin={goDiscover} />
      )}
      {active === 'features' && (
        <FeaturesPage onJoin={goDiscover} />
      )}
      {active === 'safety' && <SafetyPage />}
      {active === 'experiences' && (
        <ExperiencesPage onBook={goBook} />
      )}
      {active === 'community' && !hidden('layout.showCommunitySection') && (
        <CommunityPage onJoin={goHubs} />
      )}
      {authPrompt}
    </div>
  )
} 
