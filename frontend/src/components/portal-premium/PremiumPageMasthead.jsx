import { PremiumPageHero, PremiumVisualCollage } from './PremiumUI'

const IMG = '/assets/images/'

const COLLAGE = [
  `${IMG}1529156069898-49953e39b3ac.jpg`,
  `${IMG}1516589178581-6cd7833ae3b2.jpg`,
  `${IMG}1529634597503-139d3726fed5.jpg`,
]

const VISUALS = {
  matches: [`${IMG}1529156069898-49953e39b3ac.jpg`, `${IMG}1516589178581-6cd7833ae3b2.jpg`, `${IMG}1529634597503-139d3726fed5.jpg`],
  moments: [`${IMG}1522673607200-164d1b6ce486.jpg`, `${IMG}1529156069898-49953e39b3ac.jpg`, `${IMG}1519677100203-a0e668c92439.jpg`],
  profile: [`${IMG}1494790108377-be9c29b29330.jpg`, `${IMG}1529156069898-49953e39b3ac.jpg`, `${IMG}1531545514256-b1400bc00f31.jpg`],
  member: [`${IMG}1516589178581-6cd7833ae3b2.jpg`, `${IMG}1529634597503-139d3726fed5.jpg`, `${IMG}1494774157365-9e04c6720e47.jpg`],
  search: [`${IMG}1517248135467-4c7edcad34c4.jpg`, `${IMG}1543269865-cbf427effbad.jpg`, `${IMG}1500534314209-a25ddb2bd429.jpg`],
  preferences: [`${IMG}1544161515-4ab6ce6db874.jpg`, `${IMG}1519671482749-fd09be7ccebf.jpg`, `${IMG}1506157786151-b8491531f063.jpg`],
  experiences: [`${IMG}1517248135467-4c7edcad34c4.jpg`, `${IMG}1504674900247-0877df9cc836.jpg`, `${IMG}1469854523086-cc02fe5d8800.jpg`],
  events: [`${IMG}1470229722913-7c0e2dbbafd3.jpg`, `${IMG}1511795409834-ef04bbd61622.jpg`, `${IMG}1506157786151-b8491531f063.jpg`],
  bookings: [`${IMG}1566073771259-6a8506099945.jpg`, `${IMG}1544161515-4ab6ce6db874.jpg`, `${IMG}1533130061792-64b345e4a833.jpg`],
  communities: [`${IMG}1543269865-cbf427effbad.jpg`, `${IMG}1521737604893-d14cc237f11d.jpg`, `${IMG}1517248135467-4c7edcad34c4.jpg`],
  hubs: [`${IMG}1519501025264-65ba15a82390.jpg`, `${IMG}1488646953014-85cb44e25828.jpg`, `${IMG}1533130061792-64b345e4a833.jpg`],
  'city-hubs': [`${IMG}1488646953014-85cb44e25828.jpg`, `${IMG}1500534314209-a25ddb2bd429.jpg`, `${IMG}1544161515-4ab6ce6db874.jpg`],
  marketplace: [`${IMG}1522202176988-66273c2fd55f.jpg`, `${IMG}1504674900247-0877df9cc836.jpg`, `${IMG}1529156069898-49953e39b3ac.jpg`],
  wallets: [`${IMG}1566073771259-6a8506099945.jpg`, `${IMG}1504674900247-0877df9cc836.jpg`, `${IMG}1517248135467-4c7edcad34c4.jpg`],
  passport: [`${IMG}1469854523086-cc02fe5d8800.jpg`, `${IMG}1488646953014-85cb44e25828.jpg`, `${IMG}1500534314209-a25ddb2bd429.jpg`],
  subscription: [`${IMG}1521737604893-d14cc237f11d.jpg`, `${IMG}1543269865-cbf427effbad.jpg`, `${IMG}1517248135467-4c7edcad34c4.jpg`],
  rewards: [`${IMG}1506157786151-b8491531f063.jpg`, `${IMG}1470229722913-7c0e2dbbafd3.jpg`, `${IMG}1529156069898-49953e39b3ac.jpg`],
  'road-manager': [`${IMG}1521737604893-d14cc237f11d.jpg`, `${IMG}1543269865-cbf427effbad.jpg`, `${IMG}1519677100203-a0e668c92439.jpg`],
  safety: [`${IMG}1511632765486-a01980e01a18.jpg`, `${IMG}1529156069898-49953e39b3ac.jpg`, `${IMG}1543269865-cbf427effbad.jpg`],
  'safety-report': COLLAGE,
  'safety-policy': COLLAGE,
  reports: COLLAGE,
  help: [`${IMG}1517248135467-4c7edcad34c4.jpg`, `${IMG}1521737604893-d14cc237f11d.jpg`, `${IMG}1543269865-cbf427effbad.jpg`],
  advertisement: [`${IMG}1522202176988-66273c2fd55f.jpg`, `${IMG}1470229722913-7c0e2dbbafd3.jpg`, `${IMG}1543269865-cbf427effbad.jpg`],
  fantasy: [`${IMG}1519671482749-fd09be7ccebf.jpg`, `${IMG}1531545514256-b1400bc00f31.jpg`, `${IMG}1506157786151-b8491531f063.jpg`],
  'group-chats': [`${IMG}1521737604893-d14cc237f11d.jpg`, `${IMG}1543269865-cbf427effbad.jpg`, `${IMG}1529156069898-49953e39b3ac.jpg`],
}

