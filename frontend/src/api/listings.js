import api from './client'

export const listingsApi = {
  create: (payload) => api.post('/provider/listings', payload),
  listMine: () => api.get('/provider/listings'),
  getOne: (id) => api.get(`/provider/listings/${id}`),
  update: (id, payload) => api.put(`/provider/listings/${id}`, payload),
  pause: (id, paused) => api.patch(`/provider/listings/${id}/pause`, null, { params: { paused } }),
  archive: (id) => api.delete(`/provider/listings/${id}`),
  addSlot: (payload) => api.post('/provider/listings/availability', payload),
  replaceSlots: (id, slots) => api.put(`/provider/listings/${id}/availability`, { slots }),
  listSlots: (id) => api.get(`/provider/listings/${id}/availability`),
  deleteSlot: (slotId) => api.delete(`/provider/listings/availability/${slotId}`),
  recurring: (listingId, payload) =>
    api.post('/provider/listings/availability/recurring', payload, { params: { listingId } })
}