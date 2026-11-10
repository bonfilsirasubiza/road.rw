import api from './client'

/** Ephemeral stories: 24h TTL, subscription-gated extension. */

/** Publish a story. `payload` = { mediaUrl, mediaType, caption, musicTrack }. */
export const publishStory = (payload) => api.post('/stories', payload).then((r) => r.data)

/** The live carousel (stories still active now). */
export const listActiveStories = () => api.get('/stories').then((r) => r.data)

/** The current member's own active story, or null. */
export const myStory = () => api.get('/stories/mine').then((r) => r.data).catch(() => null)

/**
 * Extend a story past its natural 24h expiry. Throws an axios error with
 * status 402 for a non-paid member so the caller can raise the paywall.
 */
export const extendStory = (id) => api.put(`/stories/${id}/extend`).then((r) => r.data)

export const deleteStory = (id) => api.delete(`/stories/${id}`)

/** Mark a story as viewed by the current user. */
export const viewStory = (id) => api.post(`/stories/${id}/view`).then((r) => r.data)

/** Toggle/update a reaction on a story; sending the same emoji removes it. */
export const reactToStory = (id, emoji) => api.post(`/stories/${id}/reactions`, { emoji }).then((r) => r.data)

export const removeStoryReaction = (id) => api.delete(`/stories/${id}/reactions`)
