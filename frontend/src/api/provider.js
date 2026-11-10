import api from './client'

export const providerApi = {
  onboard: (payload) => api.post('/provider/onboarding', payload),
  getProfile: () => api.get('/provider/profile/me'),
  updateProfile: (payload) => api.put('/provider/profile/me', payload),
  submitVerification: (payload) => api.post('/provider/verification', payload),
  verifyPhone: () => api.put('/provider/verification/phone'),
  verifyEmail: () => api.put('/provider/verification/email'),
  verifyIdentity: (payload) => api.put('/provider/verification/identity', payload),
  verificationStatus: () => api.get('/provider/verification/status'),
  dashboard: () => api.get('/provider/dashboard')
}