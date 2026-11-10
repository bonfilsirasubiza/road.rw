import api from './client'

/**
 * Built-in landing copy.
 *
 * These are the floor, not a placeholder. A super-admin can edit everything, but
 * the marketing page must never render empty sections: an unreachable content API,
 * an empty table, or a mis-typed type all resolve to this copy rather than blank
 * space. The admin UI edits the API; this keeps the page readable when the API has
 * nothing to say yet.
 */
export const BUILT_IN_CONTENT = {
  ANNOUNCEMENT: [
    {
      id: 'builtin-announcement-1',
      title: 'Real introductions, verified people',
      body: 'Every profile is identity-checked before you can message, so the first hello goes to a person who exists.',
    },
    {
      id: 'builtin-announcement-2',
      title: 'Your data stays yours',
      body: 'Road Manager access is opt-in per profile and revocable in one tap — nothing is shared until you say so.',
    },
  ],
  BANNER: [
    {
      id: 'builtin-banner-1',
      title: 'Meet the people behind the profile',
      body: 'Join a community that values the conversation over the contact list.',
    },
  ],
  FAQ: [
    {
      id: 'builtin-faq-1',
      title: 'What is ROAD.rw?',
      body: 'ROAD.rw is a trust-first platform for connection: serious relationships, marriage-minded introductions, friendship, companionship and cross-border discovery — grounded in verification, clear intentions and respect.',
    },
    {
      id: 'builtin-faq-2',
      title: 'Who is ROAD.rw for?',
      body: 'Anyone looking for intentional connection — singles and marriage-minded people, those seeking friendship or companionship, and the diaspora building bridges across countries. It is for connection seekers, not casual chats: every profile states what it is looking for.',
    },
    {
      id: 'builtin-faq-3',
      title: 'How does matching and compatibility work?',
      body: 'Compatibility is built from real signals: intention, geography, values, lifestyle and long-term goals — not just photos. The matching engine pairs you on those signals, while verified profiles and respectful conversation rules protect every interaction.',
    },
    {
      id: 'builtin-faq-4',
      title: 'Can I connect across borders?',
      body: 'Yes. ROAD.rw is designed for international, diaspora and cross-border relationships, with hubs and events across cities and countries. Geography is a filter you control, never a barrier.',
    },
    {
      id: 'builtin-faq-5',
      title: 'Who can see my profile?',
      body: 'Only verified members. You choose what to share, and your location is shown at city level unless you narrow it further. Nothing is public without your say-so.',
    },
    {
      id: 'builtin-faq-6',
      title: 'How do experiences and events work?',
      body: 'Hubs organise events and experiences — from first-hello breakfasts to travel and city walks. Providers list bookable experiences, and members can browse, book and attend. Sample destination cards are clearly marked "Demo".',
    },
    {
      id: 'builtin-faq-7',
      title: 'How do I stay safe and trust the people I meet?',
      body: 'Profiles are identity-checked before messaging, which keeps anonymity out of the room. Meet in public places for first dates, keep conversations on the platform until you know someone, and report anything that feels off — our team reviews every report.',
    },
    {
      id: 'builtin-faq-8',
      title: 'What is Road Manager and membership?',
      body: 'Road Manager is a Platinum feature that lets someone you trust help manage your profile; you approve each permission and can revoke access instantly. Memberships and subscriptions are offered only where supported by a hub or provider.',
    },
  ],
  GUIDE: [],
  BLOG: [],
}

const asList = (value) => (Array.isArray(value) ? value : [])

/**
 * Resolve one content type to a list of items.
 *
 * Falls back in order: live API items, then the built-in copy for that type. The
 * fallback is what guarantees the section is never blank — a 500, an empty table
 * and an unknown type all land on usable text.
 */
export function resolveContent(type, apiItems) {
  const live = asList(apiItems).filter((item) => item && (item.title || item.body))
  if (live.length) return live
  return BUILT_IN_CONTENT[type] || []
}

/**
 * Public content feed. Unauthenticated on purpose: the landing page renders
 * before sign-in.
 */
export async function fetchContentType(type, { fresh = false } = {}) {
  const res = await api.get(`/content/${encodeURIComponent(type)}`, {
    params: fresh ? { fresh } : undefined,
  })
  return resolveContent(type, res.data)
}

/** All landing-relevant types in one call, with defaults already applied. */
export async function fetchLandingContent({ fresh = false } = {}) {
  const types = ['ANNOUNCEMENT', 'BANNER', 'FAQ', 'GUIDE', 'BLOG']
  const results = await Promise.all(
    types.map(async (type) => {
      try {
        return [type, await fetchContentType(type, { fresh })]
      } catch {
        // One failing type must not blank the whole page.
        return [type, resolveContent(type, [])]
      }
    })
  )
  return Object.fromEntries(results)
}