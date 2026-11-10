/**
 * Swappable story storage: uploading an asset and publishing a story.
 *
 * Mirrors the provider pattern used by `services/idVerification.js` so the app
 * can run on the mock adapter today and swap in a real backend later:
 *
 *   setStoryStorageProvider({
 *     async upload(asset) { ... return { url, kind } },
 *     async publish(story) { ... return { id, ...story } },
 *   })
 *
 * Nothing here talks to the network; the mock resolves after a short delay and
 * hands back an object URL (or the supplied data URL) so the UI can show the
 * asset immediately (optimistic share).
 */

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export const MockStoryStorageProvider = {
  async upload(asset = {}) {
    await delay(350)
    const kind = asset.kind || 'image'
    if (asset.dataUrl) return { url: asset.dataUrl, kind }
    if (asset.file) {
      const url = typeof URL !== 'undefined' && URL.createObjectURL ? URL.createObjectURL(asset.file) : ''
      return { url, kind }
    }
    return { url: '', kind }
  },

  async publish(story = {}) {
    await delay(200)
    return {
      id: story.id || `story-${Date.now()}`,
      ...story,
      createdAt: story.createdAt || new Date().toISOString(),
    }
  },
}

/**
 * Real backend provider: publishes to POST /api/stories (24h TTL server-side).
 *
 * `upload` keeps the optimistic object-URL behaviour so the editor still shows
 * the asset instantly — there is no member media-upload endpoint yet, so the
 * asset is not re-hosted. `publish` maps the editor payload onto the backend's
 * story shape and returns the server row (with its real id + expiry).
 */
export function createApiStoryProvider(apiStories) {
  return {
    async upload(asset = {}) {
      return MockStoryStorageProvider.upload(asset)
    },
    async publish(story = {}) {
      const mediaType = story.type === 'video' ? 'VIDEO' : 'IMAGE'
      return apiStories.publishStory({
        mediaUrl: story.mediaUrl,
        mediaType,
        caption: story.caption || '',
        musicTrack: story.music && story.music !== 'none' ? story.music : null,
        durationDays: story.durationDays || 1,
        visibility: story.visibility || 'public',
      })
    },
  }
}

let activeProvider = MockStoryStorageProvider

export function setStoryStorageProvider(provider) {
  activeProvider = provider || MockStoryStorageProvider
}

export function getActiveStoryStorageProvider() {
  return activeProvider
}

export function uploadStoryAsset(asset) {
  return activeProvider.upload(asset)
}

export function publishStory(story) {
  return activeProvider.publish(story)
}
