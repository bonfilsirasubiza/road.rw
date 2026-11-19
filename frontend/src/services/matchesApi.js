import api from '../api/client'

const toArray = (value) => (Array.isArray(value) ? value : [])

export function normalizeMatch(c = {}) {
  const interests = toArray(c.interests || c.traits || c.sharedGround)
    .map((i) => (typeof i === 'string' ? i : i?.label || i?.name || ''))
    .filter(Boolean)
  const badges = toArray(c.badges || c.reputationBadges).map((b) => ({
    code: String(b.code ?? b.type ?? ''),
    label: String(b.label ?? b.code ?? b.type ?? ''),
    level: Number(b.level ?? 1),
    color: String(b.color ?? ''),
    meaning: String(b.meaning ?? ''),
  }))
  return {
    id: String(c.id ?? ''),
    name: String(c.displayName || c.name || 'Member'),
    age: Number(c.age) || null,
    city: String(c.city || ''),
    country: String(c.country || ''),
    photoUrl: String(c.profileImage || c.photoUrl || ''),
    isOnline: Boolean(c.online ?? c.isOnline),
    verified: Boolean(c.blueTick ?? c.verified),
    compatibility: Math.max(0, Math.min(100, Number(c.compatibilityPercentage ?? c.compatibility) || 0)),
    interests: interests.slice(0, 6),
    sharedInterests: toArray(c.sharedInterests).map(String).slice(0, 4),
    mutualCount: Number(c.mutualCount ?? c.mutualFriends ?? c.mutuals) || 0,
    distanceKm: Number(c.distanceKm) || null,
    bio: String(c.bio || c.about || ''),
    gallery: toArray(c.gallery || c.photos).map(String).slice(0, 4),
    interactionStatus: String(c.interactionStatus || 'NONE'),
    canIntroduce: c.canIntroduce !== false,
    badges,
    likeCount: Number(c.likeCount ?? c.likesCount ?? c.likes ?? 0),
    commentCount: Number(c.commentCount ?? c.commentsCount ?? c.comments ?? 0),
    subscribeCount: Number(c.subscribeCount ?? c.subscribesCount ?? c.subscribes ?? 0),
    followCount: Number(c.followCount ?? c.followsCount ?? c.follows ?? 0),
  }
}

/**
 * Matches reuse the discover candidate feed. Swappable: replace this module's
 * `getMatches` with a dedicated `/matches` endpoint later without touching UI.
 */
export async function getMatches(params = {}) {
  const { data } = await api.get('/discover', {
    params: { page: 0, size: 24, minCompatibility: 40, ...params },
  })
  return toArray(data?.candidates).map(normalizeMatch).filter((match) => match.id)
}
