// frontend/src/content/copy.js
//
// Central, human copy for the redesigned surfaces (landing, auth, onboarding).
// Warm and direct — written to a real person, never to "users". Components
// import from here so tone stays consistent and copy edits happen in one place.

export const brand = {
  name: 'ROAD.rw',
  tagline: 'Real connections, one road at a time.',
  // Accent line rendered in the crimson brand colour, in the unified font.
  handNote: 'You belong here.',
}

// ── Navbar ──────────────────────────────────────────────────────────────────
// EXACT order required by the design brief.
export const nav = [
  { label: 'Home', to: '/', hash: '' },
  { label: 'About', to: '/', hash: 'about' },
  { label: 'How it works', to: '/', hash: 'how-it-works' },
  { label: 'Experiences', to: '/experiences', hash: '' },
  { label: 'Community', to: '/', hash: 'community' },
  { label: 'Features', to: '/', hash: 'features' },
  { label: 'Safety', to: '/', hash: 'safety' },
]

export const auth = {
  login: {
    title: 'Welcome back',
    subtitle: 'Pick up where your road left off.',
    email: 'Email',
    password: 'Password',
    remember: 'Remember me',
    forgot: 'Forgot password?',
    submit: 'Log in',
    busy: 'Logging you in…',
    divider: 'or continue with',
    noAccount: 'New to ROAD.rw?',
    register: 'Create your account',
    errors: {
      email: 'Enter a valid email address.',
      password: 'Your password needs at least 8 characters.',
      generic: "That didn't work. Check your details and try again.",
    },
  },
  register: {
    title: 'Start your road',
    subtitle: 'A few details and you are in.',
    submit: 'Create account',
    haveAccount: 'Already have an account?',
    login: 'Log in',
  },
}

export const setup = {
  stages: ['Account', 'Profile', 'Preferences'],
  intro: {
    title: 'Let’s set up your profile',
    subtitle: 'You can change any of this later — nothing here is permanent.',
  },
  review: {
    title: 'One last look',
    subtitle: 'Everything look right? You can edit anything before you finish.',
    complete: 'Complete my profile',
    busy: 'Setting things up…',
    done: 'You’re all set — welcome to ROAD.rw.',
  },
  media: {
    account: { caption: 'You’re one step from the road.' },
    profile: { caption: 'People connect with people, not profiles.' },
    preferences: { caption: 'Tell us what makes a good day for you.' },
  },
}

// ── Landing sections ────────────────────────────────────────────────────────
export const landing = {
  hero: {
    eyebrow: 'Where real life happens',
    title: 'Meet people who feel like your people.',
    subtitle:
      'ROAD.rw is a calm, human place to find friendships, shared experiences and community — online and out in the world.',
    ctaPrimary: 'Join ROAD.rw',
    ctaSecondary: 'See how it works',
  },
  stats: [
    { value: 48, suffix: '', label: 'Countries' },
    { value: 120, suffix: 'K+', label: 'Members' },
    { value: 9500, suffix: '', label: 'Events hosted' },
    { value: 4.9, suffix: '★', label: 'Average rating', decimals: 1 },
    { value: 1200, suffix: '', label: 'Verified providers' },
  ],
  experiences: {
    title: 'Experiences you’ll remember',
    subtitle: 'Small, real gatherings — not endless feeds.',
    viewMore: 'View more experiences',
  },
  howItWorks: {
    title: 'How it works',
    subtitle: 'Four simple steps from hello to belonging.',
    steps: [
      { key: 'create', title: 'Create your profile', body: 'Tell us who you are and what you care about.' },
      { key: 'discover', title: 'Discover your people', body: 'Find members, activities and events that fit you.' },
      { key: 'connect', title: 'Connect warmly', body: 'Start a conversation built on shared ground.' },
      { key: 'meet', title: 'Meet up safely', body: 'Turn a good chat into a real moment.' },
    ],
  },
  cta: {
    title: 'Your people are already here.',
    subtitle: 'Come walk the road with us.',
    button: 'Join ROAD.rw',
  },
}

export const search = {
  placeholder: 'Search people, activities, events…',
  recent: 'Recent searches',
  clearAll: 'Clear all',
  trending: 'Trending now',
  seeAll: 'See all results',
  searching: 'Searching…',
  emptyTitle: 'No exact matches',
  searchFor: (q) => `Search for “${q}”`,
  groups: {
    people: 'People',
    activities: 'Activities',
    events: 'Events',
    communities: 'Communities',
    places: 'Places',
    moments: 'Moments',
  },
}

export default { brand, nav, auth, setup, landing, search }
