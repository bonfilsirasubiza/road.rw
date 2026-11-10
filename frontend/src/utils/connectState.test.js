import { describe, it, expect } from 'vitest'
import { CONNECT, reduceConnect, connectLabelKey } from './connectState'

describe('connectState machine', () => {
  it('moves none -> requested -> connected', () => {
    let state = reduceConnect(CONNECT.NONE, { type: 'request' })
    expect(state).toBe(CONNECT.REQUESTED)
    state = reduceConnect(state, { type: 'accept' })
    expect(state).toBe(CONNECT.CONNECTED)
  })

  it('cancels a pending request', () => {
    expect(reduceConnect(CONNECT.REQUESTED, { type: 'cancel' })).toBe(CONNECT.NONE)
  })

  it('ignores illegal transitions', () => {
    expect(reduceConnect(CONNECT.NONE, { type: 'accept' })).toBe(CONNECT.NONE)
    expect(reduceConnect(CONNECT.CONNECTED, { type: 'request' })).toBe(CONNECT.CONNECTED)
    expect(reduceConnect(CONNECT.NONE, { type: 'cancel' })).toBe(CONNECT.NONE)
  })

  it('resets to none and defaults safely', () => {
    expect(reduceConnect(CONNECT.CONNECTED, { type: 'reset' })).toBe(CONNECT.NONE)
    expect(reduceConnect(undefined, {})).toBe(CONNECT.NONE)
    expect(reduceConnect(CONNECT.NONE, undefined)).toBe(CONNECT.NONE)
  })

  it('maps states to label keys', () => {
    expect(connectLabelKey(CONNECT.CONNECTED)).toBe('connected')
    expect(connectLabelKey(CONNECT.REQUESTED)).toBe('requested')
    expect(connectLabelKey(CONNECT.NONE)).toBe('connect')
  })
})
