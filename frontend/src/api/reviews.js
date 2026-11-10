import api from './client'

export const reviewsApi = {
  summary: () => api.get('/provider/reviews/summary'),
  respond: (id, response) => api.post(`/provider/reviews/${id}/respond`, { response }),
  flag: (id, reason) => api.post(`/provider/reviews/${id}/flag`, null, { params: reason ? { reason } : {} }),
  simulate: (bookingId, rating, comment) =>
    api.post('/provider/reviews/simulate', null, { params: { bookingId, rating, comment } })
}