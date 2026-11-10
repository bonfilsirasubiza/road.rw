import api from './client'

export const PERMISSION_OPTIONS = [
  { value: 'VIEW', label: 'View profile' },
  { value: 'MANAGE_PROFILE', label: 'Edit profile' },
  { value: 'SCHEDULE_APPOINTMENTS', label: 'Schedule appointments' },
  { value: 'STATUS', label: 'Update status' },
  { value: 'COMMUNICATE', label: 'Communicate on my behalf' },
  { value: 'VIEW_ACTIVITY', label: 'See audit activity' },
  { value: 'FULL_MANAGEMENT', label: 'Full management' },
]

export const STATUS_FILTERS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'EXPIRED', label: 'Expired' },
  { value: 'DECLINED', label: 'Declined' },
  { value: 'REVOKED', label: 'Revoked' },
]

export const OPERATIONAL_STATUS_OPTIONS = [
  'AVAILABLE',
  'BUSY',
  'AWAY',
  'AVAILABLE_FOR_APPOINTMENT',
  'UNAVAILABLE',
  'TEMPORARILY_INACTIVE',
  'PAUSED',
]

const roadManagerApi = {
  managed: () => api.get('/road-manager/managed'),
  owners: () => api.get('/road-manager/owners'),
  overview: () => api.get('/road-manager/overview'),
  requestsReceived: () => api.get('/road-manager/requests/received'),
  activity: () => api.get('/road-manager/activity'),
  linkActivity: (id) => api.get(`/road-manager/authorizations/${id}/activity`),
  searchOwners: (query) => api.get('/road-manager/owners/search', { params: { q: query } }),
  viewProfile: (ownerId) => api.get(`/road-manager/profiles/${ownerId}`),
  requestPermission: (ownerId, permissions) =>
    api.post('/road-manager/requests', { ownerId, permissions }),
  respond: (id, allow) => api.put(`/road-manager/requests/${id}/respond`, { allow }),
  withdraw: (id) => api.put(`/road-manager/requests/${id}/withdraw`),
  bulkRespond: (ids, allow) => api.post('/road-manager/bulk/respond', { ids, allow }),
  bulkRevoke: (ids) => api.post('/road-manager/bulk/revoke', { ids }),
  bulkStatus: (ids, status) => api.put('/road-manager/bulk/status', { ids, status }),
  updatePermissions: (id, permissions) =>
    api.put(`/road-manager/authorizations/${id}/permissions`, { permissions }),
  revoke: (id) => api.delete(`/road-manager/authorizations/${id}`),
  revokeWithReason: (id, reason) =>
    api.delete(`/road-manager/authorizations/${id}/with-reason`, { data: { reason } }),
  updateProfile: (ownerId, fields) => api.put(`/road-manager/profiles/${ownerId}`, fields),
  setStatus: (ownerId, status) =>
    api.put(`/road-manager/profiles/${ownerId}/status`, { status }),
  appointments: (id) => api.get(`/road-manager/authorizations/${id}/appointments`),
  createAppointment: (ownerId, appointment) =>
    api.post(`/road-manager/profiles/${ownerId}/appointments`, appointment),
  rescheduleAppointment: (id, scheduledAt, durationMinutes) =>
    api.put(`/road-manager/appointments/${id}/reschedule`, { scheduledAt, durationMinutes }),
  cancelAppointment: (id, reason) =>
    api.put(`/road-manager/appointments/${id}/cancel`, { reason }),
  confirmAppointment: (id) => api.put(`/road-manager/appointments/${id}/confirm`),
  announce: (ownerId, message) =>
    api.post(`/road-manager/profiles/${ownerId}/announce`, { message }),
    checkEligibility: () => api.get('/road-manager/eligibility'),
    addPerson: (data) => api.post('/road-manager/persons', data),

    // Contextual chat prompts (why was I added / why was access revoked).
    chatSuggestions: (unreadOnly = false) =>
        api.get('/road-manager/chat-suggestions', { params: { unreadOnly } }),
    markChatSuggestionRead: (id) =>
        api.post(`/road-manager/chat-suggestions/${id}/read`),
}

export default roadManagerApi