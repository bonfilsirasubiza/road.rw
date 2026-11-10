/**
 * Swappable connection requests: send a connect request (with an optional note).
 *
 * Mirrors the provider pattern used by `services/storyService.js` so the app can
 * run on the mock adapter today and swap in a real backend later:
 *
 *   setConnectionProvider({
 *     async request({ userId, note }) { ... return { id, status: 'REQUESTED' } },
 *   })
 */
import api from '../api/client'

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export const MockConnectionProvider = {
  async request({ userId, note = '' } = {}) {
    await delay(300)
    return { id: `req-${userId}-${Date.now()}`, userId: String(userId), note, status: 'REQUESTED' }
  },
}

/**
 * Live provider: a Follow is a real friend/connection request, so it survives a
 * reload and can be accepted to create a connection (which feeds the Gentleman
 * tick and the match card's follow counter).
 */
export const HttpConnectionProvider = {
  async request({ userId, note = '' } = {}) {
    const { data } = await api.post('/friends/requests', { userId, message: note })
    return {
      id: data?.id,
      userId: String(data?.recipientId ?? userId),
      note,
      status: data?.status ?? 'PENDING',
    }
  },
}

let activeProvider = HttpConnectionProvider

export function setConnectionProvider(provider) {
  activeProvider = provider || MockConnectionProvider
}

export function getActiveConnectionProvider() {
  return activeProvider
}

export function requestConnection(payload) {
  return activeProvider.request(payload)
}
