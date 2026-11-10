import api from './client'

/**
 * Fantasy Centre API — every button in this section talks to the real backend
 * through these helpers. No mock data, no fabricated scores.
 *
 * List endpoints return the backend's Spring `Page` shape ({ content,
 * totalElements, totalPages, number, size }).
 */

export function listCategories() {
  return api.get('/fantasy/categories').then((r) => r.data)
}

export function browseExperiences({ categoryId, city, participation, q, page = 0, size = 20 } = {}) {
  return api
    .get('/fantasy/experiences', {
      params: { categoryId, city, participation, q, page, size },
    })
    .then((r) => r.data)
}

export function getRecommendations(limit = 6) {
  return api.get('/fantasy/recommendations', { params: { limit } }).then((r) => r.data)
}

export function getExperience(id) {
  return api.get(`/fantasy/experiences/${id}`).then((r) => r.data)
}

export function createExperience(payload) {
  return api.post('/fantasy/experiences', payload).then((r) => r.data)
}

export function updateExperience(id, payload) {
  return api.put(`/fantasy/experiences/${id}`, payload).then((r) => r.data)
}

export function archiveExperience(id) {
  return api.post(`/fantasy/experiences/${id}/archive`).then((r) => r.data)
}

export function restoreExperience(id) {
  return api.post(`/fantasy/experiences/${id}/restore`).then((r) => r.data)
}

export function deleteExperience(id) {
  return api.post(`/fantasy/experiences/${id}/delete`).then((r) => r.data)
}

export function myExperiences(status) {
  return api.get('/fantasy/mine', { params: { status } }).then((r) => r.data)
}

export function saveExperience(id) {
  return api.post(`/fantasy/experiences/${id}/save`).then((r) => r.data)
}

export function unsaveExperience(id) {
  return api.post(`/fantasy/experiences/${id}/unsave`).then((r) => r.data)
}

export function listSaved() {
  return api.get('/fantasy/saved').then((r) => r.data)
}

export function expressInterest(id, visibleToOwner = true) {
  return api.post(`/fantasy/experiences/${id}/interest`, { visibleToOwner }).then((r) => r.data)
}

export function withdrawInterest(id) {
  return api.post(`/fantasy/experiences/${id}/interest/withdraw`).then((r) => r.data)
}

export function listInterestsReceived(id) {
  return api.get(`/fantasy/experiences/${id}/interests`).then((r) => r.data)
}

export function inviteMember(id, { inviteeId, note }) {
  return api.post(`/fantasy/experiences/${id}/invitations`, { inviteeId, note }).then((r) => r.data)
}

export function respondToInvitation(id, { accept, consentConfirmed }) {
  return api
    .post(`/fantasy/invitations/${id}/respond`, { accept, consentConfirmed })
    .then((r) => r.data)
}

export function withdrawInvitation(id) {
  return api.post(`/fantasy/invitations/${id}/withdraw`).then((r) => r.data)
}

export function listInvitationsReceived() {
  return api.get('/fantasy/invitations/received').then((r) => r.data)
}

export function listInvitationsSent() {
  return api.get('/fantasy/invitations/sent').then((r) => r.data)
}

export function reportExperience(id, { reason, details }) {
  return api.post(`/fantasy/experiences/${id}/report`, { reason, details }).then((r) => r.data)
}

export function reportInvitation(id, { reason, details }) {
  return api.post(`/fantasy/invitations/${id}/report`, { reason, details }).then((r) => r.data)
}

export function setAdultOptIn(optIn) {
  return api.post('/fantasy/adult-optin', { optIn }).then((r) => r.data)
}

export function getAdultOptInStatus() {
  return api.get('/fantasy/adult-optin').then((r) => r.data)
}
