import api from './client'

/**
 * City-hub membership.
 *
 * A "hub" is a city (Kigali, Huye, Musanze, ...) rather than an id, so the city
 * name is the key. Joining/leaving is idempotent on the server and each call
 * returns the hub's authoritative member count.
 */

/** Join a city hub for the signed-in member. */
export async function joinHub(city) {
  const { data } = await api.post(`/cities/hubs/${encodeURIComponent(city)}/join`)
  return data
}

/** Leave a city hub for the signed-in member. */
export async function leaveHub(city) {
  const { data } = await api.delete(`/cities/hubs/${encodeURIComponent(city)}/join`)
  return data
}

/** Canonical names of the hubs the signed-in member belongs to. */
export async function getJoinedHubs() {
  const { data } = await api.get('/cities/hubs/joined')
  return Array.isArray(data) ? data : []
}
