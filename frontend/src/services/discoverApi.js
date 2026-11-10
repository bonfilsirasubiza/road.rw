import api from '../api/client'
import { fetchContentType } from '../api/content'
import { USE_MOCKS, MOCK_HERO, MOCK_MEMBERS, MOCK_STORIES, MOCK_COMMUNITIES, MOCK_ACTIVITIES, MOCK_ONLINE_FRIENDS, MOCK_REWARDS, MOCK_PROFILE } from '../mocks/discover'
import { heroImageAt, coverFor, activityImageFor, storyImageFor, memberPhoto } from '../config/images'
import { readSeen } from '../utils/storySeen'

const BREAKDOWN_LABELS = [
  { key: 'baseline', label: 'Starting point' },
  { key: 'relationshipIntention', label: 'Relationship intention' },
  { key: 'geographicPreference', label: 'Geographic preference' },
  { key: 'interests', label: 'Interests' },
  { key: 'lifestyle', label: 'Lifestyle' },
  { key: 'languages', label: 'Languages' },
  { key: 'longDistancePreference', label: 'Long-distance preference' },
  { key: 'otherPreferences', label: 'Other preferences' },
]

function toArray(value) {
  return Array.isArray(value) ? value : []
}

function rankedDims(candidate) {
  const dims = candidate?.compatibilityBreakdown?.breakdown || {}
  return BREAKDOWN_LABELS
    .filter((item) => dims[item.key])
    .map((item) => ({
      label: item.label,
      ratio: (dims[item.key].score || 0) / Math.max(1, dims[item.key].maximum || 1),
    }))
    .sort((a, b) => b.ratio - a.ratio)
}

function normalizeMember(c, index) {
  const dims = rankedDims(c)
  const traits = toArray(c.interests).length
    ? toArray(c.interests).slice(0, 3)
    : dims.slice(0, 3).map((d) => d.label)
  return {
    id: String(c.id),
    name: c.displayName || c.name || 'Member',
    age: Number.isFinite(c.age) ? c.age : null,
    city: c.city || '',
    country: c.country || '',
    photoUrl: memberPhoto({ id: c.id, name: c.displayName, photoUrl: c.profileImage || c.backgroundImage }, index),
    isOnline: Boolean(c.online || c.isOnline),
    badge: c.blueTick ? 'verified' : (toArray(c.badges).length ? 'premium' : null),
    traits,
    compatibility: Math.round(Number(c.compatibilityPercentage) || 0),
    sharedGround: dims.filter((d) => d.ratio >= 0.6).slice(0, 4).map((d) => d.label),
    liked: Boolean(c.liked),
  }
}

export async function getHero() {
  if (USE_MOCKS) return MOCK_HERO
  try {
    const banners = await fetchContentType('BANNER')
    const slides = toArray(banners)
      .filter((b) => b && (b.title || b.body))
      .map((b, i) => ({
        id: String(b.id || `hero-${i}`),
        image: heroImageAt(i),
        title: b.title || 'Real People. Real Connections.',
        subtitle: b.body || '',
        ctaLabel: 'Explore Now',
        ctaHref: '/discover',
      }))
    return slides.length ? slides : MOCK_HERO
  } catch {
    return MOCK_HERO
  }
}

export async function getFeaturedMembers(params = {}) {
  if (USE_MOCKS) {
    return { items: MOCK_MEMBERS, total: MOCK_MEMBERS.length }
  }
  const query = { page: 0, size: 6, minCompatibility: 75, ...params }
  const { data } = await api.get('/discover', { params: query })
  const candidates = toArray(data?.candidates)
  return {
    items: candidates.map(normalizeMember),
    total: Number(data?.totalElements) || candidates.length,
  }
}

/**
 * Every story item is normalised to the same shape: a string id, an optional
 * caption, a media url (an upload, or a deterministic local seed) and a
 * timestamp. Videos keep their own url; images fall back to the seed pool.
 */
