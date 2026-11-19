import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, Phone, Video, MoreVertical, Search, BellOff, Bell, UserRound, HeartOff, Info,
} from 'lucide-react'
import Avatar from './Avatar'
import VerificationTick from '../VerificationTick'

const MENU_ITEM =
  'rd-msg-focus group flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-[color:var(--c-ink)] transition-all duration-200 hover:translate-x-0.5 hover:bg-[color:var(--c-hover)]'

const HEADER_CSS = `
@keyframes chIn { from { opacity: 0 } to { opacity: 1 } }
@keyframes chMenuIn { from { opacity: 0; transform: translateY(-6px) } to { opacity: 1; transform: none } }
@keyframes chDot { 0%, 100% { opacity: .45; transform: translateY(0) } 50% { opacity: 1; transform: translateY(-3px) } }

.rd-ch {
  position: relative;
  background: var(--c-card);
  border-bottom: 1px solid var(--c-border);
  animation: chIn .25s ease-out both;
}

.rd-ch-inner { position: relative; z-index: 1 }

.rd-ch-avatar { transition: transform .2s ease }
.rd-ch-avatar:hover { transform: scale(1.04) }

.rd-ch-id { transition: opacity .2s ease }
.rd-ch-id:hover { opacity: .88 }

.rd-ch-dot { width: 8px; height: 8px; border-radius: 999px; display: inline-block }
.rd-ch-dot[data-live="1"] { background: var(--c-online, #16a34a) }
.rd-ch-dot[data-live="0"] { background: #cbd5e1 }

.rd-ch-wave { display: inline-flex; align-items: flex-end; gap: 2px; height: 11px }
.rd-ch-wave i { width: 3px; height: 100%; background: var(--c-crimson, #d80f45); border-radius: 2px; animation: chDot .9s ease-in-out 3 }
.rd-ch-wave i:nth-child(2) { animation-delay: .12s }
.rd-ch-wave i:nth-child(3) { animation-delay: .24s }

.rd-ch-btn {
  position: relative; display: grid; place-items: center;
  border-radius: 12px; border: 1px solid var(--c-border);
  background: var(--c-card); color: var(--c-muted, #4b5563);
  transition: background .18s ease, color .18s ease, border-color .18s ease, transform .18s ease;
}
.rd-ch-btn:hover { background: var(--c-hover); color: var(--c-crimson, #d80f45); border-color: var(--c-crimson, #d80f45) }
.rd-ch-btn:active { transform: scale(.96) }
.rd-ch-btn:focus-visible { outline: 2px solid var(--c-crimson, #d80f45); outline-offset: 2px }
.rd-ch-btn[data-active="1"] { background: var(--c-blush); border-color: var(--c-crimson, #d80f45); color: var(--c-crimson, #d80f45) }

.rd-ch-menu {
  animation: chMenuIn .18s ease-out both;
  background: var(--c-card);
  border: 1px solid var(--c-border);
  box-shadow: 0 18px 40px -18px rgba(140, 20, 55, .35);
}
.rd-ch-menu::before {
  content: ""; position: absolute; top: -6px; right: 14px; width: 12px; height: 12px;
  background: var(--c-card); border-top: 1px solid var(--c-border);
  border-left: 1px solid var(--c-border); transform: rotate(45deg);
}

.rd-ch-name { font-family: 'Playfair Display', Georgia, 'Times New Roman', serif; font-weight: 600 }
.rd-ch-danger { color: var(--c-danger-ink, #b3123a) }
.rd-ch-danger:hover { background: var(--c-danger-bg) !important }

@media (prefers-reduced-motion: reduce) {
  .rd-ch *, .rd-ch::before, .rd-ch::after { animation: none !important; transition: none !important }
}
`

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
    const onEsc = (e) => { if (e.key === 'Escape') setMenuOpen(false) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', onEsc)
    }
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

  const statusColor = typing || recording
    ? 'var(--c-crimson, #d80f45)'
    : online
      ? 'var(--c-online, #16a34a)'
      : 'var(--c-muted, #8a8a93)'

  return (
    <>
      <style>{HEADER_CSS}</style>

      <div className="rd-ch flex shrink-0 items-center gap-2.5 px-3 py-2.5 sm:px-4">
        <div className="rd-ch-inner flex w-full items-center gap-3">
          {/* Back (mobile) */}
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to conversations"
            className="rd-ch-btn h-11 w-11 shrink-0 p-0 lg:hidden"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          {/* Identity */}
          <button
            type="button"
            onClick={onToggleDetails}
            className="rd-ch-id rd-msg-focus flex min-w-0 flex-1 items-center gap-3 text-left"
            aria-label="Conversation details"
          >
            <span className="rd-ch-avatar">
              <Avatar user={otherUser} size={44} online={online} />
            </span>
            <span className="min-w-0">
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="rd-ch-name truncate text-[17px] leading-tight">
                  {otherUser?.displayName || 'Member'}
                </span>
                <VerificationTick user={otherUser} size="md" />
              </span>
              <span
                className="mt-0.5 flex items-center gap-1.5 truncate text-xs font-medium"
                style={{ color: statusColor }}
              >
                {(typing || recording) ? (
                  <>
                    <span className="rd-ch-wave" aria-hidden="true"><i /><i /><i /></span>
                    <span>{status}</span>
                  </>
                ) : (
                  <>
                    <span className="rd-ch-dot" data-live={online ? 1 : 0} aria-hidden="true" />
                    <span>{status}</span>
                  </>
                )}
              </span>
            </span>
          </button>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onVoice}
              aria-label="Voice call"
              title={canVoice ? 'Voice call' : 'Voice call — paid feature'}
              className="rd-ch-btn h-11 w-11 p-0"
            >
              <Phone className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={onVideo}
              aria-label="Video call"
              title={canVideo ? 'Video call' : 'Video call — paid feature'}
              className="rd-ch-btn h-11 w-11 p-0"
            >
              <Video className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={onToggleDetails}
              aria-label="Conversation details"
              aria-pressed={!!detailsOpen}
              title="Conversation details"
              className="rd-ch-btn h-11 w-11 p-0"
              data-active={detailsOpen ? 1 : 0}
            >
              <Info className="h-[18px] w-[18px]" />
            </button>

            <span className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="More options"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="rd-ch-btn h-11 w-11 p-0"
                data-active={menuOpen ? 1 : 0}
              >
                <MoreVertical className="h-[18px] w-[18px]" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="rd-ch-menu absolute right-0 top-12 z-40 min-w-[210px] rounded-2xl p-1.5"
                >
                  <button
                    type="button"
                    role="menuitem"
                    className={MENU_ITEM}
                    onClick={() => { setMenuOpen(false); onSearch?.() }}
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-md rd-msg-blush text-[color:var(--c-crimson)]">
                      <Search className="h-3.5 w-3.5" />
                    </span>
                    Search messages
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className={MENU_ITEM}
                    onClick={() => { setMenuOpen(false); onToggleMute?.() }}
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-md rd-msg-blush text-[color:var(--c-crimson)]">
                      {muted ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
                    </span>
                    {muted ? 'Unmute notifications' : 'Mute notifications'}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className={MENU_ITEM}
                    onClick={() => { setMenuOpen(false); onOpenProfile?.() }}
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-md rd-msg-blush text-[color:var(--c-crimson)]">
                      <UserRound className="h-3.5 w-3.5" />
                    </span>
                    View profile
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className={MENU_ITEM}
                    onClick={() => { setMenuOpen(false); onToggleDetails?.() }}
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-md rd-msg-blush text-[color:var(--c-crimson)]">
                      <Info className="h-3.5 w-3.5" />
                    </span>
                    Conversation details
                  </button>
                  <div className="my-1 h-px bg-[color:var(--c-border,rgba(0,0,0,.08))]" />
                  <button
                    type="button"
                    role="menuitem"
                    className={`${MENU_ITEM} rd-ch-danger`}
                    onClick={() => { setMenuOpen(false); onEndConnection?.() }}
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-md rd-msg-blush text-[color:var(--c-danger-ink)]">
                      <HeartOff className="h-3.5 w-3.5" />
                    </span>
                    End connection
                  </button>
                </div>
              )}
            </span>
          </div>
        </div>
      </div>
    </>
  )
}