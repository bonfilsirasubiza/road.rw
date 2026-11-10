import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { setRewardsProvider, MockRewardsProvider } from '../services/rewardsService'
import { useRewards, subscribe, getSnapshot, mutate, isPending, rewardsActions } from './rewardsStore'

beforeEach(() => {
  setRewardsProvider(new MockRewardsProvider({ username: 'store-member' }))
})

describe('rewardsStore', () => {
  it('exposes the provider snapshot', () => {
    const s = getSnapshot()
    expect(s.points).toBe(140)
    expect(s.wallet).toBe(52000)
    expect(s.tier.id).toBe('social')
  })

  it('notifies subscribers when state changes', async () => {
    let calls = 0
    const unsub = subscribe(() => { calls += 1 })
    await rewardsActions.topUp({ amount: 5000, method: 'mobile_money' })
    unsub()
    expect(calls).toBeGreaterThan(0)
    expect(getSnapshot().wallet).toBe(57000)
  })

  it('renders live values through useRewards across "pages"', async () => {
    const a = renderHook(() => useRewards())
    const b = renderHook(() => useRewards())
    await act(async () => {
      await rewardsActions.topUp({ amount: 5000, method: 'mobile_money' })
    })
    await waitFor(() => expect(a.result.current.wallet).toBe(57000))
    // Both subscribers see the same new value without a reload.
    expect(b.result.current.wallet).toBe(57000)
  })

  it('dedupes concurrent mutations that share a key', async () => {
    const key = 'fixed-key'
    const [r1, r2] = await Promise.all([
      mutate('topUp', { amount: 5000, method: 'mobile_money' }, key),
      mutate('topUp', { amount: 5000, method: 'mobile_money' }, key),
    ])
    expect(r2).toBe(r1)
    expect(getSnapshot().wallet).toBe(57000)
  })

  it('tracks pending state while a mutation runs', async () => {
    const key = 'pending-key'
    const p = mutate('topUp', { amount: 5000, method: 'mobile_money' }, key)
    expect(isPending(key)).toBe(true)
    await p
    expect(isPending(key)).toBe(false)
  })

  it('surfaces provider errors to the caller', async () => {
    await expect(rewardsActions.redeem({ rewardId: 'coffee' })).rejects.toThrow(/Need 360 more points/)
  })
})
