/**
 * Normalises a raw `/discover` candidate into the flat shape the result cards
 * consume, and decides whether the compatibility scores in a result set can be
 * trusted.
 *
 * The backend candidate (`DiscoverCandidate.java`) only carries a subset of the
 * fields the card layout would like; anything the server does not send is
 * normalised to an empty value ('' or []) and the card hides it — never a
 * placeholder, never a fake number.
 */

function toArray(value) {
  return Array.isArray(value) ? value : []
}

function num(value) {
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

/**
 * @typedef {Object} DiscoverCard
 * @property {string} id
 * @property {string} name
 * @property {string} city
 * @property {string} country
 * @property {string} profession
 * @property {string} heritage
 * @property {string[]} languages
 * @property {string} photoUrl
 * @property {boolean} hasStory
 * @property {boolean} isOnline
 * @property {boolean} verified
 * @property {Array<{type:string,level:number}>} marks
 * @property {number|null} score
 * @property {string[]} sharedInterests
 * @property {string} intention
 * @property {number|null} mutualCount
 * @property {number|null} countriesCount
 * @property {number|null} replyMinutes
 * @property {boolean} liked
 * @property {'none'|'sent'|'connected'} hello
 */

/** @returns {DiscoverCard} */
export function normalizeCard(c) {
  const status = c?.interactionStatus || 'NONE'
  return {
    id: String(c?.id ?? ''),
    name: c?.displayName || c?.name || 'Member',
    age: num(c?.age),
    city: c?.city || '',
    country: c?.country || '',
    profession: c?.profession || '',
    heritage: c?.heritage || '',
    languages: toArray(c?.languages).map(String),
    photoUrl: c?.profileImage || c?.photoUrl || '',
    hasStory: Boolean(c?.hasStory),
    isOnline: Boolean(c?.online ?? c?.isOnline),
    verified: Boolean(c?.blueTick),
    marks: toArray(c?.badges).map((b) => ({ type: String(b?.type ?? ''), level: Number(b?.level) || 0 })),
    score: num(c?.compatibilityPercentage),
    sharedInterests: toArray(c?.interests).map(String),
    intention: c?.intention || '',
    mutualCount: num(c?.mutualCount),
    countriesCount: num(c?.countriesCount),
    replyMinutes: num(c?.replyMinutes),
    liked: Boolean(c?.liked),
    hello: status === 'PENDING_SENT' ? 'sent' : status === 'CONNECTED' ? 'connected' : 'none',
  }
}

/**
 * A score is only worth showing when it is present and genuinely varies.
 * Missing/null scores, or the same score for every member (the classic
 * "everything is 100%" symptom), mean the number cannot be trusted — the cards
 * then hide the ring and percentage entirely.
 */
export function scoresTrustworthy(cards) {
  const scores = toArray(cards).map((c) => c?.score)
  if (scores.length === 0) return false
  if (scores.some((s) => s == null || !Number.isFinite(s))) return false
  const first = scores[0]
  return scores.some((s) => s !== first)
}

/** A shared-ground sentence from real data only, or '' when there is nothing. */
export function matchSentence(card, tmp, fill) {
  const bits = toArray(card?.sharedInterests).filter(Boolean)
  if (bits.length >= 2) {
    return fill(tmp.bothShare, { a: bits[0], b: bits[1] })
  }
  if (bits.length === 1) {
    return card.intention
      ? fill(tmp.oneShareIntention, { a: bits[0], intention: card.intention })
      : fill(tmp.oneShare, { a: bits[0] })
  }
  if (card?.score != null && card.score >= 70) return tmp.strongOnly
  return ''
}

export default { normalizeCard, scoresTrustworthy, matchSentence }
