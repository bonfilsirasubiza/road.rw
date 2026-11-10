import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, Phone, Video, MoreVertical, Search, BellOff, Bell, UserRound, HeartOff, Info,
} from 'lucide-react'
import Avatar from './Avatar'
import VerificationTick from '../VerificationTick'

const MENU_ITEM = 'rd-msg-focus flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium hover:bg-[color:var(--c-hover)]'

/**
 * The thread header: identity + presence on the left, call controls and a
 * kebab menu on the right. Destructive actions never sit loose here — they live
 * behind the kebab (End connection) or in the details panel (block / report).
 */
export default function ChatHeader({
  otherUser, online, typing, recording, onBack, onVoice, onVideo, canVoice, canVideo,
  onToggleDetails, onSearch, onOpenProfile, onEndConnection, muted, onToggleMute, detailsOpen,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!menuOpen) return undefined
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menuOpen])

  const status = recording
    ? 'Recording voice…'
    : typing
      ? 'Typing…'
      : online
        ? 'Active now'
        : otherUser?.lastSeenAt
          ? `Last seen ${new Date(otherUser.lastSeenAt).toLocaleDateString()}`
          : 'Last seen recently'

  return (
    <div className="flex shrink-0 items-center gap-3 border-b border-[color:var(--c-border)] bg-white px-3 py-2.5 sm:px-4">
      <button type="button" onClick={onBack} aria-label="Back to conversations" className="rd-msg-btn rd-msg-btn-ghost h-11 w-11 shrink-0 p-0 lg:hidden">
        <ArrowLeft className="h-5 w-5" />
      </button>

      <button type="button" onClick={onToggleDetails} className="rd-msg-focus flex min-w-0 flex-1 items-center gap-3 text-left" aria-label="Conversation details">
        <Avatar user={otherUser} size={44} online={online} />
        <span className="min-w-0">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="rd-msg-heading truncate text-base font-bold">{otherUser?.displayName || 'Member'}</span>
            <VerificationTick user={otherUser} size="md" />
          </span>
          <span
            className="block truncate text-xs"
            style={{ color: typing || recording ? 'var(--c-crimson)' : online ? 'var(--c-online)' : 'var(--c-muted)' }}
          >
            {status}
          </span>
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-0.5">
        <button type="button" onClick={onVoice} aria-label="Voice call" title={canVoice ? 'Voice call' : 'Voice call — paid feature'} className="rd-msg-btn rd-msg-btn-ghost h-11 w-11 p-0">
          <Phone className="h-5 w-5" />
        </button>
        <button type="button" onClick={onVideo} aria-label="Video call" title={canVideo ? 'Video call' : 'Video call — paid feature'} className="rd-msg-btn rd-msg-btn-ghost h-11 w-11 p-0">
          <Video className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onToggleDetails}
          aria-label="Conversation details"
          aria-pressed={!!detailsOpen}
          title="Conversation details"
          className={`rd-msg-btn h-11 w-11 p-0 ${detailsOpen ? 'rd-msg-blush' : 'rd-msg-btn-ghost'}`}
          style={detailsOpen ? { color: 'var(--c-crimson)' } : undefined}
        >
          <Info className="h-5 w-5" />
        </button>

        <span className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="More options"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="rd-msg-btn rd-msg-btn-ghost h-11 w-11 p-0"
          >
            <MoreVertical className="h-5 w-5" />
          </button>
          {menuOpen && (
            <div role="menu" className="rd-msg-panel absolute right-0 top-12 z-40 min-w-[190px] rounded-xl border border-[color:var(--c-border)] p-1 shadow-xl">
              <button type="button" role="menuitem" className={MENU_ITEM} onClick={() => { setMenuOpen(false); onSearch?.() }}>
                <Search className="h-3.5 w-3.5" /> Search messages
              </button>
              <button type="button" role="menuitem" className={MENU_ITEM} onClick={() => { setMenuOpen(false); onToggleMute?.() }}>
                {muted ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
                {muted ? 'Unmute' : 'Mute'}
              </button>
              <button type="button" role="menuitem" className={MENU_ITEM} onClick={() => { setMenuOpen(false); onOpenProfile?.() }}>
                <UserRound className="h-3.5 w-3.5" /> View profile
              </button>
              <button type="button" role="menuitem" className={MENU_ITEM} onClick={() => { setMenuOpen(false); onToggleDetails?.() }}>
                <Info className="h-3.5 w-3.5" /> Conversation details
              </button>
              <button type="button" role="menuitem" className={`${MENU_ITEM} text-[color:var(--c-danger-ink)]`} onClick={() => { setMenuOpen(false); onEndConnection?.() }}>
                <HeartOff className="h-3.5 w-3.5" /> End connection
              </button>
            </div>
          )}
        </span>
      </div>
    </div>
  )
}
