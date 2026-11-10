import api from './client'

/**
 * Mutual end-of-connection ("divorce").
 *
 * Ending a connection is never unilateral through this path: one partner
 * requests it, the other must approve. The backend keeps the chat read-only
 * while a request is pending and only closes the connection on approval, so
 * neither side can end it alone.
 */

export const requestClosure = (connectionId, reason) =>
  api.post('/connection/closure', { connectionId, reason })

export const getClosureState = (connectionId) =>
  api.get(`/connection/closure/${connectionId}`)

export const listPendingClosures = () =>
  api.get('/connection/closure/pending')

export const approveClosure = (requestId) =>
  api.post(`/connection/closure/requests/${requestId}/approve`)

export const declineClosure = (requestId) =>
  api.post(`/connection/closure/requests/${requestId}/decline`)

/**
 * Ask to talk before deciding. Moves the request to CHAT_SUGGESTED and leaves
 * the connection open so the pair can discuss the reason in the thread.
 */
export const suggestClosureChat = (requestId) =>
  api.post(`/connection/closure/requests/${requestId}/suggest-chat`)

export const cancelClosure = (requestId) =>
  api.post(`/connection/closure/requests/${requestId}/cancel`)