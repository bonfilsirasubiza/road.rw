import api from './client'

export const listUsers = (params) => api.get('/admin/users', { params })
export const getUserDetail = (id) => api.get(`/admin/users/${id}`)
export const getUserActivityLog = (id) => api.get(`/admin/users/${id}/activity-log`)
export const getUserConnections = (id) => api.get(`/admin/users/${id}/connections`)
export const getUserSubscriptionHistory = (id) => api.get(`/admin/users/${id}/subscription-history`)

export const moderateUser = (id, payload) => api.post(`/admin/users/${id}/moderate`, payload)
export const verifyUser = (id, payload) => api.post(`/admin/users/${id}/verify`, payload)
export const addUserNote = (id, payload) => api.post(`/admin/users/${id}/notes`, payload)
export const getUserNotes = (id) => api.get(`/admin/users/${id}/notes`)
export const getUserAuditTrail = (id) => api.get(`/admin/users/${id}/audit-trail`)
export const bulkUserAction = (payload) => api.post('/admin/users/bulk-action', payload)

export const listOrganizations = (params) => api.get('/admin/organizations', { params })
export const approveOrganization = (id) => api.post(`/admin/organizations/${id}/approve`)
export const rejectOrganization = (id) => api.post(`/admin/organizations/${id}/reject`)
export const suspendOrganization = (id) => api.post(`/admin/organizations/${id}/suspend`)
export const getOrganizationMembers = (id) => api.get(`/admin/organizations/${id}/members`)
export const suspendOrganizationMember = (memberId) => api.post(`/admin/organizations/members/${memberId}/suspend`)

export const listAgeFlags = (params) => api.get('/admin/compliance/age-flags', { params })
export const resolveAgeFlag = (id, payload) => api.post(`/admin/compliance/age-flags/${id}/resolve`, payload)
export const escalateAgeFlag = (id) => api.post(`/admin/compliance/age-flags/${id}/escalate`)

export const approveManagedProfile = (id) => api.post(`/admin/organizations/managed-profiles/${id}/approve`)
export const rejectManagedProfile = (id, payload) => api.post(`/admin/organizations/managed-profiles/${id}/reject`, payload)

// ---- Landing page content (SuperAdmin) ----
export const getSiteSettings = () => api.get('/admin/site-settings')
export const updateSiteSettings = (payload) => api.put('/admin/site-settings', payload)
export const resetSiteSettings = (keys) => api.post('/admin/site-settings/reset', { keys })
export const getPublicSiteSettings = () => api.get('/public/site-settings')

export const listMediaQueue = () => api.get('/admin/media/moderation-queue')
export const approveMedia = (id) => api.post(`/admin/media/${id}/approve`)
export const rejectMedia = (id, payload) => api.post(`/admin/media/${id}/reject`, payload)

export const listVerifications = (params) => api.get('/admin/verifications', { params })
export const approveVerification = (id) => api.post(`/admin/verifications/${id}/approve`)
export const rejectVerification = (id) => api.post(`/admin/verifications/${id}/reject`)

// ---- Matching & Compatibility ----
export const listWeightSets = () => api.get('/admin/matching/weight-sets')
export const createWeightSet = (payload) => api.post('/admin/matching/weight-sets', payload)
export const activateWeightSet = (id) => api.post(`/admin/matching/weight-sets/${id}/activate`)
export const getMatchingStats = () => api.get('/admin/matching/stats')
export const getRecentMatches = () => api.get('/admin/matching/recent')
export const spotCheck = (userIdA, userIdB) => api.get('/admin/matching/spot-check', { params: { userIdA, userIdB } })
export const listComplaints = () => api.get('/admin/matching/complaints')
export const resolveComplaint = (id) => api.post(`/admin/matching/complaints/${id}/resolve`)
export const getPolicyAuditLog = () => api.get('/admin/matching/policy-audit-log')

// ---- Discovery & Search Config ----
export const getGeoModes = () => api.get('/admin/discovery/geo-modes')
export const updateGeoMode = (payload) => api.put('/admin/discovery/geo-modes', payload)
export const listTaxonomy = (type) => api.get(`/admin/taxonomy/${type}`)
export const createTaxonomy = (type, payload) => api.post(`/admin/taxonomy/${type}`, payload)
export const updateTaxonomy = (type, id, payload) => api.put(`/admin/taxonomy/${type}/${id}`, payload)
export const deactivateTaxonomy = (type, id) => api.delete(`/admin/taxonomy/${type}/${id}`)
export const getTaxonomyShell = () => api.get('/admin/discovery/taxonomy')
export const listDiasporaMappings = () => api.get('/admin/discovery/diaspora-mappings')
export const createDiasporaMapping = (payload) => api.post('/admin/discovery/diaspora-mappings', payload)
export const deleteDiasporaMapping = (id) => api.delete(`/admin/discovery/diaspora-mappings/${id}`)
export const getSearchMetrics = () => api.get('/admin/discovery/search-metrics')