function normalizeStoryItem(item) {
  const mediaUrl = item?.mediaUrl || item?.imageUrl || ''
  return {
    id: String(item?.id ?? ''),
    content: String(item?.content ?? ''),
    mediaUrl: String(mediaUrl),
    createdAt: String(item?.createdAt ?? ''),
  }
}

/**
 * Every story group is normalised to the same shape: a string id, a name, an
 * avatar and — always — an `items` array. A partial response can never make a
 * consumer read `.items` (or `.slice`) off null.
 */
function normalizeStoryGroup(group, currentUserId) {
  const userId = String(group?.userId ?? group?.user?.id ?? '')
  return {
    userId,
    name: String(group?.name || group?.user?.displayName || 'Member'),
    avatarUrl: String(group?.avatarUrl || group?.user?.profileImage || ''),
    seen: Boolean(group?.seen),
    isOwn:
      Boolean(group?.isOwn || group?.own) ||
      (currentUserId != null && userId !== '' && userId === String(currentUserId)),
    items: toArray(group?.items).map(normalizeStoryItem),
  }
}

/** Own story first, then unseen, then seen. Stable within each band. */
function storyRank(group) {
  if (group.isOwn) return 0
  return group.seen ? 2 : 1
}

/** Normalises and orders groups: own story, unseen, then seen. */
export function orderStoryGroups(groups, currentUserId) {
  const localSeen = new Set(readSeen())
  return toArray(groups)
    .map((group, index) => {
      const normalized = normalizeStoryGroup(group, currentUserId)
      normalized.seen = normalized.seen || localSeen.has(normalized.userId)
      return { group: normalized, index }
    })
    .sort((a, b) => storyRank(a.group) - storyRank(b.group) || a.index - b.index)
    .map((entry) => entry.group)
}

export async function getStories({ currentUserId } = {}) {
  if (USE_MOCKS) return orderStoryGroups(MOCK_STORIES, currentUserId)
  const { data } = await api.get('/moments')
  const moments = toArray(data?.moments)
  const groups = new Map()
  for (const m of moments) {
    const author = m?.author || {}
    const id = author.id != null ? String(author.id) : null
    if (!id) continue
    if (!groups.has(id)) {
      groups.set(id, {
        userId: id,
        name: String(author.displayName || 'Member'),
        avatarUrl: String(author.profileImage || ''),
        seen: false,
        items: [],
      })
    }
    groups.get(id).items.push({
      id: String(m?.id ?? ''),
      content: String(m?.content ?? ''),
      mediaUrl: String(m?.imageUrl || m?.mediaUrl || ''),
      createdAt: String(m?.createdAt ?? ''),
    })
  }
  return orderStoryGroups(Array.from(groups.values()), currentUserId)
}

/**
 * Latest member moments for the Discover feed, newest first. Member uploads
 * keep their own image; text-only moments fall back to the deterministic
 * local seed pool so the grid never renders a broken tile.
 */
export async function getMoments() {
  if (USE_MOCKS) {
    return MOCK_STORIES.flatMap((g) =>
      (g.items || []).map((item) => ({
        id: item.id,
        content: '',
        imageUrl: item.mediaUrl,
        createdAt: item.createdAt,
        author: { id: g.userId, displayName: g.name, profileImage: g.avatarUrl },
        reactionCount: 0,
        commentCount: 0,
      })),
    )
  }
  const { data } = await api.get('/moments')
  return toArray(data?.moments)
    .map((m) => {
      const author = m?.author || {}
      return {
        id: String(m?.id ?? ''),
        content: m?.content || '',
        imageUrl: m?.imageUrl || storyImageFor(m),
        createdAt: m?.createdAt || '',
        author: {
          id: author.id != null ? String(author.id) : '',
          displayName: author.displayName || 'Member',
          profileImage: author.profileImage || '',
        },
        reactionCount: Number(m?.reactionCount) || 0,
        commentCount: Number(m?.commentCount) || 0,
      }
    })
    .filter((m) => m.id)
}

