/**
 * Sample travel catalogue — static fallback data for the Travel / Passport page
 * (`pages/Passport.jsx`).
 *
 * The Passport trip itself is live data (`api/passport.js`); the destination,
 * itinerary, buddy, deal and testimonial sections below are illustrative
 * catalogue content so the page is never empty before the travel service has
 * published real inventory. Shapes match `components/travel/TravelCard.jsx`,
 * `components/travel/ItineraryBooking.jsx` and `components/travel/ImageStrip.jsx`.
 */

export const DESTINATIONS = [
  {
    id: 'dest-kigali',
    name: 'Kigali city break',
    country: 'Rwanda',
    tag: 'City',
    blurb: 'Coffee culture, hilltop views and a growing creative scene — an easy first stop.',
    budget: 90,
    travelers: 'solo',
  },
  {
    id: 'dest-rubavu',
    name: 'Rubavu lakeside',
    country: 'Rwanda',
    tag: 'Beach',
    blurb: 'Lake Kivu beaches, warm water and sunset boat rides from the shoreline.',
    budget: 110,
    travelers: 'solo',
  },
  {
    id: 'dest-musanze',
    name: 'Musanze volcanoes',
    country: 'Rwanda',
    tag: 'Adventure',
    blurb: 'Green crater lakes, forest trails and volcano hikes for two.',
    budget: 120,
    travelers: 'couple',
  },
  {
    id: 'dest-nairobi',
    name: 'Nairobi long weekend',
    country: 'Kenya',
    tag: 'City',
    blurb: 'Markets, a national park on the doorstep and a nightlife worth staying up for.',
    budget: 180,
    travelers: 'friends',
  },
  {
    id: 'dest-zanzibar',
    name: 'Zanzibar spice coast',
    country: 'Tanzania',
    tag: 'Beach',
    blurb: 'White sand, dhow sunsets and a stone town full of history.',
    budget: 260,
    travelers: 'couple',
  },
  {
    id: 'dest-marrakech',
    name: 'Marrakech medina',
    country: 'Morocco',
    tag: 'Culture',
    blurb: 'Souks, riads and rooftop dinners that suit the whole family.',
    budget: 150,
    travelers: 'family',
  },
  {
    id: 'dest-cape-town',
    name: 'Cape Town & the Winelands',
    country: 'South Africa',
    tag: 'City',
    blurb: 'Table Mountain hikes, coastal drives and vineyards an hour away.',
    budget: 320,
    travelers: 'friends',
  },
  {
    id: 'dest-diani',
    name: 'Diani beach escape',
    country: 'Kenya',
    tag: 'Beach',
    blurb: 'Reef snorkelling and shaded resorts built for slow family days.',
    budget: 210,
    travelers: 'family',
  },
  {
    id: 'dest-victoria-falls',
    name: 'Victoria Falls',
    country: 'Zimbabwe',
    tag: 'Adventure',
    blurb: 'The smoke that thunders — rafting, bungee and river sunsets.',
    budget: 400,
    travelers: 'solo',
  },
]

export const ITINERARIES = [
  {
    id: 'itin-kigali-culture',
    destinationId: 'dest-kigali',
    title: 'Kigali in three unhurried days',
    blurb: 'Markets, art studios, a coffee farm and the Genocide Memorial at an easy pace.',
    pace: 'Relaxed',
    travelers: 'solo',
    budget: 240,
    days: 3,
    bestMonths: [0, 1, 5, 6, 7, 8, 11],
  },
  {
    id: 'itin-kivu-slow',
    destinationId: 'dest-rubavu',
    title: 'Lake Kivu slow weekend',
    blurb: 'Two nights on the shore with a boat ride, a swim and nothing scheduled.',
    pace: 'Relaxed',
    travelers: 'couple',
    budget: 320,
    days: 3,
    bestMonths: [0, 1, 2, 5, 6, 7, 8, 11],
  },
  {
    id: 'itin-volcano-trek',
    destinationId: 'dest-musanze',
    title: 'Volcanoes & crater lakes trek',
    blurb: 'A guided two-day trek over the Virungas with a night in a mountain lodge.',
    pace: 'Active',
    travelers: 'friends',
    budget: 480,
    days: 3,
    bestMonths: [5, 6, 7, 8, 11],
  },
  {
    id: 'itin-nairobi-weekend',
    destinationId: 'dest-nairobi',
    title: 'Nairobi city & safari starter',
    blurb: 'A long weekend mixing the city with a half-day national park game drive.',
    pace: 'Balanced',
    travelers: 'friends',
    budget: 390,
    days: 4,
    bestMonths: [0, 1, 5, 6, 7, 8, 9, 11],
  },
  {
    id: 'itin-zanzibar-honeymoon',
    destinationId: 'dest-zanzibar',
    title: 'Zanzibar coast to coast',
    blurb: 'Stone Town one night, then a beach village for four slow days of sun.',
    pace: 'Relaxed',
    travelers: 'couple',
    budget: 720,
    days: 6,
    bestMonths: [0, 1, 5, 6, 7, 8, 11],
  },
  {
    id: 'itin-family-marrakech',
    destinationId: 'dest-marrakech',
    title: 'Marrakech for the family',
    blurb: 'A gentle medina route, a cooking class and a day trip to the Atlas foothills.',
    pace: 'Balanced',
    travelers: 'family',
    budget: 560,
    days: 5,
    bestMonths: [2, 3, 4, 8, 9, 10],
  },
]

