/**
 * Editor state machine for the shared StoryCreator.
 *
 * Kept as a pure reducer (no React) so the tricky parts — the edit history and
 * the undo/redo stack — can be unit-tested directly. Every "edit" action pushes
 * a snapshot onto `past` and clears `future`; UNDO/REDO walk that history.
 * Navigation and reset are not part of the undo stack.
 */

export const STORY_TYPES = ['photo', 'video', 'audio', 'text']

export const STORY_FILTERS = [
  { key: 'none', label: 'Original', css: 'none' },
  { key: 'warm', label: 'Warm', css: 'sepia(0.35) saturate(1.15)' },
  { key: 'cool', label: 'Cool', css: 'hue-rotate(-12deg) saturate(1.1)' },
  { key: 'mono', label: 'Mono', css: 'grayscale(1)' },
  { key: 'vivid', label: 'Vivid', css: 'saturate(1.6) contrast(1.08)' },
  { key: 'fade', label: 'Fade', css: 'opacity(0.9) contrast(0.92) brightness(1.08)' },
  { key: 'noir', label: 'Noir', css: 'grayscale(1) contrast(1.3)' },
  { key: 'sunny', label: 'Sunny', css: 'brightness(1.12) saturate(1.25) hue-rotate(8deg)' },
]

export const STORY_EFFECTS = [
  { key: 'none', label: 'None', className: '' },
  { key: 'zoom', label: 'Slow zoom', className: 'rd-story-zoom' },
  { key: 'pulse', label: 'Pulse', className: 'rd-story-pulse' },
  { key: 'float', label: 'Float', className: 'rd-story-float' },
]

export const STORY_MUSIC = [
  { key: 'none', label: 'No music' },
  { key: 'afrobeat', label: 'Afrobeat' },
  { key: 'acoustic', label: 'Acoustic' },
  { key: 'lofi', label: 'Lo-fi' },
]

export const STORY_AUDIENCES = [
  { key: 'everyone', label: 'Everyone' },
  { key: 'friends', label: 'Friends' },
  { key: 'onlyme', label: 'Only me' },
]

export const STORY_DURATIONS = [12, 24, 36, 48]

export const initialStoryState = {
  step: 'type', // 'type' | 'edit' | 'audience'
  type: null, // one of STORY_TYPES
  text: '',
  caption: '',
  filter: 'none',
  effect: 'none',
  music: 'none',
  background: '#111827',
  trim: { start: 0, end: 100 },
  stickers: [], // { id, emoji, x, y }
  drawings: [], // { id, color, width, points: [{x,y}] }
  duration: 24,
  durationDays: 1,
  audience: 'everyone',
  past: [],
  future: [],
}

// Fields that participate in undo/redo. Navigation/type/meta fields are left out
// so stepping through the wizard never clutters the history.
const EDITABLE = ['text', 'caption', 'filter', 'effect', 'music', 'background', 'trim', 'stickers', 'drawings', 'durationDays']

const snapshot = (state) => {
  const snap = {}
  for (const key of EDITABLE) snap[key] = state[key]
  return snap
}

const withEdit = (state, patch) => ({
  ...state,
  ...patch,
  past: [...state.past, snapshot(state)].slice(-40),
  future: [],
})

export function storyReducer(state, action) {
  switch (action.type) {
    case 'SET_STEP':
      return { ...state, step: action.step }
    case 'NEXT_STEP': {
      if (state.step === 'type') {
        if (!state.type) return state
        return { ...state, step: 'edit' }
      }
      if (state.step === 'edit') return { ...state, step: 'audience' }
      return state
    }
    case 'PREV_STEP': {
      if (state.step === 'audience') return { ...state, step: 'edit' }
      if (state.step === 'edit') return { ...state, step: 'type' }
      return state
    }
    case 'SET_TYPE':
      return { ...state, type: action.value }
    case 'SET_FIELD':
      if (!EDITABLE.includes(action.field)) return state
      return withEdit(state, { [action.field]: action.value })
    case 'ADD_STICKER':
      return withEdit(state, {
        stickers: [
          ...state.stickers,
          { id: `sticker-${state.stickers.length + 1}-${Date.now()}`, emoji: action.emoji, x: action.x ?? 50, y: action.y ?? 50 },
        ],
      })
    case 'REMOVE_STICKER':
      return withEdit(state, { stickers: state.stickers.filter((s) => s.id !== action.id) })
    case 'ADD_DRAWING':
      return withEdit(state, {
        drawings: [...state.drawings, { id: `stroke-${state.drawings.length + 1}-${Date.now()}`, color: action.color || '#E11D2E', width: action.width || 4, points: action.points || [] }],
      })
    case 'UNDO': {
      if (!state.past.length) return state
      const prev = state.past[state.past.length - 1]
      return { ...state, ...prev, past: state.past.slice(0, -1), future: [snapshot(state), ...state.future].slice(0, 40) }
    }
    case 'REDO': {
      if (!state.future.length) return state
      const [next, ...rest] = state.future
      return { ...state, ...next, past: [...state.past, snapshot(state)].slice(-40), future: rest }
    }
    case 'RESET':
      return { ...initialStoryState }
    default:
      return state
  }
}

export const canUndo = (s) => s.past.length > 0
export const canRedo = (s) => s.future.length > 0

/** Build the publish payload from editor state (used on "Share story"). */
const VISIBILITY_BY_AUDIENCE = {
  everyone: 'public',
  friends: 'connections',
  onlyme: 'private',
}

export function toStoryPayload(state, { mediaUrl = '', currentUser = {} } = {}) {
  return {
    type: state.type,
    text: state.type === 'text' ? state.text : '',
    caption: state.caption,
    mediaUrl,
    filter: state.filter,
    effect: state.effect,
    music: state.music,
    hasMusic: Boolean(state.music && state.music !== 'none'),
    background: state.type === 'text' ? state.background : null,
    trim: state.trim,
    stickers: state.stickers,
    drawings: state.drawings,
    duration: state.duration,
    durationDays: state.durationDays,
    audience: state.audience,
    visibility: VISIBILITY_BY_AUDIENCE[state.audience] || 'public',
    author: { id: currentUser.id, name: currentUser.displayName || currentUser.username || 'You' },
  }
}