// ---- Payments & Transactions ----
export const getDashboardSummary = () => api.get('/admin/dashboard/summary')
export const getPaymentSummary = () => api.get('/admin/payments/dashboard/summary')
export const listTransactions = (params) => api.get('/admin/transactions', { params })
export const getTransaction = (id) => api.get(`/admin/transactions/${id}`)
export const exportTransactions = (params) => api.get('/admin/transactions/export', { params, responseType: 'text' })
export const initiateRefund = (txnId, payload) => api.post(`/admin/refunds/${txnId}/initiate`, payload)
export const approveRefund = (id) => api.post(`/admin/refunds/${id}/approve`)
export const rejectRefund = (id) => api.post(`/admin/refunds/${id}/reject`)
export const listRefunds = (params) => api.get('/admin/refunds', { params })
export const listPayouts = (params) => api.get('/admin/payouts', { params })
export const holdPayout = (id) => api.post(`/admin/payouts/${id}/hold`)
export const releasePayout = (id) => api.post(`/admin/payouts/${id}/release`)
export const listPaymentMethods = () => api.get('/admin/payment-methods')
export const updatePaymentMethod = (id, payload) => api.put(`/admin/payment-methods/${id}`, payload)
export const listFraudFlags = (params) => api.get('/admin/fraud-flags', { params })

// ---- Reviews & Content ----
export const listReviews = (params) => api.get('/admin/reviews', { params })
export const approveReview = (id) => api.post(`/admin/reviews/${id}/approve`)
export const removeReview = (id, payload) => api.post(`/admin/reviews/${id}/remove`, payload)
export const getLinkedTransaction = (id) => api.get(`/admin/reviews/${id}/linked-transaction`)
export const recalculateRating = (payload) => api.post('/admin/ratings/recalculate', payload)
export const listContentPosts = (params) => api.get('/admin/content/posts', { params })
export const createContentPost = (payload) => api.post('/admin/content/posts', payload)
export const updateContentPost = (id, payload) => api.put(`/admin/content/posts/${id}`, payload)
export const deleteContentPost = (id) => api.delete(`/admin/content/posts/${id}`)
export const publishContentPost = (id) => api.post(`/admin/content/posts/${id}/publish`)
export const unpublishContentPost = (id) => api.post(`/admin/content/posts/${id}/unpublish`)

// ---- Content ordering, visibility, versions, media library ----
export const listContentOrder = (type) => api.get(`/admin/content/posts/order/${type}`)
export const reorderContent = (type, orderedIds) =>
  api.put(`/admin/content/posts/order/${type}`, { orderedIds })
export const hideContentPost = (id) => api.post(`/admin/content/posts/${id}/hide`)
export const showContentPost = (id) => api.post(`/admin/content/posts/${id}/show`)
export const listContentVersions = (id) => api.get(`/admin/content/posts/${id}/versions`)
export const revertContentPost = (id, versionNo) =>
  api.post(`/admin/content/posts/${id}/versions/${versionNo}/revert`)
export const listMediaAssets = () => api.get('/admin/content/media')
export const registerMediaAsset = (payload) => api.post('/admin/content/media', payload)
export const deleteMediaAsset = (id) => api.delete(`/admin/content/media/${id}`)

// ---- Analytics & Reporting (Part 11) ----
export const getUserGrowth = (params) => api.get('/admin/analytics/user-growth', { params })
export const getGeoDistribution = () => api.get('/admin/analytics/geo-distribution')
export const getMatchingAnalytics = () => api.get('/admin/analytics/matching')
export const getConnectionFunnel = () => api.get('/admin/analytics/connection-funnel')
export const getMarketplaceAnalytics = () => api.get('/admin/analytics/marketplace')
export const getRevenueAnalytics = () => api.get('/admin/analytics/revenue')
export const getSafetyAnalytics = () => api.get('/admin/analytics/safety')
export const exportAnalytics = (params) => api.get('/admin/analytics/export', { params })
export const listScheduledReports = () => api.get('/admin/analytics/scheduled-reports')
export const createScheduledReport = (payload) => api.post('/admin/analytics/scheduled-reports', payload)
export const deleteScheduledReport = (id) => api.delete(`/admin/analytics/scheduled-reports/${id}`)

