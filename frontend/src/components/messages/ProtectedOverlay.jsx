import { Lock } from 'lucide-react'
import { useCaptureGuard } from '../ProtectedContent'

/**
 * The single, clean privacy screen for the message thread.
 *
 * It replaces the platform-wide SecurityShield inside the chat column only: one
 * full-thread frosted layer with a lock, a title and one short line — no stacked
 * or overlapping boxes, no overflowing text. `blocked` (window lost focus) lifts
 * automatically; `locked` (screen share detected) needs the explicit Continue.
 */
export default function ProtectedOverlay() {
  const { blocked, locked, warning, unlock } = useCaptureGuard()
  if (!blocked && !locked) return null

  return (
    <div
      data-testid="messages-protected-overlay"
      role="alertdialog"
      aria-modal="true"
      aria-label="Protected content hidden"
      className="absolute inset-0 z-30 flex items-center justify-center rounded-[inherit] bg-[color:var(--c-card)]/70 backdrop-blur-2xl"
    >
      <div className="mx-4 flex max-w-xs flex-col items-center text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl rd-msg-blush text-[var(--c-crimson)]">
          <Lock className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="rd-msg-heading mt-4 text-base font-bold">Protected content hidden</p>
        <p className="rd-msg-muted mt-1 text-xs leading-snug">
          {warning || 'Your messages stay hidden while ROAD.rw is not the active window.'}
        </p>
        {locked && (
          <button type="button" onClick={unlock} className="rd-msg-btn rd-msg-btn-primary mt-4 px-5 text-sm">
            Continue
          </button>
        )}
      </div>
    </div>
  )
}
