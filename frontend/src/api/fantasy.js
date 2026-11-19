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

// ---------------------------------------------------------------------------
// Fantasy Centre expansion: dashboard, profile, journal, collections, planner,
// matches, assistant and safety. All calls are user-scoped by the backend.
// ---------------------------------------------------------------------------

export function getFantasyDashboard() {
  return api.get('/fantasy/dashboard').then((r) => r.data)
}

export function getFantasyProfile() {
  return api.get('/fantasy/profile').then((r) => r.data)
}

export function saveFantasyProfile(payload) {
  return api.put('/fantasy/profile', payload).then((r) => r.data)
}

export function pauseFantasyProfile() {
  return api.post('/fantasy/profile/pause').then((r) => r.data)
}

export function resumeFantasyProfile() {
  return api.post('/fantasy/profile/resume').then((r) => r.data)
}

export function previewFantasyProfile() {
  return api.get('/fantasy/profile/preview').then((r) => r.data)
}

export function listJournal() {
  return api.get('/fantasy/journal').then((r) => r.data)
}

export function createJournalEntry(payload) {
  return api.post('/fantasy/journal', payload).then((r) => r.data)
}

export function updateJournalEntry(id, payload) {
  return api.put(`/fantasy/journal/${id}`, payload).then((r) => r.data)
}

export function deleteJournalEntry(id) {
  return api.delete(`/fantasy/journal/${id}`).then((r) => r.data)
}

export function listCollections() {
  return api.get('/fantasy/collections').then((r) => r.data)
}

export function getCollection(id) {
  return api.get(`/fantasy/collections/${id}`).then((r) => r.data)
}

export function createCollection(payload) {
  return api.post('/fantasy/collections', payload).then((r) => r.data)
}

export function updateCollection(id, payload) {
  return api.put(`/fantasy/collections/${id}`, payload).then((r) => r.data)
}

export function deleteCollection(id) {
  return api.delete(`/fantasy/collections/${id}`).then((r) => r.data)
}

export function addCollectionItem(collectionId, experienceId) {
  return api.post(`/fantasy/collections/${collectionId}/items/${experienceId}`).then((r) => r.data)
}

export function removeCollectionItem(collectionId, experienceId) {
  return api.delete(`/fantasy/collections/${collectionId}/items/${experienceId}`).then((r) => r.data)
}

export function listPlans(params = {}) {
  return api.get('/fantasy/plans', { params }).then((r) => r.data)
}

export function createPlan(payload) {
  return api.post('/fantasy/plans', payload).then((r) => r.data)
}

export function updatePlan(id, payload) {
  return api.put(`/fantasy/plans/${id}`, payload).then((r) => r.data)
}

export function deletePlan(id) {
  return api.delete(`/fantasy/plans/${id}`).then((r) => r.data)
}

export function consentPlan(id) {
  return api.post(`/fantasy/plans/${id}/consent`).then((r) => r.data)
}

export function confirmPlan(id) {
  return api.post(`/fantasy/plans/${id}/confirm`).then((r) => r.data)
}

export function completePlan(id) {
  return api.post(`/fantasy/plans/${id}/complete`).then((r) => r.data)
}

export function cancelPlan(id) {
  return api.post(`/fantasy/plans/${id}/cancel`).then((r) => r.data)
}

export function listMatches() {
  return api.get('/fantasy/matches').then((r) => r.data)
}

export function refreshMatches() {
  return api.post('/fantasy/matches/refresh').then((r) => r.data)
}

export function saveMatch(id) {
  return api.post(`/fantasy/matches/${id}/save`).then((r) => r.data)
}

export function hideMatch(id) {
  return api.post(`/fantasy/matches/${id}/hide`).then((r) => r.data)
}

export function removeMatch(id) {
  return api.delete(`/fantasy/matches/${id}`).then((r) => r.data)
}

export function blockMatch(id) {
  return api.post(`/fantasy/matches/${id}/block`).then((r) => r.data)
}

export function reportMatch(id, reason) {
  return api.post(`/fantasy/matches/${id}/report`, { reason }).then((r) => r.data)
}

export function askFantasyAssistant(message) {
  return api.post('/fantasy/assistant', { message }).then((r) => r.data)
}

export function getFantasySafety() {
  return api.get('/fantasy/safety').then((r) => r.data)
}

export function acknowledgeFantasySafety() {
  return api.post('/fantasy/safety/acknowledge').then((r) => r.data)
}
