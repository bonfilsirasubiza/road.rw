import api from '../api/client'

const toArray = (value) => (Array.isArray(value) ? value : [])

export function normalizeMoment(moment) {
  const author = moment?.author || {}
  const comments = toArray(moment?.comments).map((comment) => ({
    id: String(comment?.id ?? ''),
    comment: String(comment?.comment ?? ''),
    createdAt: String(comment?.createdAt ?? ''),
    author: {
      id: String(comment?.author?.id ?? ''),
      displayName: String(comment?.author?.displayName || 'Member'),
      profileImage: String(comment?.author?.profileImage || ''),
    },
  }))
  const reactions = moment?.reactions && typeof moment.reactions === 'object'
    ? Object.fromEntries(
      Object.entries(moment.reactions).map(([emoji, count]) => [
        String(emoji),
        Number(count) || 0,
      ]),
    )
    : {}

  return {
    id: String(moment?.id ?? ''),
    content: String(moment?.content ?? ''),
    imageUrl: String(moment?.imageUrl ?? ''),
    createdAt: String(moment?.createdAt ?? ''),
    isMine: Boolean(moment?.isMine),
    author: {
      id: String(author.id ?? ''),
      displayName: String(author.displayName || 'Member'),
      profileImage: String(author.profileImage || ''),
      city: String(author.city || ''),
      country: String(author.country || ''),
      verified: Boolean(author.verified || author.blueTick),
    },
    reactions,
    reactionCount: Math.max(0, Number(moment?.reactionCount) || 0),
    myReaction: moment?.myReaction == null ? '' : String(moment.myReaction),
    comments,
  }
}

export async function getMomentFeed() {
  const { data } = await api.get('/moments')
  return toArray(data?.moments)
    .map(normalizeMoment)
    .filter((moment) => moment.id)
}