const MASTHEADS = {
  matches: {
    eyebrow: 'Connections',
    title: <>People you might <em>click</em> with.</>,
    description: 'Compatibility is a conversation, not a calculation. Explore people whose paths cross yours and start something real.',
    chips: [{ label: 'Mutual interests', accent: true }, { label: 'Based on your profile' }],
    actions: [{ label: 'Discover more people', to: '/discover', primary: true }],
    visual: <PremiumVisualCollage images={COLLAGE} />,
  },
  moments: {
    eyebrow: 'Stories',
    title: <>Life, in <em>moments</em>.</>,
    description: 'Small stories, honest smiles and everyday discoveries. See what the people around you are sharing right now.',
    chips: [{ label: 'Fresh today', accent: true }, { label: 'From your community' }],
    actions: [{ label: 'Discover people', to: '/discover', primary: true }],
  },
  profile: {
    eyebrow: 'Your identity',
    title: <>This is <em>you</em>.</>,
    description: 'Your story, your interests and the details that make you unmistakably you. Keep it honest and it will open doors.',
    chips: [{ label: 'Your public story', accent: true }, { label: 'Always in your control' }],
    actions: [{ label: 'Edit profile', to: '/preferences' }],
  },
  member: {
    eyebrow: 'Member profile',
    title: <>A person behind <em>the profile</em>.</>,
    description: 'Take a moment to see the interests, stories and details that make this person who they are.',
  },
  search: {
    eyebrow: 'Search',
    title: <>Looking for <em>something</em>?</>,
    description: 'Find people, experiences and places across ROAD.NET. Every search is a chance to discover something new.',
    chips: [{ label: 'People', accent: true }, { label: 'Experiences' }, { label: 'Places' }],
  },
  preferences: {
    eyebrow: 'Preferences',
    title: <>Set your <em>direction</em>.</>,
    description: 'Tell us what matters to you and we will shape discovery around the things you actually care about.',
    chips: [{ label: 'Saved privately', accent: true }],
  },
  connection: {
    eyebrow: 'Messages',
    title: <>Good conversations <em>start here</em>.</>,
    description: 'Your private space to talk, share and get to know one another at your own pace.',
    compact: true,
  },
  experiences: {
    eyebrow: 'Experiences',
    title: <>Go somewhere <em>meaningful</em>.</>,
    description: 'Shared experiences turn strangers into friends. Browse things you can do together, near you or further afield.',
    chips: [{ label: 'Handpicked activities', accent: true }],
    visual: <PremiumVisualCollage images={[`${IMG}1517248135467-4c7edcad34c4.jpg`, `${IMG}1504674900247-0877df9cc836.jpg`, `${IMG}1469854523086-cc02fe5d8800.jpg`]} />,
  },
  events: {
    eyebrow: 'Events',
    title: <>Meet in the <em>moment</em>.</>,
    description: 'Gatherings, meetups and experiences where real connections happen face to face.',
    chips: [{ label: 'Near you', accent: true }],
  },
  bookings: {
    eyebrow: 'Bookings',
    title: <>Your plans, <em>beautifully</em> kept.</>,
    description: 'Everything you have booked in one calm place — with receipts and details always close at hand.',
  },
  communities: {
    eyebrow: 'Communities',
    title: <>Find your <em>people</em>.</>,
    description: 'Communities built around shared interests, familiar places and the joy of belonging somewhere.',
    chips: [{ label: 'Shared interests', accent: true }, { label: 'Local & global' }],
  },
  hubs: {
    eyebrow: 'City Hubs',
    title: <>Connection has a <em>place</em>.</>,
    description: 'Discover local hubs where members meet, share experiences and build something together.',
  },
  'city-hubs': {
    eyebrow: 'City Hubs',
    title: <>A city full of <em>possibility</em>.</>,
    description: 'Explore the cities where the ROAD.NET community comes together.',
  },
  marketplace: {
    eyebrow: 'Marketplace',
    title: <>Shared experiences, <em>thoughtfully</em> chosen.</>,
    description: 'Discover experiences and services from people within the network.',
  },
  wallets: {
    eyebrow: 'Wallet',
    title: <>Everything in <em>balance</em>.</>,
    description: 'Your balance, transactions and payment details — clear, simple and always within reach.',
  },
  passport: {
    eyebrow: 'Passport',
    title: <>Take your connections <em>further</em>.</>,
    description: 'Travel with the network and meet people wherever the road leads you.',
  },
  subscription: {
    eyebrow: 'Membership',
    title: <>More room for <em>connection</em>.</>,
    description: 'Choose the membership that fits your journey. Manage your plan any time, with no pressure.',
    chips: [{ label: 'Flexible plans', accent: true }],
  },
  rewards: {
    eyebrow: 'Rewards',
    title: <>Every journey <em>counts</em>.</>,
    description: 'Celebrate milestones, collect rewards and see how far you have come on ROAD.NET.',
  },
  'road-manager': {
    eyebrow: 'Road Manager',
    title: <>Help shape the <em>journey</em>.</>,
    description: 'Manage profiles, events and experiences for the community you care about.',
  },
  safety: {
    eyebrow: 'Safety & Privacy',
    title: <>Your space, <em>your rules</em>.</>,
    description: 'Control your privacy, photo visibility and the way you connect with others. Safety is part of the design.',
  },
  'safety-report': {
    eyebrow: 'Report',
    title: <>Speak up. <em>We listen.</em></>,
    description: 'If something feels wrong, tell us. Your report is handled with care and discretion.',
  },
  'safety-policy': {
    eyebrow: 'Community standards',
    title: <>A safer road for <em>everyone</em>.</>,
    description: 'The standards that keep ROAD.NET a respectful, welcoming place for every member.',
  },
  reports: {
    eyebrow: 'My reports',
    title: <>Your voice, <em>on record</em>.</>,
    description: 'Follow the status of reports you have submitted and see our responses.',
  },
  help: {
    eyebrow: 'Help Center',
    title: <>We are here to <em>help</em>.</>,
    description: 'Answers, guidance and a direct line to support whenever you need it.',
  },
  advertisement: {
    eyebrow: 'Advertisement',
    title: <>Reach the right <em>people</em>.</>,
    description: 'Create a campaign that speaks to the community in a way that feels natural and respectful.',
  },
  fantasy: {
    eyebrow: 'Fantasy Centre',
    title: <>Imagine the <em>possibilities</em>.</>,
    description: 'A private, consent-first space to explore ideas, plans and experiences with people who share your imagination.',
    chips: [{ label: 'Consent first', accent: true }, { label: 'Private by design' }],
  },
  'group-chats': {
    eyebrow: 'Group conversations',
    title: <>Many voices, <em>one conversation</em>.</>,
    description: 'Keep the conversations with your communities organised in one place.',
  },
}

const EXCLUDED = new Set(['dashboard', 'discover', 'introduction', 'notifications', 'settings', 'connection'])

export default function PremiumPageMasthead({ page }) {
  const config = MASTHEADS[page]
  if (!config || EXCLUDED.has(page)) return null

  const images = VISUALS[page] || COLLAGE
  const visual = config.visual || <PremiumVisualCollage images={images} />

  return (
    <PremiumPageHero
      eyebrow={config.eyebrow}
      title={config.title}
      description={config.description}
      chips={config.chips || []}
      actions={config.actions || []}
      visual={visual}
      tone={config.tone || 'light'}
      className={config.compact ? 'px-masthead--compact' : ''}
    />
  )
}
