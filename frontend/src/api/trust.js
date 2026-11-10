import api from './client'

export const trustApi = {
  getMyScore: () => api.get('/trust/my-score'),
  getMyHistory: () => api.get('/trust/my-history'),
  getTrustExplanation: (userId) => api.get(`/trust/explain/${userId}`),
  // Content-protection telemetry: reports a client-observed event (screenshot
  // shortcut, DevTools, defocus, screen share) so it is auditable server-side.
  reportSecurityEvent: (payload) => api.post('/security/events', payload),
}