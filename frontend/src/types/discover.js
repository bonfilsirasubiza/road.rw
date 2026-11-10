/**
 * @typedef {Object} HeroSlide
 * @property {string} id
 * @property {string} image
 * @property {string} title
 * @property {string} [subtitle]
 * @property {string} [ctaLabel]
 * @property {string} [ctaHref]
 */

/**
 * @typedef {'verified' | 'premium' | null} MemberBadge
 */

/**
 * @typedef {Object} Member
 * @property {string} id
 * @property {string} name
 * @property {number | null} age
 * @property {string} city
 * @property {string} country
 * @property {string} photoUrl
 * @property {boolean} isOnline
 * @property {MemberBadge} badge
 * @property {string[]} traits
 * @property {number} compatibility
 * @property {string[]} sharedGround
 * @property {boolean} liked
 */

/**
 * @typedef {Object} StoryItem
 * @property {string} id
 * @property {string} mediaUrl
 * @property {string} createdAt
 */

/**
 * @typedef {Object} StoryGroup
 * @property {string} userId
 * @property {string} name
 * @property {string} avatarUrl
 * @property {boolean} seen
 * @property {StoryItem[]} items
 */

/**
 * @typedef {Object} Community
 * @property {string} id
 * @property {string} name
 * @property {string} coverUrl
 * @property {number} memberCount
 * @property {number} joinedCount
 * @property {boolean} joined
 */

/**
 * @typedef {Object} Activity
 * @property {string} id
 * @property {string} title
 * @property {string} startsAt
 * @property {string} endsAt
 * @property {string} locationName
 * @property {string} city
 * @property {number} price
 * @property {string} currency
 * @property {number} spotsLeft
 * @property {number} goingCount
 * @property {string} imageUrl
 */

/**
 * @typedef {Object} OnlineFriend
 * @property {string} id
 * @property {string} name
 * @property {string} avatarUrl
 * @property {boolean} online
 */

/**
 * @typedef {Object} RewardsSummary
 * @property {number} points
 * @property {number} level
 * @property {number} nextLevelProgress
 * @property {number} walletBalance
 * @property {string} currency
 */

/**
 * @typedef {Object} ProfileSummary
 * @property {string} name
 * @property {string} avatarUrl
 * @property {string | null} status
 * @property {number} profileCompletion
 * @property {number} overallCompatibility
 */

/**
 * @typedef {Object} CommunitySuggestion
 * @property {string} id
 * @property {string} name
 * @property {number} memberCount
 */

/**
 * @typedef {Object} ActivitySuggestion
 * @property {string} id
 * @property {string} title
 * @property {string} place
 */

export {}
