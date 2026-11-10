import { describe, it, expect } from 'vitest'
import {
  storyReducer,
  initialStoryState,
  canUndo,
  canRedo,
  toStoryPayload,
} from './storyReducer'

const init = () => ({ ...initialStoryState })

describe('storyReducer', () => {
  it('selects a type and only advances once one is chosen', () => {
    let state = init()
    expect(storyReducer(state, { type: 'NEXT_STEP' }).step).toBe('type')
    state = storyReducer(state, { type: 'SET_TYPE', value: 'photo' })
    expect(state.type).toBe('photo')
    state = storyReducer(state, { type: 'NEXT_STEP' })
    expect(state.step).toBe('edit')
    state = storyReducer(state, { type: 'NEXT_STEP' })
    expect(state.step).toBe('audience')
    expect(storyReducer(state, { type: 'NEXT_STEP' }).step).toBe('audience')
  })

  it('navigates back through the steps', () => {
    expect(storyReducer({ ...init(), step: 'audience' }, { type: 'PREV_STEP' }).step).toBe('edit')
    expect(storyReducer({ ...init(), step: 'edit' }, { type: 'PREV_STEP' }).step).toBe('type')
    expect(storyReducer({ ...init(), step: 'type' }, { type: 'PREV_STEP' }).step).toBe('type')
  })

  it('records edits and ignores non-editable fields', () => {
    const state = storyReducer(init(), { type: 'SET_FIELD', field: 'caption', value: 'hello' })
    expect(state.caption).toBe('hello')
    expect(canUndo(state)).toBe(true)
    // 'step' is not part of the undo history.
    expect(storyReducer(state, { type: 'SET_FIELD', field: 'step', value: 'edit' })).toBe(state)
  })

  it('undoes and redoes edits', () => {
    let state = storyReducer(init(), { type: 'SET_FIELD', field: 'caption', value: 'a' })
    state = storyReducer(state, { type: 'SET_FIELD', field: 'caption', value: 'b' })
    expect(state.caption).toBe('b')
    state = storyReducer(state, { type: 'UNDO' })
    expect(state.caption).toBe('a')
    expect(canRedo(state)).toBe(true)
    state = storyReducer(state, { type: 'REDO' })
    expect(state.caption).toBe('b')
  })

  it('treats undo/redo as no-ops at the ends and clears redo on a new edit', () => {
    let state = init()
    expect(storyReducer(state, { type: 'UNDO' })).toBe(state)
    expect(storyReducer(state, { type: 'REDO' })).toBe(state)
    state = storyReducer(state, { type: 'SET_FIELD', field: 'caption', value: 'a' })
    state = storyReducer(state, { type: 'UNDO' })
    expect(canRedo(state)).toBe(true)
    state = storyReducer(state, { type: 'SET_FIELD', field: 'filter', value: 'warm' })
    expect(canRedo(state)).toBe(false)
  })

  it('adds and removes stickers and drawings', () => {
    let state = storyReducer(init(), { type: 'ADD_STICKER', emoji: 'star' })
    expect(state.stickers).toHaveLength(1)
    const id = state.stickers[0].id
    state = storyReducer(state, { type: 'REMOVE_STICKER', id })
    expect(state.stickers).toHaveLength(0)
    state = storyReducer(state, { type: 'ADD_DRAWING', color: '#E11D2E', points: [{ x: 1, y: 2 }] })
    expect(state.drawings[0]).toMatchObject({ color: '#E11D2E', points: [{ x: 1, y: 2 }] })
  })

  it('resets to the initial state', () => {
    let state = storyReducer(init(), { type: 'SET_FIELD', field: 'caption', value: 'x' })
    state = storyReducer(state, { type: 'RESET' })
    expect(state).toEqual(initialStoryState)
  })

  it('builds a publish payload (text vs media)', () => {
    const textState = {
      ...init(),
      type: 'text',
      text: 'hi',
      caption: 'cap',
      filter: 'warm',
      audience: 'friends',
    }
    const payload = toStoryPayload(textState, {
      currentUser: { id: 'u1', displayName: 'Ada' },
    })
    expect(payload).toMatchObject({
      type: 'text',
      text: 'hi',
      caption: 'cap',
      filter: 'warm',
      audience: 'friends',
      durationDays: 1,
      visibility: 'connections',
      hasMusic: false,
      author: { id: 'u1', name: 'Ada' },
    })
    expect(payload.background).toBe('#111827')

    const longState = { ...textState, durationDays: 7, music: 'golden-hour', audience: 'everyone' }
    expect(toStoryPayload(longState)).toMatchObject({
      durationDays: 7,
      hasMusic: true,
      visibility: 'public',
    })

    const photoPayload = toStoryPayload({ ...textState, type: 'photo' })
    expect(photoPayload.text).toBe('')
    expect(photoPayload.background).toBeNull()
  })
})
