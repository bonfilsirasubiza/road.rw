import api from './client'

export const safetyApi = {
  report: (payload) => api.post('/provider/safety/reports', payload),
  summary: () => api.get('/provider/safety/me')
}