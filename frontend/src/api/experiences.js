import api from './client'

export const experiencesApi = {
  catalog: (params) => api.get('/listings', { params }),
  detail: (id) => api.get(`/listings/${id}`)
}

export const clientBookingsApi = {
  mine: (status) => api.get('/bookings', { params: status ? { status } : {} }),
  create: (payload) => api.post('/bookings', payload),
  cancel: (id) => api.post(`/bookings/${id}/cancel`)
}

export const guestBookingsApi = {
  create: (payload) => api.post('/public/guest-bookings', payload)
}

import { formatMoney } from '../utils/money'

export function formatPrice(value, currency) {
  const code = String(currency || 'RWF').toUpperCase()
  if (code === 'RWF' || code === 'FRW') return formatMoney(value)
  // fall back current format
  const symbols = { EUR: '€', USD: '$', RWF: 'FRW ', GBP: '£', FCFA: 'CFA' }
  return `${symbols[code] || code + ' '}${Number(value).toLocaleString('en-US')}`
}