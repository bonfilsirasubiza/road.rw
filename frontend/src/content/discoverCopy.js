/**
 * All member-facing text for the Discover page, in one place.
 *
 * Translation-ready: every string is a literal with `{placeholder}` tokens
 * (e.g. `{firstName}`, `{count}`, `{name}`, `{community}`, `{date}`). Use
 * `fill()` to interpolate. Copy principles: warm not pushy; real numbers only;
 * one clear next step per section; no fake urgency, guilt or countdowns; no
 * emojis; at most one exclamation mark per screen; simple words.
 */

export const discoverCopy = {
  greeting: {
    morning: 'Good morning, {firstName}',
    afternoon: 'Good afternoon, {firstName}',
    evening: 'Good evening, {firstName}',
  },

  hero: {
    title: 'Real People. Real Connections.',
    subtitle:
      'Find your match, build friendships, and be part of a global community that cares.',
    cta: 'Explore Now',
    matchChip: '{count} people are a great match for you',
    matchChipEmpty:
      'Your first matches are on the way. Add a photo to speed things up.',
    pause: 'Pause slideshow',
    play: 'Play slideshow',
    prev: 'Previous slide',
    next: 'Next slide',
    // 3.1 — each slide carries its own headline + call to action.
    slides: [
      {
        title: 'Who would you like to meet today?',
        subtitle: 'Meet people who want the same kind of connection you do.',
        cta: 'Meet people',
        href: '/matches',
      },
      {
        title: 'Find your people, near and far',
        subtitle: 'Share an interest and let a conversation begin.',
        cta: 'Explore activities',
        href: '/experiences',
      },
      {
        title: 'Every story begins with a hello',
        subtitle: 'Say hello to one person today and see where it leads.',
        cta: 'Say hello',
        href: '/discover',
      },
      {
        title: 'Do something together',
        subtitle: 'Join an activity and meet side by side, no pressure.',
        cta: 'Browse communities',
        href: '/hubs',
      },
      {
        title: 'Special connections for a brighter future',
        subtitle: 'Real people, verified profiles and shared ground.',
        cta: 'Start exploring',
        href: '/discover',
      },
    ],
  },

  // C0 — personal next-step card, copy keyed by journey state.
  nextStep: {
    label: 'Your next step',
    dismiss: 'Dismiss',
    new: {
      title: "Let's set you up, {firstName}",
      hint: 'Each step helps us surface people who want similar things. Saying hello needs an active subscription, so keep your plan ready.',
      checklist: ['Add a photo', 'Choose interests', 'Say hello to one person'],
    },
    ready: {
      title: 'You have {count} great matches. Say hello to one today.',
      hint: 'They are waiting to hear from you. Introductions are included with an active subscription.',
    },
    active: {
      title: '{name} replied. Continue the conversation.',
      titleNoName: 'A conversation is waiting. Continue it.',
      cta: 'Continue the conversation',
      hint: 'Pick up where the last message left off.',
    },
    returning: {
      title: 'Welcome back, {firstName}. Here is what is new since {date}.',
      cta: 'See what is new',
      hint: 'Jump back in where you left off.',
    },
    noMatches: {
      title: "We're still finding your people",
      hint: 'Small tweaks help us find your people.',
      actions: ['Add photos', 'Widen distance', 'Update preferences'],
    },
  },

  sections: {
    featuredMembers: {
      title: 'Featured Members',
      subtitle: 'People who share your values',
      empty: 'Your first matches will appear here.',
    },
    // C3 — the main results region: a plain count of who is shown, a sort
    // control, and the per-card compatibility score tag.
    results: {
      title: 'People you may click with',
      subtitle: 'People who share your values',
      count: '{count} people match your criteria',
      countOne: '1 person matches your criteria',
      countFiltered: 'Showing {shown} of {total}',
      sortLabel: 'Sort by',
      sort: {
        best: 'Best match',
        newest: 'Recently joined',
        name: 'Name (A–Z)',
      },
      scoreTag: '{score}% match',
      scoreTagAria: 'Compatibility {score} percent',
    },
    stories: {
      title: 'Stories',
      subtitle: 'Moments from the community',
      add: 'Your story',
      addAria: 'Add to your story',
      empty: 'Be the first to share a moment today.',
      loading: 'Loading moments',
      open: 'Open story by {name}',
      viewAll: 'View All',
      story: 'Story',
      viewer: {
        close: 'Close',
        previous: 'Previous moment',
        next: 'Next moment',
        position: 'Story {index} of {total}',
        pause: 'Pause',
        play: 'Play',
        replyPlaceholder: 'Send a reply',
        replyTooltip: 'Replies are coming soon',
        noMediaTitle: 'No photo in this story',
        noMediaBody: 'This member has not added an image yet. Tap Next to keep watching.',
      },
    },
    communities: {
      title: 'Popular Communities',
      subtitle: 'Find your people',
      join: 'Join',
      joined: 'Joined',
      joinedToast: "You joined {name}",
      leftToast: 'You left {name}',
      joinError: 'Could not update your membership. Please try again.',
      seeAll: 'See all communities',
      members: 'members',
      empty: 'Communities are forming. Check back soon.',
    },
    activities: {
      title: 'Upcoming Activities',
      subtitle:
        'Do something together: the easiest way to meet someone is side by side.',
      viewDetails: 'View Details',
      join: 'Join',
      joined: 'Joined',
      book: 'Book',
      free: 'Free',
      joinedToast: "You're going to {title}",
      going: '{count} Going',
      spots: '{count} spots left',
      empty: 'No activities scheduled yet. Check back soon.',
      emptyInterest: 'Nothing here yet for {interest}.',
    },
    interests: {
      title: 'Explore by interest',
      subtitle: 'Discover activities and travel around what you love.',
      filterAria: 'Filter by {interest}',
      empty: 'Nothing here yet for {interest}.',
      emptyHint: 'Clear the filter to see everyone.',
      showAll: 'Show all',
    },
    howItWorks: {
      title: 'How it works',
      subtitle: 'Three steps from hello to something real',
      steps: [
        { icon: 'user', title: 'Show who you are', body: 'Add a photo and a few interests so people get a real sense of you.' },
        { icon: 'handshake', title: 'Meet through shared ground', body: 'We surface people who want the same kind of connection you do.' },
        { icon: 'sparkles', title: 'Do something together', body: 'Share an activity: meeting side by side is the easiest first step toward a special connection.' },
      ],
    },
    safeByDesign: {
      title: 'Safe by design',
      subtitle: 'A space you can trust, from the first hello',
      items: [
        { icon: 'badge', title: 'Verified profiles', body: 'Badges show who has passed verification, so you know who you are meeting.' },
        { icon: 'shield', title: 'One-tap block and report', body: 'Remove anyone from your experience instantly, at any time.' },
        { icon: 'users', title: 'Group events first', body: 'Meet in public, low-pressure settings and let trust grow naturally.' },
      ],
      link: 'Safety tips',
    },
    closing: {
      title: 'Special connections for a brighter future',
      subtitle:
        'Every introduction starts with one hello. Reach out, share an activity, and let the community do the rest.',
      cta: 'Start exploring',
      stats: { members: 'Members', countries: 'Countries', cities: 'Cities', connections: 'Connections' },
    },
  },

  // Right rail.
  rail: {
    profile: {
      activeNow: 'Active now',
      compatibilityLabel: 'Compatibility Score',
      compatibilityGreat: "You're a great match!",
      compatibilityAria: 'Compatibility score {score} percent',
      viewMatches: 'View My Matches',
      completeProfile: 'Complete your profile',
    },
    quickActions: {
      title: 'Quick actions',
      completeProfile: { title: 'Complete Profile', hint: 'Increase your visibility' },
      updatePreferences: { title: 'Update Preferences', hint: 'Find better matches' },
      createStory: { title: 'Create a Story', hint: 'Share your moments' },
      exploreCommunities: { title: 'Explore Communities', hint: 'Join your interests' },
    },
    promo: {
      title: 'Better Connections Bigger Dreams',
      body: 'Join premium and unlock exclusive features.',
      cta: 'Upgrade Now',
      notNow: 'Not now',
    },
    onlineFriends: {
      title: 'Online now',
      chat: 'Chat',
      empty: 'No friends online right now',
      findPeople: 'Find people',
    },
    connections: {
      title: 'Your connections',
      empty: 'No conversations yet.',
      findPeople: 'Find people',
      openChat: 'Open chat',
    },
    rewards: {
      title: 'Rewards summary',
      pointsLabel: 'Reward points',
      levelLabel: 'Level {level}',
      toNextLevel: '{percent}% to next level',
      walletLabel: 'Wallet',
      viewRewards: 'View Rewards',
    },
    suggestions: {
      communitiesTitle: 'Suggested Communities',
      activitiesTitle: 'Activities to Explore',
      join: 'Join',
      members: 'members',
    },
  },

  filters: {
    all: 'All',
    nearby: 'Nearby',
    newMembers: 'New Members',
    onlineNow: 'Online Now',
    similarInterests: 'Similar Interests',
    topRated: 'Top Rated',
  },

  buttons: {
    sayHello: 'Say hello',
    joinCommunity: 'Join this community',
    joined: 'Joined',
    saveSpot: 'Save my spot',
    seeWhyWeMatch: 'See why we match',
    viewAll: 'View All',
    viewDetails: 'View Details',
  },

  memberMenu: {
    sayHello: 'Say hello',
    block: 'Block',
    report: 'Report',
    hide: 'Hide',
    undo: 'Undo',
  },

  confirmations: {
    block: 'Block {name}? They will no longer appear in your Discover results.',
    report: 'Report {name}? Our safety team will review it.',
    hide: 'Hidden. We will show fewer profiles like this.',
  },

  errors: {
    generic: 'This section could not load right now.',
    retry: 'Retry',
    offline: "You're offline. Some things may not load.",
  },

toasts: {
    saved: 'Saved to your favourites',
    joined: 'You joined {community}. Welcome!',
    hello: 'Hello sent to {name}. Good luck!',
    pendingApproval: 'Joining {name} is pending approval',
    joiningSoon: 'Joining communities is coming soon',
    undoHide: 'Hidden',
},

  empty: {
    noMatches: {
      title: 'Your first matches will appear here.',
      description:
        'Add a few photos and interests to help us find your people.',
      action: 'Complete my profile',
    },
    stories: 'Be the first to share a moment today.',
  },

  safety: {
    firstHelloTip: 'Meet in public places and tell a friend.',
    takeBreak: 'Take a break from Discover',
  },

  help: {
    open: 'Help',
    title: 'Help & tips',
    close: 'Close help',
    journeyTitle: 'Your journey',
    journeys: {
      new: 'Add a photo and a few interests so we can find your people.',
      noMatches: 'Widen your filters - new members join every day.',
      ready: 'Say hello to one match today; a short message goes a long way.',
      active: 'You have a conversation going - reply to keep it warm.',
      returning: 'Welcome back. Here is what is new since your last visit.',
    },
    matchingTitle: 'How matching works',
    matchingPoints: [
      'We compare your interests, values and preferences.',
      'We score every member on how well those line up.',
      'The highest scores appear first in your results.',
    ],
    safety: 'Safety Center',
    contact: 'Contact support',
    reportTitle: 'Report a problem',
    reportPage: 'Page',
    reportBrowser: 'Browser',
    reportMessage: 'What happened?',
    reportPlaceholder: 'Tell us what went wrong',
    reportSubmit: 'Send report',
    reportSent: 'Thanks - your report was sent.',
    reportFallback: 'We could not send this yet. Please email {email}.',
    reportRequired: 'Please describe the problem first.',
    takeTour: 'Take the tour',
  },

  tour: {
    title: 'Welcome to Discover',
    stepLabel: 'Step {current} of {total}',
    next: 'Next',
    back: 'Back',
    skip: 'Skip',
    done: 'Got it',
    close: 'Close tour',
    steps: [
      { title: 'Search', body: 'Find people, communities and activities from the search bar.' },
      { title: 'Your matches', body: 'These are the members who match you best. Say hello to start.' },
      { title: 'Stories', body: 'Tap a story to see what the community is sharing right now.' },
      { title: 'Quick actions', body: 'Complete your profile, update preferences or share a story in one tap.' },
    ],
  },

  milestones: {
    firstPhoto: 'Nice - your first photo is up.',
    firstHello: 'You sent your first hello. Good luck!',
    firstStory: 'Your first story is live.',
    profileComplete: 'Your profile is 100% complete. Nicely done.',
    levelUp: 'Level up! You reached a new rewards level.',
  },

  infoTips: {
    compatibility: 'How well this member matches your interests and preferences.',
    verified: 'Identity confirmed by ROAD.rw.',
    rewardsLevel: 'Your rewards level grows as you earn points.',
  },

  // C8 — "People you may click with": the main result list.
  people: {
    title: 'People you may click with',
    subtitle: 'Sorted so the closest matches come first.',
    showMore: 'Show more people',
    showing: 'Showing {shown} of {total} people',
    sortedShown: 'Sorted from the members shown',
    whyLabel: 'Why you match',
    seeWhy: 'See why we match',
    bothShare: 'You both share {a} and {b}.',
    oneShare: 'You both care about {a}.',
    oneShareIntention: 'You both value {a}, and are looking for {intention}.',
    strongOnly: 'Strong alignment on what matters to you.',
    sayHello: 'Say hello',
    helloSent: 'Hello sent',
    viewStory: 'View story',
    viewProfile: 'View profile',
    like: 'Like {name}',
    liked: 'Liked {name}',
    online: 'Online',
    verified: 'Verified profile',
    more: '+{count}',
    menu: 'More actions',
    block: 'Block',
    report: 'Report',
    hide: 'Hide',
    hiddenToast: 'Hidden for now.',
    undo: 'Undo',
    confirmBlock: 'Block {name}? You can undo this later in Settings.',
    metaCountries: '{count} countries',
    metaMutual: '{count} mutual',
    metaReplies: 'replies in {time}',
    empty: 'No members match yet. Try widening your filters.',
    resetFilters: 'Reset filters',
    resetLabel: 'Reset filters',
    scoreAria: 'Compatibility {score} percent',
    expandWhy: 'See why we match',
    collapseWhy: 'Hide match details',
  },

  // 3.3 — the focused "Say hello" composer opened from a match card.
  sayHelloModal: {
    title: 'Say hello to {name}',
    subtitle: 'A short, friendly first message goes a long way.',
    chips: ['Hi {name}!', 'Your profile caught my eye.', 'Would you like to chat?'],
    placeholder: 'Write a short hello…',
    send: 'Send hello',
    cancel: 'Cancel',
    emptyError: 'Add a few words before sending.',
    successTitle: 'Hello sent to {name}',
    successBody: 'If they reply, you will find it in Messages.',
    done: 'Done',
  },

  // C9 — intent header, stats strip and mark filters.
  intent: {
    greeting: 'Good to see you',
    questionToday: 'Who would you like to meet today?',
    questionTonight: 'Who would you like to meet tonight?',
    options: {
      friend: 'A friend',
      language: 'A language partner',
      listen: 'Someone who listens',
      mentor: 'A mentor',
    },
    shown: '{count} people shown',
  },
  stats: {
    title: 'Your activity',
    conversations: 'Conversations',
    peopleMet: 'People met',
    countries: 'Countries',
    hoursListening: 'Hours listening',
  },
  marks: {
    title: 'Filter by what matters',
    everyone: 'Everyone',
    count: '{label} · {count}',
    legendTitle: 'What the marks mean',
    legendNote: 'Marks are earned or shared by members, never assumed.',
    learnMore: 'Learn about safety',
    meaning: {
      WEALTH: 'Shares verified financial standing, at their chosen level.',
      GENEROUS: 'Recognised for supporting other members.',
      GENTLEMAN: 'Recognised for respectful, considerate behaviour.',
    },
  },
}

/** Greeting keyed to the hour (local time). */
export function greetingKey(date = new Date()) {
  const hour = date.getHours()
  if (hour < 12) return 'morning'
  if (hour < 18) return 'afternoon'
  return 'evening'
}

/** Replace `{token}` placeholders with values; missing tokens are left intact. */
export function fill(template, vars = {}) {
  if (typeof template !== 'string') return template
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    vars[key] != null && vars[key] !== '' ? String(vars[key]) : match,
  )
}

export default discoverCopy