// ---- Admin Roles & Admin Users (Part 12) ----
export const listRoles = () => api.get('/admin/roles')
export const createRole = (payload) => api.post('/admin/roles', payload)
export const updateRole = (id, payload) => api.put(`/admin/roles/${id}`, payload)
export const deleteRole = (id) => api.delete(`/admin/roles/${id}`)

export const listAdminUsers = (params) => api.get('/admin/admin-users', { params })
export const createAdminUser = (payload) => api.post('/admin/admin-users', payload)
export const updateAdminUser = (id, payload) => api.put(`/admin/admin-users/${id}`, payload)
export const deleteAdminUser = (id) => api.delete(`/admin/admin-users/${id}`)

export const createAdminAccount = (payload) => api.post('/admin/accounts', payload)

export const getAuditLog = (params) => api.get('/admin/audit-log', { params })

// ---- System & Security Settings (Part 12) ----
export const getSecuritySettings = () => api.get('/admin/security-settings')
export const updateSecuritySettings = (payload) => api.put('/admin/security-settings', payload)
export const getSecurityEventLog = (params) => api.get('/admin/security/event-log', { params })
export const listIntegrations = () => api.get('/admin/integrations')
export const createIntegration = (payload) => api.post('/admin/integrations', payload)
export const updateIntegration = (id, payload) => api.put(`/admin/integrations/${id}`, payload)
export const deleteIntegration = (id) => api.delete(`/admin/integrations/${id}`)
export const listFeatureFlags = () => api.get('/admin/feature-flags')
export const createFeatureFlag = (payload) => api.post('/admin/feature-flags', payload)
export const updateFeatureFlag = (id, payload) => api.put(`/admin/feature-flags/${id}`, payload)
export const getAgeGate = () => api.get('/admin/security/age-gate')
export const updateAgeGate = (payload) => api.put('/admin/security/age-gate', payload)
export const getSystemSummary = () => api.get('/admin/system/summary')

// ---- Part 5: Introductions & Connections ----
export const listIntroductions = (params) => api.get('/admin/introductions', { params })
export const getIntroAbuseQueue = () => api.get('/admin/introductions/abuse-queue')
export const updateRateLimits = (params) => api.put('/admin/introductions/rate-limits', null, { params })
export const listRateLimits = () => api.get('/admin/introductions/rate-limits')
export const listConnections = (params) => api.get('/admin/connections', { params })
export const lookupConnection = (code) => api.get('/admin/connections/lookup', { params: { code } })
export const getConnectionDisputes = (id) => api.get(`/admin/connections/${id}/disputes`)
export const resolveDispute = (id, disputeId, payload) => api.post(`/admin/connections/${id}/disputes/${disputeId}/resolve`, payload)
export const listBlocks = (params) => api.get('/admin/blocks', { params })
export const getBlockPatterns = () => api.get('/admin/blocks/patterns')

// ---- Part 5: Moments Moderation ----
export const getMomentsQueue = (params) => api.get('/admin/moments/queue', { params })
export const approveMoment = (id) => api.post(`/admin/moments/${id}/approve`)
export const removeMoment = (id, payload) => api.post(`/admin/moments/${id}/remove`, payload)
export const deleteMomentComment = (id) => api.delete(`/admin/moments/comments/${id}`)
export const deleteMomentReaction = (id) => api.delete(`/admin/moments/reactions/${id}`)
export const getTrendingMoments = () => api.get('/admin/moments/trending')
export const getRepeatOffenders = () => api.get('/admin/moments/repeat-offenders')
export const getContentFlags = () => api.get('/admin/moments/content-flags')
export const reviewContentFlag = (id, payload) => api.post(`/admin/moments/content-flags/${id}/review`, payload)

// ---- Part 6: Marketplace & Listings ----
export const getPendingListings = () => api.get('/admin/listings/pending')
export const searchListings = (params) => api.get('/admin/listings', { params })
export const approveListing = (id) => api.post(`/admin/listings/${id}/approve`)
export const rejectListing = (id, payload) => api.post(`/admin/listings/${id}/reject`, payload)
export const suspendListing = (id) => api.post(`/admin/listings/${id}/suspend`)
export const listProviders = (params) => api.get('/admin/providers', { params })
export const getProvider = (id) => api.get(`/admin/providers/${id}`)
export const getProviderPerformance = (id) => api.get(`/admin/providers/${id}/performance`)
export const verifyProvider = (id) => api.post(`/admin/providers/${id}/verify`)
export const rejectProvider = (id) => api.post(`/admin/providers/${id}/reject`)
export const suspendProviderAction = (id) => api.post(`/admin/providers/${id}/suspend`)
export const reinstateProviderAction = (id) => api.post(`/admin/providers/${id}/reinstate`)
export const listServiceCategories = () => api.get('/admin/service-categories')
export const listProhibitedKeywords = () => api.get('/admin/prohibited-keywords')
export const createProhibitedKeyword = (payload) => api.post('/admin/prohibited-keywords', payload)
export const deleteProhibitedKeyword = (id) => api.delete(`/admin/prohibited-keywords/${id}`)

