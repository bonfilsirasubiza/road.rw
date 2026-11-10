import { useCallback, useEffect, useRef, useState } from 'react'
import api from '../api/client'
import { joinHub, leaveHub } from '../api/hubs'
import * as discoverApi from '../services/discoverApi'

const STALE_MS = 60_000
const cache = new Map()

function cacheKey(name, params) {
  return params ? `${name}:${JSON.stringify(params)}` : name
}

export function invalidateDiscover(prefix) {
  for (const key of Array.from(cache.keys())) {
    if (!prefix || key.startsWith(prefix)) cache.delete(key)
  }
}

function useQuery(name, params, fetcher, { enabled = true } = {}) {
  const key = cacheKey(name, params)
  const hit = cache.get(key)
  const [data, setData] = useState(hit ? hit.data : null)
  const [loading, setLoading] = useState(enabled && !hit)
  const [error, setError] = useState(null)
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  const run = useCallback(async (force = false) => {
    const existing = cache.get(key)
    if (!force && existing && Date.now() - existing.time < STALE_MS) {
      setData(existing.data)
      setError(null)
      setLoading(false)
      return existing.data
    }
    setLoading(true)
    setError(null)
    try {
      const result = await fetcherRef.current()
      cache.set(key, { data: result, time: Date.now() })
      setData(result)
      return result
    } catch (err) {
      setError(err)
      return undefined
    } finally {
      setLoading(false)
    }
  }, [key])

  useEffect(() => {
    if (enabled) run(false)
    else setLoading(false)
  }, [enabled, run])

  const commit = useCallback((updater) => {
    setData((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      cache.set(key, { data: next, time: Date.now() })
      return next
    })
  }, [key])

  return { data, loading, error, refetch: () => run(true), mutate: commit }
}

export function useHero() {
  return useQuery('hero', null, discoverApi.getHero)
}

export function useFeaturedMembers(params) {
  return useQuery('members', params || null, () => discoverApi.getFeaturedMembers(params))
}

export function useStories(params) {
  return useQuery('stories', params || null, () => discoverApi.getStories(params))
}

export function useMoments() {
  return useQuery('moments', null, discoverApi.getMoments)
}

export function useCommunities() {
  return useQuery('communities', null, discoverApi.getCommunities)
}

export function useActivities() {
  return useQuery('activities', null, discoverApi.getActivities)
}

export function useOnlineFriends() {
  return useQuery('online-friends', null, discoverApi.getOnlineFriends)
}

export function useRewards() {
  return useQuery('rewards', null, discoverApi.getRewards)
}

export function useProfileSummary(user) {
  return useQuery('profile-summary', null, () => discoverApi.getProfileSummary(user))
}

export function useLikeMember() {
  const [pendingId, setPendingId] = useState(null)
  const like = useCallback(async (id, { onError, onSuccess } = {}) => {
    setPendingId(id)
    try {
      const { data } = await api.post(`/likes/${id}`)
      onSuccess?.(data)
      return data
    } catch (err) {
      onError?.(err)
      throw err
    } finally {
      setPendingId(null)
    }
  }, [])
  return { like, pendingId }
}

export function useJoinCommunity() {
  const [pendingId, setPendingId] = useState(null)
  const toggle = useCallback(async (city, joined) => {
    setPendingId(city)
    try {
      return joined ? await leaveHub(city) : await joinHub(city)
    } finally {
      setPendingId(null)
    }
  }, [])
  return { toggle, pendingId }
}

export function useIntroduce() {
  return useCallback((recipientId, message) => api.post('/introductions', { recipientId, message }), [])
}

export function useBlockMember() {
  return useCallback((userId) => api.post('/safety/block', { userId: String(userId) }), [])
}