export const BUDDIES = [
  {
    id: 'buddy-hikers',
    group: 'Weekend Hill Hikers',
    members: 128,
    next: 'Next walk: Sunday, meeting at the trailhead at 7am.',
    interests: ['Hiking', 'Nature', 'Photography'],
  },
  {
    id: 'buddy-foodies',
    group: 'Street Food Explorers',
    members: 214,
    next: 'Next crawl: a night market tour this Friday.',
    interests: ['Food', 'Markets', 'Culture'],
  },
  {
    id: 'buddy-diaspora',
    group: 'Diaspora Homecomers',
    members: 342,
    next: 'Next meetup: a welcome dinner for members visiting home.',
    interests: ['Diaspora', 'Family', 'Networking'],
  },
  {
    id: 'buddy-solo-female',
    group: 'Solo Women Travellers',
    members: 96,
    next: 'Next call: a pre-trip safety briefing over coffee.',
    interests: ['Solo travel', 'Safety', 'Wellness'],
  },
  {
    id: 'buddy-divers',
    group: 'Lakes & Reef Divers',
    members: 74,
    next: 'Next dive: a lake Kivu weekend, beginners welcome.',
    interests: ['Diving', 'Water', 'Adventure'],
  },
  {
    id: 'buddy-photographers',
    group: 'Golden Hour Photographers',
    members: 156,
    next: 'Next shoot: a sunrise walk around the city hills.',
    interests: ['Photography', 'Sunrise', 'City'],
  },
]

export const SAFETY_TIPS = [
  {
    id: 'tip-share',
    title: 'Share your plan',
    body: 'Tell one trusted person where you are going, where you are staying and when you will check in.',
  },
  {
    id: 'tip-public',
    title: 'Meet in public first',
    body: 'For a first meet, pick a busy, well-lit place and arrange your own transport there and back.',
  },
  {
    id: 'tip-payments',
    title: 'Keep payments in-app',
    body: 'Book and pay through the platform so there is a record and support can help if something goes wrong.',
  },
  {
    id: 'tip-docs',
    title: 'Back up your documents',
    body: 'Keep photos of your passport, insurance and bookings somewhere you can reach offline.',
  },
  {
    id: 'tip-local',
    title: 'Learn the local basics',
    body: 'A few words of the local language and the emergency number go a long way.',
  },
  {
    id: 'tip-trust',
    title: 'Trust your instinct',
    body: 'If a meet, a price or a person feels off, leave. You never owe anyone an explanation.',
  },
]

export const DEALS = [
  {
    id: 'deal-lodge',
    title: 'Lakeside lodge, two nights',
    partner: 'Kivu Shore Lodge',
    price: 180,
    was: 240,
    blurb: 'Member rate on a lake-view room with breakfast included.',
  },
  {
    id: 'deal-safari',
    title: 'Half-day game drive',
    partner: 'Rift Valley Safaris',
    price: 95,
    was: 130,
    blurb: 'A guided drive with park fees and hotel pickup covered.',
  },
  {
    id: 'deal-spa',
    title: 'Arrival spa & massage',
    partner: 'Umurava Wellness',
    price: 60,
    was: 85,
    blurb: 'Land, unwind — a 90-minute massage booked at your hotel.',
  },
  {
    id: 'deal-flight',
    title: 'Regional flight bundle',
    partner: 'Skyway Air',
    price: 220,
    was: 310,
    blurb: 'A flexible return fare across participating regional routes.',
  },
  {
    id: 'deal-tour',
    title: 'Guided old-town tour',
    partner: 'City Story Walkers',
    price: 25,
    was: 40,
    blurb: 'A three-hour walking tour with tastings and a local guide.',
  },
  {
    id: 'deal-dinner',
    title: 'Rooftop dinner for two',
    partner: 'Hillside Kitchen',
    price: 70,
    was: 100,
    blurb: 'A set menu with a welcome drink and a sunset table.',
  },
]

export const TESTIMONIALS = [
  {
    id: 'test-1',
    quote: 'I announced my trip a week early and had dinner plans before I even landed.',
    name: 'Aline',
    role: 'Member, Kigali',
  },
  {
    id: 'test-2',
    quote: 'The travel buddies group turned a solo work trip into a proper weekend.',
    name: 'Daniel',
    role: 'Member, Nairobi',
  },
  {
    id: 'test-3',
    quote: 'Booking the itinerary through the app meant one less thing to organise.',
    name: 'Sofia',
    role: 'Member, Lisbon',
  },
]

export const TRAVEL_STRIP = [
  { id: 'strip-1', caption: 'Sunrise over Lake Kivu' },
  { id: 'strip-2', caption: 'Volcanoes above the mist' },
  { id: 'strip-3', caption: 'Old town, golden hour' },
  { id: 'strip-4', caption: 'Reef water, clear as glass' },
]

export const BUDGETS = [
  { key: 'all', label: 'Any budget', max: Infinity },
  { key: 'low', label: 'Under ₣120 a day', max: 120 },
  { key: 'mid', label: 'Under ₣300 a day', max: 300 },
  { key: 'high', label: 'Premium', max: Number.MAX_SAFE_INTEGER },
]

export const TRAVELERS = [
  { key: 'all', label: 'Anyone' },
  { key: 'solo', label: 'Solo' },
  { key: 'couple', label: 'Couples' },
  { key: 'friends', label: 'Friends' },
  { key: 'family', label: 'Family' },
]
