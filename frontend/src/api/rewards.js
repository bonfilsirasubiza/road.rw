import api from './client'

// ---- Points / Status / Badges / Boosts / Missions / Referrals (portal) ----
export const getRewardsOverview = () => api.get('/rewards')
export const getRewardsHistory = () => api.get('/rewards/history')
export const getRewardRules = () => api.get('/rewards/rules')
export const getRoadStatus = () => api.get('/rewards/status')
export const getMyBadges = () => api.get('/rewards/badges')
export const activateBoost = (type) => api.post(`/rewards/boosts/${type}`)
export const listMissions = () => api.get('/rewards/missions')
export const claimMission = (missionId) => api.post(`/rewards/missions/${missionId}/claim`)
export const applyReferral = (code) => api.post('/rewards/referral/apply', { code })
export const getReferralSummary = () => api.get('/rewards/referral/summary')

// ---- Wallet ----
export const getWallet = () => api.get('/rewards/wallet')
export const topUpWallet = (amount) => api.post('/rewards/wallet/topup', { amount })

// ---- Cash-out (20% fee, super-admin review) ----
export const getWithdrawalPolicy = () => api.get('/rewards/wallet/withdrawals/policy')
export const getMyWithdrawals = () => api.get('/rewards/wallet/withdrawals')
export const requestWithdrawal = (payload) => api.post('/rewards/wallet/withdrawals', payload)
export const cancelWithdrawal = (id) => api.post(`/rewards/wallet/withdrawals/${id}/cancel`)

// ---- Road Cards ----
export const listCards = (category) => api.get('/rewards/cards', { params: category ? { category } : {} })
export const sendCard = (cardId, recipientId, message) =>
  api.post('/rewards/cards/send', { cardId, recipientId, message })
export const acceptCard = (instanceId) => api.post(`/rewards/cards/${instanceId}/accept`)
export const withdrawCard = (instanceId) => api.post(`/rewards/cards/${instanceId}/withdraw`)
export const getSentCards = () => api.get('/rewards/cards/sent')
export const getReceivedCards = () => api.get('/rewards/cards/received')

// ---- Road Events ----
export const listEvents = (params) => api.get('/rewards/events', { params })
export const getEventDetail = (id) => api.get(`/rewards/events/${id}`)
export const bookEvent = (id) => api.post(`/rewards/events/${id}/book`)
export const cancelEventBooking = (id) => api.post(`/rewards/events/${id}/cancel`)
export const checkInEvent = (id, qr) => api.post(`/rewards/events/${id}/checkin`, { qr })
export const getMyEvents = () => api.get('/rewards/events/mine')

// ---- Admin ----
export const getRewardsDashboard = () => api.get('/admin/rewards/dashboard')
export const getRewardsPointsLedger = (page, size) =>
  api.get('/admin/rewards/points-ledger', { params: { page, size } })
export const getRewardsWalletLedger = (page, size) =>
  api.get('/admin/rewards/wallet-ledger', { params: { page, size } })
export const getAdminCards = () => api.get('/admin/rewards/cards')
export const getAdminEvents = () => api.get('/admin/rewards/events')
export const listSponsors = () => api.get('/admin/rewards/sponsors')
export const assignEventSponsor = (eventId, sponsorId, level) =>
  api.post(`/admin/rewards/events/${eventId}/sponsor`, { sponsorId, sponsorLevel: level })
export const removeEventSponsor = (eventId) =>
  api.delete(`/admin/rewards/events/${eventId}/sponsor`)

// ---- Cash-out review (super/finance admin only) ----
export const getPendingWithdrawals = () => api.get('/admin/rewards/withdrawals/pending')
export const approveWithdrawal = (id, notes) =>
  api.post(`/admin/rewards/withdrawals/${id}/approve`, { notes })
export const rejectWithdrawal = (id, notes) =>
  api.post(`/admin/rewards/withdrawals/${id}/reject`, { notes })
export const markWithdrawalPaid = (id, notes) =>
  api.post(`/admin/rewards/withdrawals/${id}/paid`, { notes })