export async function getCommunities() {
  if (USE_MOCKS) return MOCK_COMMUNITIES
  const { data } = await api.get('/cities/hubs')
  return toArray(data)
    .map((hub) => ({
      id: String(hub.id ?? hub.name),
      name: hub.name || 'Community',
      coverUrl: coverFor(hub.name),
      memberCount: Number(hub.people ?? hub.memberCount) || 0,
      joinedCount: Number(hub.joinedCount ?? hub.joined) || 0,
      joined: Boolean(hub.joined),
    }))
    .filter((c) => c.name)
}

function slotRange(slots) {
  const times = toArray(slots)
    .map((s) => ({ start: new Date(s.startTime).getTime(), end: new Date(s.endTime).getTime() }))
    .filter((t) => !Number.isNaN(t.start))
  if (!times.length) return null
  const now = Date.now()
  const upcoming = times.filter((t) => t.start >= now).sort((a, b) => a.start - b.start)
  return upcoming[0] || [...times].sort((a, b) => b.start - a.start)[0]
}

export async function getActivities() {
  if (USE_MOCKS) return MOCK_ACTIVITIES
  const { data } = await api.get('/listings')
  return toArray(data)
    .map((l) => {
      const range = slotRange(l.slots)
      const openSpots = toArray(l.slots).filter((s) => !s.locked).length
      return {
        id: String(l.id),
        title: l.title || 'Activity',
        category: l.category || '',
        startsAt: range ? new Date(range.start).toISOString() : '',
        endsAt: range && range.end ? new Date(range.end).toISOString() : '',
        locationName: l.locationName || l.city || '',
        city: l.city || '',
        price: Number(l.price) || 0,
        currency: l.currency || 'RWF',
        spotsLeft: openSpots,
        goingCount: Number(l.goingCount ?? l.attendees) || 0,
        imageUrl: activityImageFor(l),
      }
    })
    .filter((a) => a.title)
}

export async function getOnlineFriends() {
  if (USE_MOCKS) return MOCK_ONLINE_FRIENDS
  try {
    const { data } = await api.get('/friends/overview')
    const rows = toArray(data?.friends)
    return rows.map((f) => ({
      id: String(f.id ?? f.userId),
      name: f.displayName || f.name || 'Friend',
      avatarUrl: f.profileImage || f.avatarUrl || '',
      online: Boolean(f.online ?? f.isOnline),
    }))
  } catch {
    return []
  }
}

export async function getRewards() {
  if (USE_MOCKS) return MOCK_REWARDS
  const { data } = await api.get('/rewards')
  const points = Number(data?.pointsBalance) || 0
  const nextThreshold = Number(data?.roadStatus?.nextThreshold) || 0
  const nextLevelProgress = nextThreshold > 0 ? Math.min(100, Math.round((points / nextThreshold) * 100)) : 0
  return {
    points,
    level: Number(data?.roadStatus?.level) || 1,
    nextLevelProgress,
    walletBalance: Number(data?.walletBalance) || 0,
    currency: data?.currency || 'RWF',
  }
}

export async function getProfileSummary(user) {
  if (USE_MOCKS) return MOCK_PROFILE
  let me = user
  if (!me) {
    const { data } = await api.get('/me')
    me = data
  }
  let profileCompletion = 0
  let overallCompatibility = 0
  try {
    const { data } = await api.get('/discover/profile-score')
    profileCompletion = Math.max(0, Math.min(100, Number(data?.maximumAchievable) || 0))
  } catch { /* score unavailable */ }
  try {
    const { data } = await api.get('/discover', { params: { page: 0, size: 1, minCompatibility: 0 } })
    const best = toArray(data?.candidates)[0]
    overallCompatibility = Math.round(Number(best?.compatibilityPercentage) || 0)
  } catch { /* no candidates yet */ }
  return {
    name: me?.displayName || me?.username || 'Member',
    avatarUrl: me?.profileImage || '',
    status: me?.isOnline ? 'Active now' : null,
    profileCompletion,
    overallCompatibility,
  }
}

export { normalizeMember }