// ---- Partner applications (public signup review) ----
export const listPartners = (params) => api.get('/admin/partners', { params })
export const approvePartner = (id) => api.post(`/admin/partners/${id}/approve`)
export const rejectPartner = (id, reason) => api.post(`/admin/partners/${id}/reject`, { reason })

// ---- Part 6: Bookings ----
export const searchBookings = (params) => api.get('/admin/bookings', { params })
export const getBookingSummary = () => api.get('/admin/bookings/summary')
export const getBooking = (id) => api.get(`/admin/bookings/${id}`)
export const cancelBookingAction = (id, payload) => api.post(`/admin/bookings/${id}/cancel`, payload)
export const flagNoshow = (id, payload) => api.post(`/admin/bookings/${id}/flag-noshow`, payload)
export const approveBooking = (id) => api.post(`/admin/bookings/${id}/approve`)
export const rejectBooking = (id, payload) => api.post(`/admin/bookings/${id}/reject`, payload)

// ---- SuperAdmin CMS: hero images, slides, FAQs, chatbot, inbox, activities ----
export const listCmsHeroImages = (params) => api.get('/admin/cms/hero-images', { params })
export const createCmsHeroImage = (payload) => api.post('/admin/cms/hero-images', payload)
export const updateCmsHeroImage = (id, payload) => api.put(`/admin/cms/hero-images/${id}`, payload)
export const deleteCmsHeroImage = (id) => api.delete(`/admin/cms/hero-images/${id}`)

export const listCmsSlides = (params) => api.get('/admin/cms/slides', { params })
export const createCmsSlide = (payload) => api.post('/admin/cms/slides', payload)
export const updateCmsSlide = (id, payload) => api.put(`/admin/cms/slides/${id}`, payload)
export const deleteCmsSlide = (id) => api.delete(`/admin/cms/slides/${id}`)

export const listCmsFaqs = (params) => api.get('/admin/cms/faqs', { params })
export const createCmsFaq = (payload) => api.post('/admin/cms/faqs', payload)
export const updateCmsFaq = (id, payload) => api.put(`/admin/cms/faqs/${id}`, payload)
export const deleteCmsFaq = (id) => api.delete(`/admin/cms/faqs/${id}`)

export const listCmsChatbotQuestions = (params) => api.get('/admin/cms/chatbot-questions', { params })
export const createCmsChatbotQuestion = (payload) => api.post('/admin/cms/chatbot-questions', payload)
export const updateCmsChatbotQuestion = (id, payload) => api.put(`/admin/cms/chatbot-questions/${id}`, payload)
export const deleteCmsChatbotQuestion = (id) => api.delete(`/admin/cms/chatbot-questions/${id}`)

export const listCmsSupportMessages = (params) => api.get('/admin/cms/support-messages', { params })
export const updateCmsSupportStatus = (id, status) => api.patch(`/admin/cms/support-messages/${id}/status`, { status })
export const deleteCmsSupportMessage = (id) => api.delete(`/admin/cms/support-messages/${id}`)

export const listCmsActivities = (params) => api.get('/admin/cms/activities', { params })
export const createCmsActivity = (payload) => api.post('/admin/cms/activities', payload)
export const updateCmsActivity = (id, payload) => api.put(`/admin/cms/activities/${id}`, payload)
export const deleteCmsActivity = (id) => api.delete(`/admin/cms/activities/${id}`)

export const listCmsVersions = (entity, entityId) =>
  api.get('/admin/cms/versions', { params: { entity, entityId } })

// ---- Auth screen artwork (owned by the auth module, reused here) ----
export const listAuthSlides = () => api.get('/admin/auth-images')
export const createAuthSlide = (payload) => api.post('/admin/auth-images', payload)
export const updateAuthSlide = (id, payload) => api.put(`/admin/auth-images/${id}`, payload)
export const deleteAuthSlide = (id) => api.delete(`/admin/auth-images/${id}`)

export const exportAuditLog = (params) =>
  api.get('/admin/audit-log/export', { params, responseType: 'blob' })
