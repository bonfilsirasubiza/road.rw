/**
 * rewardsStore — one shared snapshot every page reads.
 *
 * Pages never load rewards directly: they subscribe here, so a top-up on the
 * Rewards page is already reflected in the sidebar and Profile with no reload.
 * A single pending-set tracks in-flight mutations so any trigger that shares a
 * key can be disabled while it runs. All mutations are idempotent (the provider
 * dedupes by key) and optimistically surfaced through the same emit.
 */
import { useSyncExternalStore } from 'react'
import { RewardsService } from '../services/rewardsService'

let pending = new Map()
const pendingListeners = new Set()

function emitPending() {
  for (const l of pendingListeners) l()
}

function makeKey(action, id) {
  return `${action}:${id}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`
}

/**
 * Run an idempotent mutation. The key is generated once per call (so a genuine
 * repeat click is a new operation) and passed down; callers that want
 * double-submit protection pass an explicit key — concurrent calls sharing a
 * key return the same promise instead of firing twice.
 */
export async function mutate(action, payload = {}, key = makeKey(action, payload.id || payload.missionId || payload.milestoneId || payload.rewardId || '')) {
  if (pending.has(key)) return pending.get(key)
  const promise = RewardsService[action]({ ...payload, idempotencyKey: key })
  pending.set(key, promise)
  emitPending()
  try {
    return await promise
  } finally {
    pending.delete(key)
    emitPending()
  }
}

export function isPending(key) {
  return pending.has(key)
}

export function subscribe(listener) {
  // Re-emit on the provider's snapshot change and on pending-set changes.
  const unsubProvider = RewardsService.subscribe(listener)
  pendingListeners.add(listener)
  return () => {
    unsubProvider()
    pendingListeners.delete(listener)
  }
}

export function getSnapshot() {
  return RewardsService.getState()
}

/** React hook: the live rewards snapshot, re-rendering on every change. */
export function useRewards() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

// Convenience actions bound to the service (each returns a promise).
export const rewardsActions = {
  claimMission: (payload, key) => mutate('claimMission', payload, key),
  claimMilestone: (payload, key) => mutate('claimMilestone', payload, key),
  redeem: (payload, key) => mutate('redeem', payload, key),
  topUp: (payload, key) => mutate('topUp', payload, key),
  withdraw: (payload, key) => mutate('withdraw', payload, key),
  activateBoost: (payload, key) => mutate('activateBoost', payload, key),
  applyReferral: (payload, key) => mutate('applyReferral', payload, key),
  purchasePlan: (payload, key) => mutate('purchasePlan', payload, key),
  joinHub: (payload, key) => mutate('joinHub', payload, key),
  book: (payload, key) => mutate('book', payload, key),
}

export default { useRewards, subscribe, getSnapshot, mutate, isPending, rewardsActions }
