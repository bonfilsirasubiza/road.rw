/**
 * Sample landing content.
 *
 * WHY THIS EXISTS: the landing sections normally render only real platform data
 * from `/api/public/landing`. Until the platform has enough public moments,
 * hubs and events, those sections collapse to empty states — which looks like a
 * broken page to a first-time visitor.
 *
 * THIS IS DEMO CONTENT, NOT REAL DATA. Every card that draws from here is
 * visibly marked "Sample" so it can never be mistaken for a real member, a real
 * introduction or a real event booking. Nothing here is ever persisted, and no
 * member-facing feature reads it.
 *
 * To turn it off entirely, set SAMPLE_ENABLED = false below. Every section
 * reading this file falls back to its real-data empty state, so the page keeps
 * working with no further edits.
 */

/** Master switch for all sample content. */
export const SAMPLE_ENABLED = true

const IMG = '/assets/images'

/**
 * Stable, clearly labelled illustrative demo figures.
 *
 * Used on the About and Community pages whenever the real platform stats are
 * not available yet. These are plain presentation numbers — not live counters,
 * not generated or endlessly increasing. When the real API reports stats, the
 * pages show those instead and only the "demo" caption is dropped.
 */
export const SAMPLE_STATS = {
  members: 42000,
  countries: 38,
  cities: 96,
  moments: 12400,
  connections: 51000,
}

/**
 * Sample member stories. `sample: true` is what makes the UI render the
 * "Sample" badge — do not drop it, or this content becomes indistinguishable
 * from a real member's moment.
 */
export const SAMPLE_STORIES = [
  {
    id: 'sample-story-1',
    sample: true,
    imageUrl: `${IMG}/1529156069898-49953e39b3ac.jpg`,
    authorImage: `${IMG}/1517248135467-4c7edcad34c4.jpg`,
    authorName: 'Amara Okafor',
    city: 'Lagos',
    country: 'Nigeria',
    content:
      'We matched on an interest in live jazz and ended up driving four hours to hear the same band. That was two years ago.',
    createdAt: '2025-11-02T10:00:00',
  },
  {
    id: 'sample-story-2',
    sample: true,
    imageUrl: `${IMG}/1521737604893-d14cc237f11d.jpg`,
    authorImage: `${IMG}/1522673607200-164d1b6ce486.jpg`,
    authorName: 'Lars Nyberg',
    city: 'Malmö',
    country: 'Sweden',
    content:
      'The safety check made my family relax. Verified profile, video call before we met, public first date. I would do it again.',
    createdAt: '2025-10-24T10:00:00',
  },
  {
    id: 'sample-story-3',
    sample: true,
    imageUrl: `${IMG}/1533130061792-64b345e4a833.jpg`,
    authorImage: `${IMG}/1529634597503-139d3726fed5.jpg`,
    authorName: 'Priya Raman',
    city: 'Bengaluru',
    country: 'India',
    content:
      'A hello in the chat became a weekend of food markets. We still talk every Sunday, four countries apart.',
    createdAt: '2025-10-11T10:00:00',
  },
]

/**
 * Sample Road Events, used to demonstrate the events grid before any real
 * event exists. `sample: true` renders the "Sample" badge and the join action
 * routes to registration rather than to a booking flow.
 */
