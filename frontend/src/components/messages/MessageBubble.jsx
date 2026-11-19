import { memo, useEffect, useRef, useState } from 'react'
import { CheckCheck, Clock, AlertCircle, SmilePlus, ShieldHalf, RotateCcw } from 'lucide-react'
import Avatar from './Avatar'
import MessageMenu from './MessageMenu'
import AttachmentView from './AttachmentView'
import { ProtectedMessage, ProtectedReveal, useCaptureGuard } from '../ProtectedContent'
import { fmtTime, fmtDateStamp, tokenizeText } from './helpers'

const REACT_EMOJIS = ['❤️', '😂', '👍', '😮', '😢', '🔥', '👏', '🎉']
const LINK_CLASS = 'underline underline-offset-2 break-all'

function BodyText({ text }) {
  const tokens = tokenizeText(text)
  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-[1.55] [overflow-wrap:anywhere]">
      {tokens.map((tok, i) =>
        tok.type === 'link' ? (
          <a
            key={i}
            href={tok.value.startsWith('http') ? tok.value : `https://${tok.value}`}
            target="_blank"
            rel="noreferrer noopener"
            className={LINK_CLASS}
            onClick={(e) => e.stopPropagation()}
          >
            {tok.value}
          </a>
        ) : (
          <span key={i}>{tok.value}</span>
        ),
      )}
    </p>
  )
}

function StatusTick({ message, mine }) {
  if (!mine || message.deleted) return null
  if (message._optimistic && message._status === 'failed') {
    return <AlertCircle className="h-3.5 w-3.5 text-white" aria-label="Failed to send" />
  }
  if (message._optimistic || message._status === 'sending') {
    return <Clock className="h-3 w-3 opacity-70" aria-label="Sending" />
  }
  if (message.readAt) {
    return <CheckCheck className="h-3.5 w-3.5 text-white" aria-label="Read" />
  }
  return <CheckCheck className="h-3.5 w-3.5 opacity-60" aria-label="Delivered" />
}

