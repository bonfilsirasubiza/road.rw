import api from './client'

export const getPassport = () => api.get('/passport').then((r) => r.data)
export const savePassport = (payload) => api.put('/passport', payload).then((r) => r.data)
export const clearPassport = () => api.delete('/passport').then((r) => r.data)
