import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, Phone, Video, MoreVertical, Search, BellOff, Bell, UserRound, HeartOff, Info,
} from 'lucide-react'
import Avatar from './Avatar'
import VerificationTick from '../VerificationTick'

const MENU_ITEM =
  'rd-msg-focus group flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-[color:var(--c-ink)] transition-all duration-200 hover:translate-x-0.5 hover:bg-[color:var(--c-hover)]'

/* ------------------------------------------------------------------ *
 * Inline keyframes — keeps everything self-contained in this file.
 * ------------------------------------------------------------------ */
const HEADER_CSS = `
@keyframes chFloat { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }
@keyframes chPulse { 0% { box-shadow: 0 0 0 0 rgba(34,197,94,.6) } 70% { box-shadow: 0 0 0 8px rgba(34,197,94,0) } 100% { box-shadow: 0 0 0 0 rgba(34,197,94,0) } }
@keyframes chBeat { 0%,100% { transform: scale(1) } 20% { transform: scale(1.15) } 40% { transform: scale(.96) } 60% { transform: scale(1.08) } }
@keyframes chShimmer { 0% { background-position: -200% 0 } 100% { background-position: 200% 0 } }
@keyframes chMenuIn { from { opacity: 0; transform: translateY(-8px) scale(.96) } to { opacity: 1; transform: translateY(0) scale(1) } }
@keyframes chRipple { 0% { transform: scale(.4); opacity: .6 } 100% { transform: scale(2.4); opacity: 0 } }
@keyframes chWave { 0%,100% { transform: scaleY(.5) } 50% { transform: scaleY(1) } }
@keyframes chDot { 0%,100% { opacity: .35 } 50% { opacity: 1 } }

.rd-ch {
  position: relative;
  background: linear-gradient(180deg, rgba(255,255,255,.94), rgba(255,255,255,.86));
  backdrop-filter: blur(14px) saturate(1.4);
  -webkit-backdrop-filter: blur(14px) saturate(1.4);
  border-bottom: 1px solid rgba(216, 15, 69, .12);
  box-shadow: 0 10px 30px -18px rgba(216,15,69,.35), 0 1px 0 rgba(255,255,255,.9) inset;
  transition: box-shadow .3s ease;
}
.rd-ch:hover { box-shadow: 0 14px 36px -18px rgba(216,15,69,.45), 0 1px 0 rgba(255,255,255,.9) inset }

/* ambient floating orbs behind the header content */
.rd-ch::before, .rd-ch::after {
  content: ""; position: absolute; border-radius: 999px; filter: blur(28px);
  pointer-events: none; z-index: 0; opacity: .55;
}
.rd-ch::before {
  width: 180px; height: 180px; top: -90px; left: 8%;
  background: radial-gradient(circle, rgba(255,51,102,.35), transparent 70%);
  animation: chFloat 8s ease-in-out infinite;
}
.rd-ch::after {
  width: 160px; height: 160px; top: -70px; right: 10%;
  background: radial-gradient(circle, rgba(122,168,255,.30), transparent 70%);
  animation: chFloat 9s ease-in-out infinite reverse;
}

.rd-ch-inner { position: relative; z-index: 1 }

/* avatar wrapper gets a subtle halo */
.rd-ch-avatar { position: relative; transition: transform .35s cubic-bezier(.2,.8,.2,1) }
.rd-ch-avatar:hover { transform: scale(1.06) }
.rd-ch-avatar::after {
  content: ""; position: absolute; inset: -4px; border-radius: 999px; z-index: -1;
  background: conic-gradient(from 90deg, #ff3366, #ff9ab8, #ff3366);
  opacity: 0; transition: opacity .3s ease; filter: blur(6px);
}
.rd-ch-avatar:hover::after { opacity: .7 }

/* the identity button lifts gently */
.rd-ch-id { transition: transform .25s cubic-bezier(.2,.8,.2,1) }
.rd-ch-id:hover { transform: translateX(2px) }

/* presence dot */
.rd-ch-dot { width: 9px; height: 9px; border-radius: 999px; display: inline-block }
.rd-ch-dot[data-live="1"] { background: #22c55e; animation: chPulse 2s infinite }
.rd-ch-dot[data-live="0"] { background: #b9b9c1 }

/* "typing" wave */
.rd-ch-wave { display: inline-flex; align-items: flex-end; gap: 2px; height: 12px }
.rd-ch-wave i { width: 3px; height: 100%; background: var(--c-crimson); border-radius: 2px; animation: chWave .9s ease-in-out infinite }
.rd-ch-wave i:nth-child(2) { animation-delay: .15s }
.rd-ch-wave i:nth-child(3) { animation-delay: .3s }

/* 3D buttons */
.rd-ch-btn {
  position: relative; display: grid; place-items: center;
  border-radius: 14px; border: 1px solid transparent;
  background: linear-gradient(180deg, rgba(255,255,255,.9), rgba(255,240,245,.85));
  color: var(--c-ink, #1f1f24);
  box-shadow: 0 2px 0 rgba(255,255,255,.9) inset, 0 6px 14px -8px rgba(0,0,0,.18), 0 1px 0 rgba(255,255,255,.7);
  transition: transform .2s cubic-bezier(.2,.8,.2,1), box-shadow .25s, background .2s, color .2s;
}
.rd-ch-btn:hover { transform: translateY(-2px) scale(1.05); color: var(--c-crimson, #d80f45); box-shadow: 0 2px 0 rgba(255,255,255,.9) inset, 0 12px 20px -10px rgba(216,15,69,.45) }
.rd-ch-btn:active { transform: translateY(0) scale(.94) }
.rd-ch-btn:focus-visible { outline: 2px solid var(--c-crimson, #d80f45); outline-offset: 2px }

/* pulsing ring on active call button */
.rd-ch-btn[data-active="1"] { background: linear-gradient(180deg,#ff3366,#d80f45); color: #fff }
.rd-ch-btn[data-active="1"]::before {
  content: ""; position: absolute; inset: 0; border-radius: inherit;
  border: 2px solid rgba(216,15,69,.6); animation: chRipple 1.8s ease-out infinite;
}

/* premium kebab menu */
.rd-ch-menu {
  animation: chMenuIn .22s cubic-bezier(.2,.8,.2,1);
  background: linear-gradient(180deg, rgba(255,255,255,.98), rgba(255,244,248,.96));
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(216,15,69,.14);
  box-shadow: 0 20px 40px -16px rgba(216,15,69,.35), 0 1px 0 rgba(255,255,255,.9) inset;
}
.rd-ch-menu::before {
  content: ""; position: absolute; top: -6px; right: 14px; width: 12px; height: 12px;
  background: inherit; border-top: 1px solid rgba(216,15,69,.14);
  border-left: 1px solid rgba(216,15,69,.14); transform: rotate(45deg);
}

/* destructive item tint on hover */
.rd-ch-danger { color: #b3261e }
.rd-ch-danger:hover { background: rgba(179,38,30,.08) !important }

/* title shimmer (subtle) */
.rd-ch-name { background-image: linear-gradient(90deg,#1f1f24 0%,#1f1f24 45%,#d80f45 50%,#1f1f24 55%,#1f1f24 100%); background-size: 200% auto; -webkit-background-clip: text; background-clip: text; color: transparent; transition: background-position .6s ease }
.rd-ch-id:hover .rd-ch-name { background-position: -100% 0 }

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

      <div className="rd-ch flex shrink-0 items-center gap-3 px-3 py-2.5 sm:px-4">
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
                <span className="rd-ch-name truncate text-base font-extrabold tracking-tight">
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
                    <span className="grid h-6 w-6 place-items-center rounded-md bg-pink-50 text-[color:var(--c-crimson)]">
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
                    <span className="grid h-6 w-6 place-items-center rounded-md bg-pink-50 text-[color:var(--c-crimson)]">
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
                    <span className="grid h-6 w-6 place-items-center rounded-md bg-pink-50 text-[color:var(--c-crimson)]">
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
                    <span className="grid h-6 w-6 place-items-center rounded-md bg-pink-50 text-[color:var(--c-crimson)]">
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
                    <span className="grid h-6 w-6 place-items-center rounded-md bg-red-50 text-[color:var(--c-danger-ink,#b3261e)]">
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