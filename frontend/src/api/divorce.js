import api from './client'

/**
 * Ending a connection ("divorce").
 *
 * Either person on an active connection can open a request. It changes nothing
 * on its own — the thread stays open so the two can talk it through — until the
 * respondent accepts it, or the deadline passes and the server accepts it for
 * them. Only the person who opened it can withdraw it.
 */

export const getDivorceState = (connectionId) =>
  api.get(`/connections/${connectionId}/divorce`)

export const initiateDivorce = (connectionId) =>
  api.post(`/connections/${connectionId}/divorce`)

export const cancelDivorce = (requestId) =>
  api.put(`/divorce-requests/${requestId}/cancel`)

export const acceptDivorce = (requestId) =>
  api.put(`/divorce-requests/${requestId}/accept`)

export const getDivorceRequest = (requestId) =>
  api.get(`/divorce-requests/${requestId}`)
