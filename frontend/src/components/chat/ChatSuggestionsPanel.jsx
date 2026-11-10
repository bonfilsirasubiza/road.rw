import { Sparkles } from 'lucide-react'
import suggestionService, { SUGGESTION_SURFACES } from '../../services/suggestionService'

/**
 * ChatSuggestionsPanel
 *
 * Renders the contextual quick replies for a chat composer. Clicking (or
 * pressing Enter/Space on) a chip renders its editable template into the
 * composer via `onInsert`. Keyboard users can also arrow through the chips.
 *
 * It is a pure view over `suggestionService` — no network, no hidden state.
 */
export default function ChatSuggestionsPanel({
  surface = SUGGESTION_SURFACES.EVENT_CHAT,
  context = {},
  onInsert,
  label = 'Quick replies',
  className = '',
}) {
  const suggestions = suggestionService.getSuggestions({ surface, ...context })

  const insert = (suggestion) => {
    const text = suggestionService.render(suggestion, context)
    if (text) onInsert?.(text, suggestion)
  }

  const onKeyDown = (event, index) => {
    const isNext = event.key === 'ArrowRight' || event.key === 'ArrowDown'
    const isPrev = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
    if (!isNext && !isPrev) return
    event.preventDefault()
    const buttons = event.currentTarget.parentElement?.querySelectorAll('[data-suggestion-chip]')
    if (!buttons?.length) return
    const next = (index + (isNext ? 1 : buttons.length - 1)) % buttons.length
    buttons[next]?.focus()
  }

  if (!suggestions.length) return null

  return (
    <div className={className} data-testid="chat-suggestions">
      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
      </p>
      <div
        role="list"
        aria-label={label}
        className="flex flex-wrap gap-1.5"
      >
        {suggestions.map((suggestion, index) => (
          <button
            key={suggestion.id}
            type="button"
            role="listitem"
            data-suggestion-chip
            data-testid={`suggestion-${suggestion.id}`}
            onClick={() => insert(suggestion)}
            onKeyDown={(event) => onKeyDown(event, index)}
            title={suggestionService.render(suggestion, context)}
            className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-primary/50 hover:bg-primary/5 hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary/40 dark:border-white/10 dark:bg-night-800 dark:text-slate-200 dark:hover:bg-white/5"
          >
            {suggestion.label}
          </button>
        ))}
      </div>
    </div>
  )
}
