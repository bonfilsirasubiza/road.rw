export const SERVICE_CATEGORIES = [
  { value: 'WELLNESS', label: 'Wellness' },
  { value: 'MASSAGE', label: 'Massage (spa / relaxation)' },
  { value: 'COUPLE_EXPERIENCE', label: 'Couple Experiences (non-sexual)' },
  { value: 'EVENTS', label: 'Events' },
  { value: 'SOCIAL_ACTIVITIES', label: 'Social Activities' },
  { value: 'TRAVEL_EXPERIENCES', label: 'Travel Experiences' },
  { value: 'CULTURAL_EXPERIENCES', label: 'Cultural Experiences' }
]

export const CATEGORY_LABELS = Object.fromEntries(SERVICE_CATEGORIES.map((c) => [c.value, c.label]))