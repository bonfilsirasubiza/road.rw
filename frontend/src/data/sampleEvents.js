/**
 * Sample events — static fallback dataset for the events catalogue.
 *
 * The live feed (`rewardsApi.listEvents()`) is the primary source; this module
 * only backs the grid when that feed is empty or unreachable, so the page never
 * collapses to an empty state. Shape matches `components/events/EventCard.jsx`
 * and `components/events/EventBooking.jsx`.
 */
export const SAMPLE_EVENTS = [
  {
    id: 'sample-event-rooftop-mixer',
    title: 'Sunset rooftop mixer — Kigali skyline',
    description:
      'An informal rooftop get-together for members who have just joined. Local bites, a live DJ set and a view over the city hills.',
    category: 'SOCIAL',
    price: 0,
    currency: 'RWF',
    city: 'Kigali',
    venue: 'Kiyovu Rooftop',
    hostName: 'ROAD.rw Kigali Hub',
    startsAt: '2026-11-07T18:00:00',
    endsAt: '2026-11-07T21:00:00',
    capacity: 60,
    bookedCount: 41,
    pointsAward: 20,
  },
  {
    id: 'sample-event-street-food-walk',
    title: 'City walk & street food night market',
    description:
      'A guided walk through the old quarter that ends at the night market. A good first event if you are new to the city.',
    category: 'FOOD',
    price: 15,
    currency: 'RWF',
    city: 'Accra',
    venue: 'Jamestown Lighthouse',
    hostName: 'ROAD.rw Accra Hub',
    startsAt: '2026-11-14T15:00:00',
    endsAt: '2026-11-14T19:00:00',
    capacity: 25,
    bookedCount: 12,
    pointsAward: 30,
  },
  {
    id: 'sample-event-jazz-night',
    title: 'Live jazz night — rooftop session',
    description:
      'An intimate session with rising jazz musicians, local bites and a sunset view over the city. Seats are limited.',
    category: 'CONCERT',
    price: 25,
    currency: 'RWF',
    city: 'Lagos',
    venue: 'Victoria Island Terrace',
    hostName: 'Hillside Sessions',
    startsAt: '2026-11-21T19:30:00',
    endsAt: '2026-11-21T23:00:00',
    capacity: 80,
    bookedCount: 63,
    pointsAward: 40,
  },
  {
    id: 'sample-event-language-exchange',
    title: 'Language exchange evening over dinner',
    description:
      'Practise a new language over dinner with people learning the same way. Tables are mixed so everyone speaks.',
    category: 'CULTURE',
    price: 0,
    currency: 'RWF',
    city: 'Montreal',
    venue: 'Café Mont-Royal',
    hostName: 'ROAD.rw Montreal Hub',
    startsAt: '2026-12-05T19:00:00',
    endsAt: '2026-12-05T22:00:00',
    capacity: 40,
    bookedCount: 8,
    pointsAward: 20,
  },
  {
    id: 'sample-event-coastal-hike',
    title: 'Coastal trail hike with a swim stop',
    description:
      'An easy-paced trail walk along the coast with a swim stop halfway. A gentle way to meet people outdoors.',
    category: 'ADVENTURE',
    price: 10,
    currency: 'RWF',
    city: 'Dakar',
    venue: 'Ngor Beach trailhead',
    hostName: 'ROAD.rw Dakar Hub',
    startsAt: '2026-12-13T08:00:00',
    endsAt: '2026-12-13T12:00:00',
    capacity: 20,
    bookedCount: 5,
    pointsAward: 35,
  },
  {
    id: 'sample-event-wellness-morning',
    title: 'Wellness morning — garden yoga & brunch',
    description:
      'Start the day with a guided yoga flow in a garden studio, followed by a slow communal brunch.',
    category: 'WELLNESS',
    price: 20,
    currency: 'RWF',
    city: 'Nairobi',
    venue: 'Karen Garden Studio',
    hostName: 'Umurava Wellness',
    startsAt: '2026-12-20T09:00:00',
    endsAt: '2026-12-20T12:30:00',
    capacity: 30,
    bookedCount: 27,
    pointsAward: 25,
  },
]