function MessageBubble({
  message, myId: myIdProp, user, showAvatar, showMeta, menuOpenId, setMenuOpenId,
  onEdit, onDelete, onCopy, onReply, onReport, onZoom, onReact,
  editing, editText, setEditText, onSaveEdit, onCancelEdit, onRetrySend,
}) {
  const myId = myIdProp ?? message.myId?._id ?? message.myId
  const mine =
    message.mine === true ||
    (myId != null && String(message.senderId) === String(myId)) ||
    (message._senderId != null && String(message.sender?.id) === String(message._senderId))
  const isDeleted = message.deleted
  const replyTo = message.replyTo
  const [pickOpen, setPickOpen] = useState(false)
  const pickerRef = useRef(null)
  const [revealed, setRevealed] = useState(false)
  const { blocked: captureBlocked } = useCaptureGuard()

  const watermark = [user?.displayName || user?.username, message.createdAt ? fmtDateStamp(message.createdAt) : null]
    .filter(Boolean)
    .join(' · ')

  useEffect(() => {
    if (!pickOpen) return undefined
    const close = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) setPickOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [pickOpen])

  const reactions = message.reactions || []

  const replyStrip = replyTo ? (
    <div className="mb-1.5 rounded-lg border-l-2 border-[color:var(--c-crimson)] bg-[color:var(--c-hover)] px-2.5 py-1.5 text-xs text-[color:var(--c-muted)]">
      <span className="font-semibold">{String(replyTo.senderId) === String(myId) ? 'You' : user?.displayName || 'Them'}</span>
      <p className="mt-0.5 truncate text-[11px]">{replyTo.protectedMessage ? 'Protected message' : replyTo.content || 'Attachment'}</p>
    </div>
  ) : null

  const renderBody = () => {
    if (editing) {
      return (
        <div className="flex items-center gap-2">
          <input
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onSaveEdit()
              if (e.key === 'Escape') onCancelEdit()
            }}
            autoFocus
            maxLength={4000}
            aria-label="Edit message"
            className="rd-msg-input min-h-0 flex-1 rounded-lg px-2 py-1 text-sm"
          />
          <button type="button" onClick={onSaveEdit} className="text-xs font-semibold underline">Save</button>
          <button type="button" onClick={onCancelEdit} className="text-xs opacity-70">✕</button>
        </div>
      )
    }
    if (isDeleted) {
      return <p className="text-[13px] italic opacity-70">This message was deleted</p>
    }
    if (message.protectedMessage && !mine) {
      return (
        <>
          {replyStrip}
          <div className="min-w-0">
            {revealed ? (
              <ProtectedMessage revealed blocked={captureBlocked} viewerLabel={watermark} tone="peer">
                <BodyText text={message.content} mine={false} />
              </ProtectedMessage>
            ) : (
              <ProtectedReveal onReveal={() => setRevealed(true)} />
            )}
            <span className="mt-1 flex items-center gap-1 text-[10px] opacity-70">
              <ShieldHalf className="h-3 w-3" aria-hidden="true" /> Protected
            </span>
          </div>
        </>
      )
    }
    return (
      <>
        {replyStrip}
        {message.content && (
          message.protectedMessage ? (
            <ProtectedMessage revealed blocked={captureBlocked} viewerLabel={watermark} tone="mine">
              <BodyText text={message.content} mine={mine} />
            </ProtectedMessage>
          ) : (
            <BodyText text={message.content} mine={mine} />
          )
        )}
        {message.attachmentUrl ? (
          <AttachmentView
            message={message}
            onZoom={onZoom}
            uploading={!!message._uploading}
            progress={message._progress || 0}
            onRetry={onRetrySend}
          />
        ) : null}
        {message.content && message.editedAt && <span className="ml-1 text-[10px] opacity-60">(edited)</span>}
      </>
    )
  }

  return (
    <div
      id={`msg-${message.id}`}
      className={`rd-msg-row group flex ${mine ? 'justify-end' : 'justify-start'} ${showAvatar ? 'mt-1.5' : ''}`}
    >
      {!mine && (
        <span className="mr-1.5 w-7 shrink-0 self-end">
          {showAvatar && <Avatar user={user} size={28} />}
        </span>
      )}
      <div
        className={`relative max-w-[78%] px-3.5 py-2.5 shadow-sm sm:max-w-[64%] ${
          mine
            ? 'rd-msg-bubble-out border border-[color:var(--c-bubble-out-border)]'
            : 'rd-msg-bubble-in border border-[color:var(--c-bubble-in-border)]'
        }`}
        style={
          mine
            ? { background: 'var(--c-bubble-out-bg)', color: 'var(--c-bubble-out-ink)' }
            : { background: 'var(--c-bubble-in-bg)', color: 'var(--c-bubble-in-ink)' }
        }
      >
        {renderBody()}

        {!isDeleted && onReact && (
          <div className={`mt-1.5 flex flex-wrap items-center gap-1.5 ${mine ? 'justify-end' : 'justify-start'}`}>
            {reactions.map((r) => (
              <button
                key={r.emoji}
                type="button"
                onClick={() => onReact(message.id, r.emoji)}
                title={r.me ? 'Remove your reaction' : 'React'}
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium transition hover:scale-105"
                style={
                  r.me
                    ? { background: 'var(--c-blush)', color: 'var(--c-crimson)' }
                    : { background: 'var(--c-hover)' }
                }
              >
                <span className="text-[13px] leading-none">{r.emoji}</span>
                {r.count > 1 && <span>{r.count}</span>}
              </button>
            ))}
            <div className="relative" ref={pickerRef}>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setPickOpen((o) => !o) }}
                title="React"
                aria-label="Add reaction"
                className="rd-msg-focus rounded-full p-0.5 text-[color:var(--c-muted)] opacity-0 transition hover:text-[color:var(--c-ink)] group-hover:opacity-100 focus:opacity-100"
              >
                <SmilePlus className="h-3.5 w-3.5" />
              </button>
              {pickOpen && (
                <div className={`rd-msg-panel absolute bottom-full z-30 mb-1 flex gap-1 rounded-xl border border-[color:var(--c-border)] p-1.5 shadow-lg ${mine ? 'right-0' : 'left-0'}`}>
                  {REACT_EMOJIS.map((em) => (
                    <button key={em} type="button" className="rounded-md p-0.5 text-lg leading-none transition hover:scale-125" onClick={() => { setPickOpen(false); onReact(message.id, em) }}>
                      {em}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {showMeta && !editing && (
          <div className={`mt-1 flex items-center gap-1 ${mine ? 'justify-end' : 'justify-start'}`}>
            <span className={`text-[11px] opacity-80 ${mine ? 'text-white/90' : 'text-[color:var(--c-muted)]'}`}>{fmtTime(message.createdAt)}</span>
            <StatusTick message={message} mine={mine} />
          </div>
        )}

        {message._optimistic && message._status === 'failed' && onRetrySend && (
          <button type="button" onClick={onRetrySend} className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-red-500">
            <RotateCcw className="h-3 w-3" /> Retry
          </button>
        )}

        <span className="absolute -right-2 -top-2 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
          <MessageMenu
            message={message}
            mine={mine}
            onEdit={() => onEdit(message)}
            onDelete={() => onDelete(message)}
            onCopy={() => onCopy(message)}
            onReply={() => onReply(message)}
            onReport={() => onReport(message)}
            open={menuOpenId === message.id}
            onToggle={setMenuOpenId}
          />
        </span>
      </div>
    </div>
  )
}

export default memo(MessageBubble)
