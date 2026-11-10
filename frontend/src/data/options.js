export const GENDER_OPTIONS = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'NON_BINARY', label: 'Non-binary' },
  { value: 'UNDISCLOSED', label: 'Undisclosed' }
]

export const BRING_OPTIONS = [
  { value: 'MEANINGFUL_RELATIONSHIP', label: 'Find a meaningful relationship' },
  { value: 'MARRIAGE_PARTNER', label: 'Find a marriage partner' },
  { value: 'MEET_NEW_PEOPLE', label: 'Meet new people' },
  { value: 'INTERNATIONAL_CONNECTIONS', label: 'Make international connections' },
  { value: 'DISCOVER_EXPERIENCES', label: 'Discover experiences' },
  { value: 'OFFER_EXPERIENCES_SERVICES', label: 'Offer experiences/services' }
]

export const INTENTION_OPTIONS = [
  { value: 'MARRIAGE', label: 'Marriage' },
  { value: 'SERIOUS_RELATIONSHIP', label: 'Serious relationship' },
  { value: 'DATING', label: 'Dating' },
  { value: 'FRIENDSHIP', label: 'Friendship' },
  { value: 'COMPANIONSHIP', label: 'Companionship' },
  { value: 'LONG_DISTANCE', label: 'Long-distance relationship' },
  { value: 'DIASPORA_CONNECTION', label: 'Diaspora connection' },
  { value: 'CULTURAL_EXCHANGE', label: 'Cultural exchange' },
  { value: 'SHARED_EXPERIENCES', label: 'Shared experiences' }
]

export const GEO_SCOPES = [
  { value: 'LOCAL', label: 'Local' },
  { value: 'NATIONAL', label: 'National' },
  { value: 'REGIONAL', label: 'Regional' },
  { value: 'DIASPORA', label: 'Diaspora' },
  { value: 'CROSS_BORDER', label: 'Cross-Border' },
  { value: 'INTERCONTINENTAL', label: 'Intercontinental' },
  { value: 'GLOBAL', label: 'Global' }
]

export const INTEREST_OPTIONS = [
  'Travel', 'Food', 'Photography', 'Music', 'Sports', 'Books', 'Cooking',
  'Art', 'Film', 'Dance', 'Hiking', 'Fitness', 'Languages', 'Volunteering',
  'Technology', 'Fashion', 'Nature', 'Gaming', 'Writing', 'Culture'
]

export const LANGUAGES = [
  'English', 'French', 'Spanish', 'Portuguese', 'Arabic', 'Swahili',
  'Kinyarwanda', 'Mandarin', 'Hindi', 'Italian', 'German', 'Japanese',
  'Korean', 'Yoruba', 'Wolof', 'Twi', 'Dutch', 'Russian', 'Turkish',
  'Amharic', 'Zulu', 'Igbo', 'Hausa', 'Gujarati', 'Other'
]

export const BRING_YOU_HERE_LABELS = Object.fromEntries(BRING_OPTIONS.map((o) => [o.value, o.label]))
export const INTENTION_LABELS = Object.fromEntries(INTENTION_OPTIONS.map((o) => [o.value, o.label]))
export const GEO_SCOPE_LABELS = Object.fromEntries(GEO_SCOPES.map((o) => [o.value, o.label]))
export const GENDER_LABELS = Object.fromEntries(GENDER_OPTIONS.map((o) => [o.value, o.label]))