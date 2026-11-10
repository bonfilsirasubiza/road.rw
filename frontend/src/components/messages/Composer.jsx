import { useEffect, useRef, useState } from 'react'
import {
  Paperclip, Mic, Smile, Send, X, Loader, ShieldHalf, Crown, Image as ImageIcon, FileText,
} from 'lucide-react'
import { formatDuration, formatSize } from './helpers'

const EMOJIS = ['😀', '😂', '🥰', '😎', '🤔', '👍', '🙏', '🔥', '❤️', '🎉', '😢', '😮', '👏', '✅', '✨', '🌍']
const MAX_LINES = 5

/**
 * The message composer.
 *
 * Auto-growing textarea (max 5 lines), Enter to send / Shift+Enter for a new
 * line, emoji picker, attach and mic controls, and drag/drop + paste staging
 * with a removable preview chip. Recording replaces the row with a red timer
 * bar carrying Cancel and Send.
 */
export default function Composer({
  value, onChange, onSend, onSendFile, validateFile, sending, sendingFile, disabled,
  replyTo, onCancelReply, recording, seconds, onStartRecording, onStopRecord, onCancelRecord,
  onTypingChange, onToast, canProtect, sendProtected, onToggleProtect, offline,
}) {
  const [staged, setStaged] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef(null)
  const textRef = useRef(null)
  const emojiRef = useRef(null)

  const busy = sending || sendingFile

  useEffect(() => {
    if (!staged || !staged.type?.startsWith('image/')) {
      setPreviewUrl(null)
      return undefined
    }
    const url = URL.createObjectURL(staged)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [staged])

  useEffect(() => {
    if (!emojiOpen) return undefined
    const close = (e) => {
      if (emojiRef.current && !emojiRef.current.contains(e.target)) setEmojiOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [emojiOpen])

  useEffect(() => {
    const el = textRef.current
    if (!el) return
    el.style.height = 'auto'
    const line = 22
    el.style.height = `${Math.min(el.scrollHeight, line * MAX_LINES + 20)}px`
  }, [value])

  const stage = (file) => {
    if (!file) return
    const error = validateFile?.(file)
    if (error) {
      onToast?.(error)
      return
    }
    setStaged(file)
  }

  const clearStaged = () => setStaged(null)

  const submit = () => {
    if (disabled || busy) return
    if (staged) {
      onSendFile?.(staged, value.trim())
      clearStaged()
      return
    }
    if (value.trim()) onSend?.()
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  const onPaste = (e) => {
    const file = e.clipboardData?.files?.[0]
    if (file) {
      e.preventDefault()
      stage(file)
    }
  }

  const insertEmoji = (em) => {
    onChange?.(`${value}${em}`)
    setEmojiOpen(false)
    textRef.current?.focus()
  }

  if (recording) {
    return (
      <div className="shrink-0 border-t border-[color:var(--c-border)] bg-white p-3">
        <div className="flex items-center gap-3 rounded-2xl px-3 py-2" style={{ background: 'var(--c-danger-bg)' }}>
          <span className="h-3 w-3 animate-pulse rounded-full" style={{ background: 'var(--c-crimson)' }} />
          <span className="text-sm font-semibold" style={{ color: 'var(--c-danger-ink)' }}>
            Recording… {formatDuration(seconds)}
          </span>
          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={onCancelRecord} className="rd-msg-btn rd-msg-btn-outline min-h-0 px-3 py-1.5 text-xs">
              Cancel
            </button>
            <button type="button" onClick={onStopRecord} className="rd-msg-btn rd-msg-btn-primary min-h-0 px-3 py-1.5 text-xs">
              Send
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className="shrink-0 border-t border-[color:var(--c-border)] bg-white p-3"
      onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        stage(e.dataTransfer?.files?.[0])
      }}
    >
      {replyTo && (
        <div className="mb-2 flex items-center gap-2 rounded-xl border border-[color:var(--c-crimson)]/20 px-3 py-1.5 text-xs" style={{ background: 'var(--c-blush)' }}>
          <span className="shrink-0 font-semibold" style={{ color: 'var(--c-crimson)' }}>
            Replying{replyTo.senderId ? '' : ''}:
          </span>
          <span className="truncate text-[color:var(--c-muted)]">
            {replyTo.deleted ? 'This message was deleted' : replyTo.content || replyTo.attachmentName || 'Attachment'}
          </span>
          <button type="button" onClick={onCancelReply} aria-label="Cancel reply" className="ml-auto shrink-0 text-[color:var(--c-muted)] hover:text-[color:var(--c-ink)]">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {offline && (
        <div className="mb-2 flex items-center gap-2 rounded-xl px-3 py-1.5 text-[11px] font-medium" style={{ background: 'var(--c-blush)', color: 'var(--c-muted)' }}>
          <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" /> Reconnecting…
        </div>
      )}

      {staged && (
        <div className="mb-2 flex items-center gap-2 rounded-xl border border-[color:var(--c-border)] px-2 py-1.5">
          {previewUrl ? (
            <img src={previewUrl} alt="" className="h-9 w-9 rounded-lg object-cover" />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-lg rd-msg-blush text-[var(--c-crimson)]">
              <FileText className="h-4 w-4" />
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-medium">{staged.name}</span>
            <span className="rd-msg-muted block text-[10px]">{formatSize(staged.size)}</span>
          </span>
          <button type="button" onClick={clearStaged} aria-label="Remove attachment" className="rd-msg-focus rounded-full p-1.5 text-[color:var(--c-muted)] hover:bg-[color:var(--c-hover)]">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className={`flex items-end gap-2 rounded-3xl transition ${dragging ? 'ring-2 ring-rose-500/30' : ''}`}>
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          onChange={(e) => { stage(e.target.files?.[0]); if (e.target) e.target.value = '' }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy || disabled}
          aria-label="Attach file"
          title={disabled ? 'Attachments need a paid plan' : 'Attach file'}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
        >
          {sendingFile ? <Loader className="h-4 w-4 animate-spin text-rose-600" /> : <Paperclip className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={onStartRecording}
          disabled={busy || disabled}
          aria-label="Record voice message"
          title={disabled ? 'Voice messages need a paid plan' : 'Record voice message'}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
        >
          <Mic className="h-4 w-4" />
        </button>

        <div className="flex min-w-0 flex-1 items-end rounded-full border border-slate-200 bg-slate-100/80 px-1.5 transition focus-within:border-rose-300 focus-within:ring-2 focus-within:ring-rose-500/10">
          <textarea
            ref={textRef}
            id="composer-text"
            value={value}
            onChange={(e) => { onChange?.(e.target.value); onTypingChange?.(true) }}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            onBlur={() => onTypingChange?.(false)}
            rows={1}
            maxLength={4000}
            placeholder={disabled ? 'Upgrade to keep messaging' : 'Type a message...'}
            disabled={disabled}
            aria-label="Type a message"
            className="min-w-0 flex-1 resize-none bg-transparent px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none disabled:opacity-60"
          />
          <div className="relative mb-1" ref={emojiRef}>
            <button
              type="button"
              onClick={() => setEmojiOpen((o) => !o)}
              disabled={disabled}
              aria-label="Insert emoji"
              aria-haspopup="menu"
              aria-expanded={emojiOpen}
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-600"
            >
              <Smile className="h-4 w-4" />
            </button>
            {emojiOpen && (
              <div className="absolute bottom-11 right-0 z-30 grid w-56 grid-cols-8 gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg" role="menu">
                {EMOJIS.map((em) => (
                  <button key={em} type="button" role="menuitem" onClick={() => insertEmoji(em)} className="rounded-lg p-1 text-lg leading-none hover:bg-slate-100">
                    {em}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {canProtect && (
          <button
            type="button"
            onClick={onToggleProtect}
            disabled={busy}
            aria-label="Send as a protected message"
            aria-pressed={sendProtected}
            title="Send as a protected message"
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition ${sendProtected ? 'bg-rose-50 text-rose-600' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'}`}
          >
            <ShieldHalf className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={submit}
          disabled={busy || disabled || (!value.trim() && !staged)}
          aria-label="Send message"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-600 text-white shadow-md transition hover:bg-rose-700 active:scale-95 disabled:opacity-50"
        >
          {busy ? <Loader className="h-4 w-4 animate-spin" /> : staged && !value.trim() ? <ImageIcon className="h-4 w-4" /> : <Send className="h-4 w-4" />}
        </button>
      </div>

      {disabled && (
        <button
          type="button"
          onClick={() => onToast?.('Message limit reached')}
          className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--c-crimson)]"
        >
          <Crown className="h-3 w-3" /> Upgrade to keep messaging
        </button>
      )}
    </div>
  )
}
