import { Fragment, forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import MessageBubble from './MessageBubble'
import Avatar from './Avatar'
import { ThreadSkeleton } from './Skeletons'
import { dayLabel, isNearBottom } from './helpers'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion'

/**
 * Airplane shown every 20 messages — clickable passport trigger.
 */
function PassportPlane() {
  return (
    <div className="mb-1 flex justify-center pt-2">
      <button
        type="button"
        className="px-msg-rise flex items-center gap-2 rounded-full border border-[color:var(--c-border)] rd-msg-panel px-3.5 py-1.5 text-[11px] font-semibold text-[color:var(--c-ink)] shadow-sm transition-colors hover:border-[color:var(--c-crimson)] hover:text-[color:var(--c-crimson)]"
        aria-label="Open Passport"
      >
        <span className="flex items-center gap-1.5">
          <span className="flex h-3 w-3 items-center justify-center text-[color:var(--c-crimson)]">
            <svg className="h-2.5 w-2.5 -rotate-45" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2L4.5 20.29l.71.71L12 4l4.29 4.29L19.5 20.29z"/>
              <path d="M12 16l4-4-4-4-4-4-4 4-4 4z" fill="currentColor" opacity=".3"/>
            </svg>
          </span>
          <span className="font-semibold">Passport</span>
        </span>
      </button>
    </div>
  )
}

/**
 * Gift-card marquee shown after 10 messages — encourages buying a card.
 */
function GiftMarquee() {
  return (
    <div className="px-msg-rise mx-auto mb-1 mt-2 flex items-center gap-2 rounded-full border border-[color:var(--c-border)] rd-msg-panel px-4 py-1.5 text-[11px] font-semibold text-[color:var(--c-ink)] shadow-sm">
      <span className="flex items-center gap-2">
        <span>Gift Card</span>
        <span className="flex items-center gap-1 rounded-full rd-msg-blush px-2 py-0.5 text-[10px] font-bold text-[color:var(--c-crimson)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--c-crimson)]" />
          Buy now
        </span>
      </span>
    </div>
  )
}

/**
 * The scrolling message region.
 *
 * Owns all scroll behaviour: opening at the tail, following new messages only
 * when the reader is near the bottom, a "New messages" jump button otherwise,
 * and loading older history on scroll-up without the viewport jumping. Long
 * threads get the browser-level content-visibility optimisation via the
 * `rd-msg-long` class (see index.css).
 */
const MessageList = forwardRef(function MessageList({
  threadKey, messages, myId, otherUser, loading, hasMore, loadingOlder, onLoadOlder,
  typing, otherRecording, menuOpenId, setMenuOpenId, onEdit, onDelete, onCopy, onReply,
  onReport, onZoom, onReact, editing, editText, setEditText, saveEdit, cancelEdit, onRetrySend,
}, ref) {
  const listRef = useRef(null)
  const atBottomRef = useRef(true)
  const prevCountRef = useRef(messages.length)
  const [unseen, setUnseen] = useState(0)
  const [msgCount, setMsgCount] = useState(0)
  const reduced = usePrefersReducedMotion()

  const scrollToBottom = useCallback((behavior) => {
    const el = listRef.current
    if (!el) return
    atBottomRef.current = true
    setUnseen(0)
    el.scrollTo({ top: el.scrollHeight, behavior: behavior || (reduced ? 'auto' : 'smooth') })
  }, [reduced])

  useImperativeHandle(ref, () => ({
    scrollToMessage(id) {
      document.getElementById(`msg-${id}`)?.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'center',
      })
    },
    scrollToBottom,
  }), [reduced, scrollToBottom])

  // Jump to the tail whenever the open conversation changes.
  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
    atBottomRef.current = true
    prevCountRef.current = messages.length
    setUnseen(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threadKey])

  // On growth, follow the tail only if the reader is already near it.
  useEffect(() => {
    const el = listRef.current
    const grew = messages.length - prevCountRef.current
    prevCountRef.current = messages.length
    if (!el || grew <= 0) return
    if (atBottomRef.current) el.scrollTop = el.scrollHeight
    else setUnseen((n) => n + grew)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length])

  // Pull in a page of history while holding the current viewport steady, so the
  // reader stays on the message they were looking at. Shared by the scroll
  // listener, the "Show earlier messages" button and the ArrowUp key.
  const loadOlderKeepPosition = useCallback(async () => {
    const el = listRef.current
    if (!el || !hasMore || loadingOlder) return
    const prevHeight = el.scrollHeight
    await onLoadOlder?.()
    requestAnimationFrame(() => {
      if (listRef.current) listRef.current.scrollTop += listRef.current.scrollHeight - prevHeight
    })
  }, [hasMore, loadingOlder, onLoadOlder])

  const onScroll = async () => {
    const el = listRef.current
    if (!el) return
    atBottomRef.current = isNearBottom(el)
    if (atBottomRef.current && unseen > 0) setUnseen(0)
    if (el.scrollTop < 80) await loadOlderKeepPosition()
  }

  const onListKeyDown = (e) => {
    const el = listRef.current
    if (e.key === 'ArrowUp' && e.target === el) {
      e.preventDefault()
      loadOlderKeepPosition()
    }
  }

  // Update message count when messages change
  useEffect(() => {
    setMsgCount(messages.length)
  }, [messages])

  const { groups, runStart, runEnd } = useMemo(() => {
    const gs = []
    let lastLabel = null
    let group = []
    for (const m of messages) {
      const label = dayLabel(m.createdAt)
      if (label !== lastLabel) {
        if (group.length) gs.push({ label: lastLabel, items: group })
        group = []
        lastLabel = label
      }
      group.push(m)
    }
    if (group.length) gs.push({ label: lastLabel, items: group })

    const start = new Set()
    const end = new Set()
    for (let i = 0; i < messages.length; i++) {
      const m = messages[i]
      const prev = messages[i - 1]
      const next = messages[i + 1]
      if (!prev || prev.senderId !== m.senderId || prev.deleted) start.add(m.id)
      if (!next || next.senderId !== m.senderId || next.deleted) end.add(m.id)
    }
    return { groups: gs, runStart: start, runEnd: end }
  }, [messages])

  const bubbleHandlers = {
    menuOpenId, setMenuOpenId, onEdit, onDelete, onCopy, onReply, onReport, onZoom, onReact,
    editText, setEditText, onSaveEdit: saveEdit, onCancelEdit: cancelEdit, onRetrySend,
  }

  return (
    <div className="flex h-full flex-col">
      <div
        ref={listRef}
        onScroll={onScroll}
        onKeyDown={onListKeyDown}
        tabIndex={0}
        data-testid="message-list"
        data-secure
        role="log"
        aria-live="polite"
        aria-label="Messages"
        className={`rd-msg-panel flex-1 overflow-y-auto rd-msg-scroll no-scrollbar space-y-1 px-3 py-4 outline-none sm:px-4 ${messages.length > 100 ? 'rd-msg-long' : ''}`}
      >
        {loading && <ThreadSkeleton />}

        {!loading && messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <span className="rd-msg-card flex h-16 w-16 items-center justify-center text-[var(--c-crimson)]">
              <span className="rd-msg-heading text-2xl font-semibold">Hi</span>
            </span>
            <p className="rd-msg-heading mt-4 text-lg font-semibold">Say hello to {otherUser?.displayName || 'them'}</p>
            <p className="rd-msg-muted mt-1 text-sm">This is the start of your conversation.</p>
          </div>
        )}

        {loadingOlder && <p className="rd-msg-muted py-2 text-center text-xs">Loading older messages…</p>}

        {hasMore && !loadingOlder && (
          <div className="flex justify-center pb-1">
            <button
              type="button"
              data-testid="show-earlier"
              onClick={loadOlderKeepPosition}
              className="rd-msg-btn rd-msg-btn-outline px-3.5 py-1.5 text-xs"
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" /> Show earlier messages
            </button>
          </div>
        )}

        {groups.map((g, gi) => (
          <div key={`${g.label}-${gi}`}>
            {g.label && (
              <div className="my-3 flex justify-center">
                <span className="rounded-full border border-[color:var(--c-border)] rd-msg-panel px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-[color:var(--c-muted)]">
                  {g.label}
                </span>
              </div>
            )}
            <div className="space-y-0.5">
            {g.items.map((m) => {
              const globalIdx = messages.indexOf(m)
              return (
                <Fragment key={m.id}>
                  {msgCount > 0 && globalIdx > 0 && globalIdx % 20 === 0 && (
                    <div className="flex justify-center my-2">
                      <PassportPlane />
                    </div>
                  )}
                  {msgCount > 0 && globalIdx > 0 && globalIdx % 10 === 0 && (
                    <div className="flex justify-center my-2">
                      <GiftMarquee />
                    </div>
                  )}
                  <MessageBubble
                    message={m}
                    myId={myId}
                    user={otherUser}
                    showAvatar={String(m.senderId) !== String(myId) && runStart.has(m.id)}
                    showMeta={runEnd.has(m.id)}
                    editing={!!editing && editing.id === m.id}
                    {...bubbleHandlers}
                  />
                </Fragment>
              )
            })}
            </div>
          </div>
        ))}

        {(typing || otherRecording) && (
          <div className="flex items-end gap-1.5 pt-1">
            <Avatar user={otherUser} size={28} />
            <span
              className="rd-msg-bubble-in flex items-center gap-1 border border-[color:var(--c-bubble-in-border)] px-3 py-2 text-[color:var(--c-crimson)]"
              style={{ background: 'var(--c-bubble-in-bg)' }}
            >
              {otherRecording ? (
                <span className="flex items-center gap-1.5 text-[11px] font-medium">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--c-crimson)]" /> recording…
                </span>
              ) : (
                <>
                  <span className="rd-msg-dot" />
                  <span className="rd-msg-dot" />
                  <span className="rd-msg-dot" />
                </>
              )}
            </span>
          </div>
        )}

        {unseen > 0 && (
          <div className="sticky bottom-3 flex justify-center">
            <button
              type="button"
              onClick={() => scrollToBottom()}
              className="rd-msg-btn rd-msg-btn-primary px-3.5 py-1.5 text-xs shadow-lg"
            >
              <ArrowDown className="h-3.5 w-3.5" />
              {unseen === 1 ? 'New message' : `${unseen} new messages`}
            </button>
          </div>
        )}
      </div>
    </div>
  )
})

export default MessageList
