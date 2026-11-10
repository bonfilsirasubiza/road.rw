import api from './client'

export const earningsApi = {
  summary: () => api.get('/provider/earnings'),
  requestPayout: () => api.post('/provider/earnings/payout')
}