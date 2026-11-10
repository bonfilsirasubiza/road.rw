import { HERO_IMAGES, COVER_FALLBACK, PROMO_IMAGE, activityImageFor } from '../config/images'

export const USE_MOCKS = false

export const MOCK_HERO = [
  { id: 'hero-1', image: HERO_IMAGES[0], title: 'Real People. Real Connections.', subtitle: 'Meet verified people who want the same thing you do.', ctaLabel: 'Explore Now', ctaHref: '/discover' },
  { id: 'hero-2', image: HERO_IMAGES[1], title: 'Real People. Real Connections.', subtitle: 'From first hello to something lasting — start here.', ctaLabel: 'Explore Now', ctaHref: '/discover' },
  { id: 'hero-3', image: HERO_IMAGES[2], title: 'Real People. Real Connections.', subtitle: 'Connection built on intention, not chance.', ctaLabel: 'Explore Now', ctaHref: '/discover' },
  { id: 'hero-4', image: HERO_IMAGES[3], title: 'Real People. Real Connections.', subtitle: 'Your next chapter starts with one message.', ctaLabel: 'Explore Now', ctaHref: '/discover' },
]

export const MOCK_MEMBERS = [
  { id: 'm-1', name: 'Amara Okafor', age: 29, city: 'Kigali', country: 'Rwanda', photoUrl: HERO_IMAGES[0], isOnline: true, badge: 'verified', traits: ['Travel', 'Languages', 'Intention'], compatibility: 88, sharedGround: ['Relationship intention', 'Interests'], liked: false },
  { id: 'm-2', name: 'Leo Martinez', age: 33, city: 'Nairobi', country: 'Kenya', photoUrl: HERO_IMAGES[1], isOnline: false, badge: 'premium', traits: ['Music', 'Lifestyle'], compatibility: 81, sharedGround: ['Interests', 'Lifestyle'], liked: false },
  { id: 'm-3', name: 'Sofia Abebe', age: 27, city: 'Addis Ababa', country: 'Ethiopia', photoUrl: HERO_IMAGES[2], isOnline: true, badge: 'verified', traits: ['Food', 'Nature', 'Languages'], compatibility: 76, sharedGround: ['Languages'], liked: true },
  { id: 'm-4', name: 'Daniel Kimani', age: 31, city: 'Kampala', country: 'Uganda', photoUrl: HERO_IMAGES[3], isOnline: false, badge: null, traits: ['Sports', 'Travel'], compatibility: 72, sharedGround: ['Geographic preference'], liked: false },
]

export const MOCK_STORIES = [
  { userId: 'm-1', name: 'Amara', avatarUrl: HERO_IMAGES[0], seen: false, items: [{ id: 's-1', mediaUrl: HERO_IMAGES[0], createdAt: new Date().toISOString() }] },
  { userId: 'm-2', name: 'Leo', avatarUrl: HERO_IMAGES[1], seen: false, items: [{ id: 's-2', mediaUrl: HERO_IMAGES[1], createdAt: new Date().toISOString() }] },
  { userId: 'm-3', name: 'Sofia', avatarUrl: HERO_IMAGES[2], seen: true, items: [{ id: 's-3', mediaUrl: HERO_IMAGES[2], createdAt: new Date().toISOString() }] },
]

export const MOCK_COMMUNITIES = [
  { id: 'c-1', name: 'Diaspora & Roots', coverUrl: COVER_FALLBACK, memberCount: 12400, joinedCount: 12400, joined: false },
  { id: 'c-2', name: 'City Explorers', coverUrl: HERO_IMAGES[4], memberCount: 8200, joinedCount: 8200, joined: true },
  { id: 'c-3', name: 'Food & Culture', coverUrl: HERO_IMAGES[2], memberCount: 5600, joinedCount: 5600, joined: false },
  { id: 'c-4', name: 'Long-distance Hearts', coverUrl: HERO_IMAGES[1], memberCount: 3100, joinedCount: 3100, joined: false },
]

export const MOCK_ACTIVITIES = [
  { id: 'a-1', title: 'Sunset City Walk', startsAt: '2026-11-12T17:00:00Z', endsAt: '2026-11-12T19:00:00Z', locationName: 'Kigali Convention Centre', city: 'Kigali', price: 0, currency: 'RWF', spotsLeft: 8, goingCount: 24, imageUrl: activityImageFor({ id: 'a-1', title: 'Sunset City Walk' }) },
  { id: 'a-2', title: 'Rooftop Music Night', startsAt: '2026-11-18T19:30:00Z', endsAt: '2026-11-18T23:00:00Z', locationName: 'Nairobi CBD', city: 'Nairobi', price: 5000, currency: 'RWF', spotsLeft: 12, goingCount: 41, imageUrl: activityImageFor({ id: 'a-2', title: 'Rooftop Music Night' }) },
  { id: 'a-3', title: 'Coffee & Languages', startsAt: '2026-11-24T10:00:00Z', endsAt: '2026-11-24T12:00:00Z', locationName: 'Addis Ababa', city: 'Addis Ababa', price: 2000, currency: 'RWF', spotsLeft: 6, goingCount: 18, imageUrl: activityImageFor({ id: 'a-3', title: 'Coffee & Languages' }) },
]

export const MOCK_ONLINE_FRIENDS = [
  { id: 'm-1', name: 'Amara Okafor', avatarUrl: HERO_IMAGES[0], online: true },
  { id: 'm-3', name: 'Sofia Abebe', avatarUrl: HERO_IMAGES[2], online: true },
]

export const MOCK_REWARDS = { points: 3250, level: 2, nextLevelProgress: 65, walletBalance: 4200, currency: 'RWF' }

export const MOCK_PROFILE = { name: 'Aline Uwase', avatarUrl: HERO_IMAGES[4], status: 'Active now', profileCompletion: 78, overallCompatibility: 78 }

export const MOCK_PROMO = { image: PROMO_IMAGE, title: 'Better Connections Bigger Dreams', body: 'Join premium and unlock exclusive features.', ctaLabel: 'Upgrade Now', ctaHref: '/subscription' }
