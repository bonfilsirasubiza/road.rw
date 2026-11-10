import api from '../api/client'

/**
 * Endpoints backing the shell (top bar + sidebar).
 *
 * Everything here maps to an endpoint that already exists. Search is the one
 * exception: there is no unified search endpoint, so People come from the
 * friends directory and Communities from the city-hubs list; Interests are a
 * curated local list. See the Step 2 report.
 */
export const shellApi = {
  // GET /api/notifications?page=&size= → { items, total, page, size, pages, last }
  notifications: (size = 5) =>
    api.get('/notifications', { params: { page: 0, size } }).then((r) => r.data),

  // GET /api/notifications/unread-count → { count }
  unreadCount: () =>
    api.get('/notifications/unread-count').then((r) => r.data?.count || 0),

  // POST /api/notifications/read-all
  markAllRead: () => api.post('/notifications/read-all'),

  // POST /api/notifications/{id}/read
  markRead: (id) => api.post(`/notifications/${id}/read`),

  // GET /api/friends/directory?q=&page=&size= → paginated findable members
  searchPeople: (query, size = 4) =>
    api
      .get('/friends/directory', { params: { q: query, page: 0, size } })
      .then((r) => r.data),

  // GET /api/cities/hubs → community hubs (filtered client-side for search)
  communities: () => api.get('/cities/hubs').then((r) => r.data || []),
}

export default shellApi
