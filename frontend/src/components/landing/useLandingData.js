import { useEffect, useMemo, useState } from 'react'
import { fetchLanding, fetchPublicCms } from '../../api/landing'
import { fetchLandingContent, BUILT_IN_CONTENT } from '../../api/content'
import api from '../../api/client'

/** Compact display for real counts, e.g. 940 -> "940", 12400 -> "12.4K". */
export function formatCompact(value) {
  const n = Number(value) || 0
  if (n < 1000) return String(n)
  if (n < 1000000) return `${(n / 1000).toFixed(n < 10000 ? 1 : 0).replace(/\.0$/, '')}K`
  return `${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M`
}

/**
 * Landing-page settings, published by SuperAdmin through the site-settings
 * editor. Read unauthenticated because the marketing page renders before
 * sign-in, so a failure must never block the page — every consumer falls back
 * to its own hard-coded copy when `settings` is null.
 */
function useSiteSettings() {
  const [settings, setSettings] = useState(null)

  useEffect(() => {
    let alive = true
    api
      .get('/public/site-settings')
      .then((res) => {
        if (alive) setSettings(res.data?.values || {})
      })
      .catch(() => {
        // Silent: the landing page must still render with built-in copy.
        if (alive) setSettings(null)
      })
    return () => {
      alive = false
    }
  }, [])

  return settings
}

/**
 * Shared hook for the public landing page. Returns real platform stats and
 * featured moments, falling back gracefully while loading or if the endpoint
 * is unreachable (the marketing sections then hide their numeric claims).
 */
/**
 * Super-admin managed landing copy, read from the public content API.
 *
 * Starts at the built-in copy rather than empty so the first paint is never a
 * blank section, then swaps to whatever the super-admin has published. A failure
 * leaves the built-in copy in place, which is the whole point of having it.
 */
function useContentFeed() {
  const [content, setContent] = useState(BUILT_IN_CONTENT)

  useEffect(() => {
    let alive = true
    fetchLandingContent()
      .then((live) => {
        if (alive) setContent(live)
      })
      .catch(() => {
        // Keep the built-in copy.
      })
    return () => {
      alive = false
    }
  }, [])

  return content
}

function usePublicCms() {
  const [cms, setCms] = useState(null)

  useEffect(() => {
    let alive = true
    fetchPublicCms()
      .then((payload) => {
        if (alive) setCms(payload)
      })
      .catch(() => {
        // The built-in copy and the static hero slides keep the page usable.
        if (alive) setCms(null)
      })
    return () => {
      alive = false
    }
  }, [])

  return cms
}

export default function useLandingData() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  const settings = useSiteSettings()
  const content = useContentFeed()
  const cms = usePublicCms()

  useEffect(() => {
    let alive = true
    fetchLanding()
      .then((snapshot) => {
        if (alive) setData(snapshot)
      })
      .catch(() => {
        if (alive) setError(true)
      })
    return () => {
      alive = false
    }
  }, [])

  // SuperAdmin FAQs use question/answer; the built-in /api/content feed uses
  // title/body. Normalise both to the shape the accordion renders.
  const cmsFaqs = useMemo(
    () =>
      (cms?.faqs || [])
        .filter((item) => item && item.question && item.answer)
        .map((item) => ({
          id: `cms-faq-${item.id}`,
          title: item.question,
          body: item.answer,
          category: item.category,
        })),
    [cms],
  )

  return {
    data,
    stats: data?.stats || null,
    moments: data?.moments || [],
    // Real, upcoming Road Events — never hard-coded marketing copy.
    events: data?.events || [],
    // Report-derived safety transparency (counts only, no identities).
    safety: data?.safety || null,
    // Busiest city hubs, real member counts only.
    hubs: data?.hubs || [],
    // SuperAdmin-managed landing copy and section visibility.
    settings: settings || cms?.settings || null,
    cms,
    heroImages: cms?.heroImages || [],
    slides: cms?.slides || [],
    chatbotQuestions: cms?.chatbotQuestions || [],
    activities: cms?.activities || [],
    // SuperAdmin-managed content from /api/content, always populated.
    content,
    announcements: content?.ANNOUNCEMENT || [],
    banners: content?.BANNER || [],
    faqs: cmsFaqs.length ? cmsFaqs : (content?.FAQ || []),
    // True when a section is switched off. Defaults to visible when unset, so a
    // missing or failed settings load never hides real content.
    hidden: (key) => (settings || cms?.settings)?.[key] === false,
    loading: !data && !error,
    error,
  }
}