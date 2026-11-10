/**
 * Sample experiences — static fallback dataset for the experiences browse view.
 *
 * The live catalogue (`experiencesApi.catalog()`) is the primary source; this
 * module only backs the guest/landing browse surface when the catalogue is
 * empty or unreachable. Shape matches `components/experiences/ExperienceCard.jsx`
 * and `components/experiences/ExperienceDetail.jsx`. Slot times are generated
 * relative to "now" in Africa/Kigali (via toISOString instants) so the booking
 * date step always offers bookable days.
 */
const slotAt = (days, hour, minute = 0) => {
  const d = new Date(Date.now() + days * 864e5)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

export const SAMPLE_EXPERIENCES = [
  {
    id: 'sample-kivu-sunrise',
    title: 'Kivu lakeside sunrise & community brunch',
    description:
      'Begin the day on the shore of Lake Kivu with a guided sunrise paddle, then share a breakfast cooked by a local women’s cooperative.',
    category: 'ADVENTURE',
    price: 67500,
    currency: 'RWF',
    locationName: 'Rubavu, Rwanda',
    durationMinutes: 240,
    virtual: false,
    provider: { businessName: 'Kivu Trails Collective' },
    tags: ['nature', 'food', 'culture'],
    slots: [
      { id: 'kivu-a', startTime: slotAt(2, 6), durationMinutes: 240, locked: false },
      { id: 'kivu-b', startTime: slotAt(4, 6), durationMinutes: 240, locked: false },
      { id: 'kivu-c', startTime: slotAt(6, 6), durationMinutes: 240, locked: true },
    ],
  },
  {
    id: 'sample-imigongo-workshop',
    title: 'Imigongo art workshop with master artisans',
    description:
      'Paint your own geometric Imigongo panel alongside master artisans, learning the century-old craft in their hillside studio.',
    category: 'CULTURE',
    price: 37500,
    currency: 'RWF',
    locationName: 'Nyanza, Rwanda',
    durationMinutes: 180,
    virtual: false,
    provider: { businessName: 'Imyidagaduro Art House' },
    tags: ['art', 'culture', 'heritage'],
    slots: [
      { id: 'imig-a', startTime: slotAt(3, 10), durationMinutes: 180, locked: false },
      { id: 'imig-b', startTime: slotAt(5, 14), durationMinutes: 180, locked: false },
    ],
  },
  {
    id: 'sample-kigali-spa-hour',
    title: 'Kigali wellness hour — pressure point & massage',
    description:
      'A focused, therapist-led wellness hour combining pressure-point relief and a full-body massage in a serene garden studio.',
    category: 'WELLNESS',
    price: 45000,
    currency: 'RWF',
    locationName: 'Kacyiru, Kigali',
    durationMinutes: 60,
    virtual: false,
    provider: { businessName: 'Umurava Wellness' },
    tags: ['wellness', 'spa', 'relax'],
    slots: [
      { id: 'spa-a', startTime: slotAt(1, 9), durationMinutes: 60, locked: false },
      { id: 'spa-b', startTime: slotAt(2, 16), durationMinutes: 60, locked: true },
    ],
  },
  {
    id: 'sample-jazz-at-kigali',
    title: 'Live jazz night — Kigali rooftop session',
    description:
      'An intimate rooftop session with Kigali’s rising jazz musicians, local bites and a sunset view over the city hills.',
    category: 'CONCERT',
    price: 22500,
    currency: 'RWF',
    locationName: 'Kiyovu, Kigali',
    durationMinutes: 210,
    virtual: false,
    provider: { businessName: 'Hillside Sessions' },
    tags: ['music', 'night', 'food'],
    slots: [
      { id: 'jazz-a', startTime: slotAt(4, 19), durationMinutes: 210, locked: false },
      { id: 'jazz-b', startTime: slotAt(11, 19), durationMinutes: 210, locked: false },
      { id: 'jazz-c', startTime: slotAt(18, 19), durationMinutes: 210, locked: false },
    ],
  },
  {
    id: 'sample-nyamirambo-food-crawl',
    title: 'Nyamirambo street food crawl',
    description:
      'Eat your way through Kigali’s liveliest quarter with a local guide — brochettes, sambaza, fresh juice and the stories behind every stall.',
    category: 'FOOD',
    price: 52500,
    currency: 'RWF',
    locationName: 'Nyamirambo, Kigali',
    durationMinutes: 150,
    virtual: false,
    provider: { businessName: 'Kigali Bites Tours' },
    tags: ['food', 'street', 'culture'],
    slots: [
      { id: 'food-a', startTime: slotAt(2, 17), durationMinutes: 150, locked: false },
      { id: 'food-b', startTime: slotAt(6, 17), durationMinutes: 150, locked: false },
    ],
  },
  {
    id: 'sample-nyungwe-canopy-walk',
    title: 'Nyungwe canopy walk & tea estate day',
    description:
      'Cross a suspended canopy bridge above ancient rainforest, then slow down over a guided tasting at a working tea estate.',
    category: 'TRAVEL',
    price: 82500,
    currency: 'RWF',
    locationName: 'Nyungwe, Rwanda',
    durationMinutes: 300,
    virtual: false,
    provider: { businessName: 'Great Lakes Journeys' },
    tags: ['nature', 'hike', 'travel'],
    slots: [
      { id: 'canopy-a', startTime: slotAt(3, 8), durationMinutes: 300, locked: false },
      { id: 'canopy-b', startTime: slotAt(9, 8), durationMinutes: 300, locked: false },
    ],
  },
]

/** Resolve a sample experience by id (accepts string or number ids). */
export function findSampleExperience(id) {
  return SAMPLE_EXPERIENCES.find((e) => String(e.id) === String(id)) || null
}
