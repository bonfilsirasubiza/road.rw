/**
 * Pure connect state machine for a match card / profile drawer.
 *
 *   none --request--> requested --accept--> connected
 *   requested --cancel--> none
 *
 * Kept as a pure function so the transitions can be unit-tested without React
 * and shared by both the card button and the drawer.
 */
export const CONNECT = {
  NONE: 'none',
  REQUESTED: 'requested',
  CONNECTED: 'connected',
}

export function reduceConnect(state = CONNECT.NONE, action = {}) {
  switch (action.type) {
    case 'request':
      return state === CONNECT.NONE ? CONNECT.REQUESTED : state
    case 'accept':
      return state === CONNECT.REQUESTED ? CONNECT.CONNECTED : state
    case 'cancel':
      return state === CONNECT.REQUESTED ? CONNECT.NONE : state
    case 'reset':
      return CONNECT.NONE
    default:
      return state
  }
}

export function connectLabelKey(state) {
  if (state === CONNECT.CONNECTED) return 'connected'
  if (state === CONNECT.REQUESTED) return 'requested'
  return 'connect'
}