export const SAMPLE_EVENTS = [
  {
    id: 'sample-event-1',
    sample: true,
    title: 'Sunset Rooftop Mixer',
    description:
      'An informal rooftop get-together for members who have just joined. Bring nothing, just show up.',
    city: 'Lisbon',
    venue: 'Miradouro Bar',
    category: 'SOCIAL',
    hostName: 'ROAD.rw Lisbon Hub',
    startsAt: '2025-12-06T18:00:00',
    endsAt: '2025-12-06T21:00:00',
    price: 0,
    capacity: 60,
    premium: false,
    exclusive: false,
  },
  {
    id: 'sample-event-2',
    sample: true,
    title: 'First Hello Breakfast',
    description:
      'A low-pressure morning meet for members making their first offline connection. Tables of six, no pressure.',
    city: 'Berlin',
    venue: 'Café Morgenland',
    category: 'SOCIAL',
    hostName: 'ROAD.rw Berlin Hub',
    startsAt: '2025-12-13T09:00:00',
    endsAt: '2025-12-13T12:00:00',
    price: 0,
    capacity: 30,
    premium: false,
    exclusive: false,
  },
  {
    id: 'sample-event-3',
    sample: true,
    title: 'City Walk & Street Food',
    description:
      'A guided walk through the old quarter, ending at the night market. Good first event for new members.',
    city: 'Accra',
    venue: 'Jamestown Lighthouse',
    category: 'TRAVEL',
    hostName: 'ROAD.rw Accra Hub',
    startsAt: '2025-12-20T15:00:00',
    endsAt: '2025-12-20T19:00:00',
    price: 15,
    capacity: 25,
    premium: false,
    exclusive: false,
  },
  {
    id: 'sample-event-4',
    sample: true,
    title: 'Language Exchange Evening',
    description:
      'Practise a new language over dinner with people learning the same way. All levels welcome.',
    city: 'Montreal',
    venue: 'Café imports',
    category: 'CULTURE',
    hostName: 'ROAD.rw Montreal Hub',
    startsAt: '2025-12-27T19:00:00',
    endsAt: '2025-12-27T22:00:00',
    price: 0,
    capacity: 40,
    premium: false,
    exclusive: false,
  },
  {
    id: 'sample-event-5',
    sample: true,
    title: 'New Year Table',
    description:
      'One long table, many cities. Members travelling for the new year eat together instead of alone.',
    city: 'Paris',
    venue: 'Maison Commun',
    category: 'SOCIAL',
    hostName: 'ROAD.rw Paris Hub',
    startsAt: '2025-12-31T20:00:00',
    endsAt: '2026-01-01T01:00:00',
    price: 25,
    capacity: 80,
    premium: true,
    exclusive: false,
  },
  {
    id: 'sample-event-6',
    sample: true,
    title: 'Coastal Trail Hike',
    description:
      'An easy-paced trail walk along the coast with a swim stop. A gentle way to meet people outdoors.',
    city: 'Dakar',
    venue: 'N Gor Beach trailhead',
    category: 'WELLNESS',
    hostName: 'ROAD.rw Dakar Hub',
    startsAt: '2026-01-10T08:00:00',
    endsAt: '2026-01-10T12:00:00',
    price: 0,
    capacity: 20,
    premium: false,
    exclusive: false,
  },
]

/**
 * Sample hub state cards. These show the same fields the real hubs carry, so
 * the card layout is identical whether the numbers are live or sample — only
 * the badge differs. Kigali and Goma lead the set because they sit beside the
 * Nyungwe destinations featured elsewhere on the home page.
 */
export const SAMPLE_HUB_STATE = [
  {
    id: 'sample-hub-kigali',
    sample: true,
    name: 'Kigali',
    country: 'Rwanda',
    people: 486,
    newThisWeek: 19,
    momentsShared: 31,
    openNow: true,
    nextEventTitle: 'Nyungwe Weekend Departure',
    nextEventAt: '2026-01-03T06:00:00',
    nextEvent: { title: 'Nyungwe Weekend Departure', venue: 'Kigali Convention Centre', startsAt: '2026-01-03T06:00:00' },
  },
  {
    id: 'sample-hub-goma',
    sample: true,
    name: 'Goma',
    country: 'DR Congo',
    people: 213,
    newThisWeek: 9,
    momentsShared: 12,
    openNow: false,
    nextEventTitle: 'Kivu Lakeside Meet',
    nextEventAt: '2026-01-17T16:00:00',
    nextEvent: { title: 'Kivu Lakeside Meet', venue: 'Lake Kivu Shore', startsAt: '2026-01-17T16:00:00' },
  },
  {
    id: 'sample-hub-1',
    sample: true,
    name: 'Lagos',
    country: 'Nigeria',
    people: 1284,
    newThisWeek: 37,
    momentsShared: 96,
    openNow: true,
    nextEventTitle: 'Lagos Coffee & Connect',
    nextEventAt: '2025-12-06T17:00:00',
    nextEvent: { title: 'Lagos Coffee & Connect', venue: 'Victoria Island', startsAt: '2025-12-06T17:00:00' },
  },
  {
    id: 'sample-hub-2',
    sample: true,
    name: 'Lisbon',
    country: 'Portugal',
    people: 862,
    newThisWeek: 21,
    momentsShared: 54,
    openNow: true,
    nextEventTitle: 'Sunset Rooftop Mixer',
    nextEventAt: '2025-12-06T18:00:00',
  },
  {
    id: 'sample-hub-3',
    sample: true,
    name: 'Berlin',
    country: 'Germany',
    people: 517,
    newThisWeek: 8,
    momentsShared: 22,
    openNow: false,
    nextEventTitle: 'First Hello Breakfast',
    nextEventAt: '2025-12-13T09:00:00',
  },
  {
    id: 'sample-hub-4',
    sample: true,
    name: 'Accra',
    country: 'Ghana',
    people: 344,
    newThisWeek: 12,
    momentsShared: 18,
    openNow: true,
    nextEventTitle: 'City Walk & Street Food',
    nextEventAt: '2025-12-20T15:00:00',
  },
]

