import api from './client'

export const bookingsApi = {
  list: (status) => api.get('/provider/bookings', { params: status ? { status } : {} }),
  getOne: (id) => api.get(`/provider/bookings/${id}`),
  confirm: (id) => api.post(`/provider/bookings/${id}/confirm`),
  decline: (id) => api.post(`/provider/bookings/${id}/decline`),
  complete: (id) => api.post(`/provider/bookings/${id}/complete`),
  simulate: (payload) => api.post('/provider/bookings/simulate', payload)
}