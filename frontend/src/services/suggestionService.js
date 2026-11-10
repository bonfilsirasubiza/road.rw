/**
 * SuggestionService
 *
 * Supplies contextual quick replies / conversation starters for a chat
 * composer (an event group chat, a manager-to-owner message, ...).
 *
 * The interface is intentionally tiny so the UI never has to know whether the
 * suggestions come from local rules (now, offline, deterministic) or from a
 * server (later). Today it is a rule engine: each rule decides whether it
 * applies to the current context and carries an editable template.
 *
 *   const list = suggestionService.getSuggestions({ surface: 'event-chat' })
 *   const text = suggestionService.render(list[0], { venue: 'Kigali Arena' })
 *
 * `render` and `getSuggestions` are the only things callers use, which keeps a
 * future API-backed implementation a drop-in replacement.
 */

export const SUGGESTION_SURFACES = {
  EVENT_CHAT: 'event-chat',
  MANAGER_CHAT: 'manager-chat',
}

/**
 * Default rule set. `when` receives the context and returns whether the
 * suggestion should appear; omitting it means "always show". `{{token}}`
 * placeholders in `template` are filled from the context by `render`.
 */
export const DEFAULT_SUGGESTION_RULES = [
  {
    id: 'share-meeting-point',
    label: 'Share meeting point',
    template: 'Meeting point is {{venue}} at {{time}}. Coming from {{origin}} — see you there!',
    surfaces: [SUGGESTION_SURFACES.EVENT_CHAT],
  },
  {
    id: 'running-late',
    label: 'Running 10 minutes late',
    template: "Running about 10 minutes late — start without me if you need to, I'm on my way.",
    surfaces: [SUGGESTION_SURFACES.EVENT_CHAT, SUGGESTION_SURFACES.MANAGER_CHAT],
    // Only nudged once the start time is close; used by callers that pass it.
    when: (ctx) => ctx.minutesToStart == null || ctx.minutesToStart <= 90,
  },
  {
    id: 'everyone-set',
    label: 'Is everyone set?',
    template: 'Is everyone set? Reply here when you are on the way so we know who to wait for.',
    surfaces: [SUGGESTION_SURFACES.EVENT_CHAT],
  },
  {
    id: 'share-live-location',
    label: 'Share my live location',
    template: 'Sharing my live location now — tap to follow along and check we are on track.',
    surfaces: [SUGGESTION_SURFACES.EVENT_CHAT, SUGGESTION_SURFACES.MANAGER_CHAT],
  },
]

const TOKEN_RE = /\{\{\s*([\w.]+)\s*\}\}/g

export class SuggestionService {
  constructor(rules = DEFAULT_SUGGESTION_RULES) {
    this.rules = rules
  }

  /**
   * Return the suggestions that apply to a context, newest-first order kept
   * stable. Context shape: { surface, minutesToStart, ...freeform tokens }.
   */
  getSuggestions(context = {}) {
    const surface = context.surface
    return this.rules.filter((rule) => {
      if (surface && rule.surfaces && !rule.surfaces.includes(surface)) return false
      if (typeof rule.when === 'function') {
        try {
          return !!rule.when(context)
        } catch {
          return false
        }
      }
      return true
    })
  }

  /** Fill a suggestion's template from the context. Unknown tokens are blanked. */
  render(suggestion, context = {}) {
    if (!suggestion) return ''
    const template = typeof suggestion === 'string' ? suggestion : suggestion.template || ''
    return template.replace(TOKEN_RE, (_, token) => {
      const value = token
        .split('.')
        .reduce((acc, key) => (acc == null ? acc : acc[key]), context)
      return value == null ? '' : String(value)
    })
  }
}

export const suggestionService = new SuggestionService()

export default suggestionService