/**
 * Sample Nyungwe destinations, used to demonstrate the "Live Moments"
 * destination cards before a real Travel hub has published experiences.
 * `sample: true` renders the "Demo" badge; every card links to a real route
 * (`/places/:slug` destination page and `/experiences/browse`).
 *
 * These are clearly labelled demonstration cards, not real itineraries —
 * nothing is bookable from them and no booking API is touched.
 */
export const SAMPLE_DESTINATIONS = [
  {
    id: 'destination-nyungwe-canopy',
    slug: 'nyungwe-canopy-walk',
    sample: true,
    name: 'Nyungwe Canopy Walk',
    place: 'Nyungwe National Park',
    country: 'Rwanda',
    tagline: 'Africa\u2019s canopy walkway, 50 metres above an ancient rainforest',
    description:
      'Walk the 160 m suspension walkway strung between giant trees over one of the oldest montane rainforests in Africa. Forest birds, darting monkeys and a full ocean of green underfoot.',
    image: `${IMG}/1504674900247-0877df9cc836.jpg`,
    highlights: [
      '160 m suspension walkway',
      '50 m above the forest floor',
      'Albertine Rift birdwatching',
    ],
    trip: {
      duration: 'Half day',
      group: 'Up to 8 travellers',
      difficulty: 'Easy',
      best: 'June \u2013 September',
    },
  },
  {
    id: 'destination-nyungwe-colobus',
    slug: 'nyungwe-colobus-trail',
    sample: true,
    name: 'Colobus Monkey Trail',
    place: 'Nyungwe National Park',
    country: 'Rwanda',
    tagline: 'Track East Africa\u2019s largest troop of Angola colobus monkeys',
    description:
      'A guided forest trail through Nyungwe\u2019s montane canopy. Rangers track the park\u2019s huge Angola colobus troop from ridge to ridge, moving between feeding trees and calling overhead.',
    image: `${IMG}/1500534314209-a25ddb2bd429.jpg`,
    highlights: [
      'Angola colobus troop',
      'Guided forest tracking',
      'Montane rainforest canopy',
    ],
    trip: {
      duration: '3\u20134 hours',
      group: 'Up to 6 people',
      difficulty: 'Moderate',
      best: 'Dry season',
    },
  },
  {
    id: 'destination-nyungwe-waterfall',
    slug: 'nyungwe-kamiranzovu-walk',
    sample: true,
    name: 'Kamiranzovu Waterfall Walk',
    place: 'Nyungwe National Park',
    country: 'Rwanda',
    tagline: 'A mossy valley trail to Nyungwe\u2019s hidden waterfall',
    description:
      'Head down into a misty valley of primary forest, streams and orchids to the Kamiranzovu Falls. One of the quietest trails in the park, and the best for raw, untamed rainforest.',
    image: `${IMG}/1506157786151-b8491531f063.jpg`,
    highlights: [
      'Kamiranzovu Falls',
      'Orchid-rich swamp trail',
      'Ancient primary forest',
    ],
    trip: {
      duration: 'Full day',
      group: 'Up to 6 people',
      difficulty: 'Moderate',
      best: 'Year round',
    },
  },
]