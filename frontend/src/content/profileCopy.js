/** Warm, human copy for the My Profile surface. */
export const profileCopy = {
  title: 'My profile',
  subtitle: 'Your identity, the story you tell, and how you want to be reached.',
  preview: 'Preview as others see it',
  previewClose: 'Close preview',
  editName: 'Edit',

  completeness: {
    title: 'Profile completeness',
    body: '{done} of {total} details complete',
    done: 'All set. Your profile is complete.',
    missing: 'Add {list} to finish your profile.',
    items: {
      photo: 'a photo',
      name: 'your name',
      bio: 'a short bio',
      gender: 'your gender',
      dob: 'your date of birth',
      location: 'your city',
      languages: 'a language',
      interests: 'an interest',
      intentions: 'what you are here for',
      verified: 'identity verification',
    },
  },

  bio: {
    title: 'About you',
    placeholder: 'A sentence or two about the kind of company you enjoy.',
    counter: '{n}/160',
    saved: 'Saved',
    saving: 'Saving',
    error: 'We could not save that just now. Your previous bio is back in place.',
    empty: 'No bio yet. Tell people what makes you, you.',
  },

  stats: {
    connections: 'Connections',
    moments: 'Moments',
    bookings: 'Bookings',
    events: 'Events',
  },

  road: {
    title: 'Road Status & rewards',
    body: 'Your standing in the community, plus the wallet and perks that come with it.',
    open: 'Open rewards',
    tier: 'Road Status',
    points: 'Road Points',
    wallet: 'Road Wallet',
    withdraw: 'Withdraw',
    discounts: 'Discounts',
    toNext: '{n} pts to {level}',
    top: 'Top tier',
  },

  badges: {
    title: 'Badges',
    subtitle: 'Marks other members can see on your profile.',
    empty: 'No badges yet. Good deeds earn them.',
    manager: 'Road Manager',
    verified: 'Verified',
    trusted: 'Community trusted',
    levels: { 1: 'level {n}', 2: 'level {n}', 3: 'level {n}' },
  },

  interests: {
    title: 'My interests',
    empty: 'No interests yet.',
    add: 'Add interests',
    limit: 'You can pick up to {n} — reach out to support to change them later.',
    error: 'We could not save that. Please try again.',
  },

  intentions: {
    title: 'My intentions',
    empty: 'No intentions set.',
  },

  languages: {
    title: 'Languages',
    empty: 'No languages yet.',
    add: 'Add a language',
    note: 'Languages contribute to compatibility. You can add, but not remove, them.',
    error: 'We could not add that language. Please try again.',
  },

  info: {
    title: 'Profile information',
    note: 'Finalized during profile completion and used for compatibility.',
    gender: 'Gender',
    dob: 'Date of birth',
    country: 'Country',
    city: 'City',
    address: 'Address',
    phone: 'Phone number',
  },

  privacy: {
    title: 'Privacy',
    subtitle: 'Choose what other members can see.',
    showCity: 'Show my city on my profile',
    showAge: 'Show my age',
    discoverable: 'Let members find me in Discover',
    saved: 'Preferences saved',
    error: 'We could not save your privacy settings just now.',
  },

  account: {
    title: 'Account',
    subtitle: 'Manage how your account works.',
    signOut: 'Sign out',
    deleteTitle: 'Delete account',
    deleteBody: 'This erases your profile, points and wallet history. It cannot be undone.',
    deleteCta: 'Delete my account',
    confirmLabel: 'Type DELETE to confirm',
    confirmWord: 'DELETE',
    confirmError: 'Type DELETE exactly to confirm.',
    deleting: 'Deleting',
    deleted: 'Your deletion request has been recorded.',
    unsupported: 'Account deletion is not available on your account yet.',
  },
}

export default profileCopy
