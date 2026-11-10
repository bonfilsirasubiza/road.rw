import { useEffect, useState } from 'react'
import { FileText, Image as ImageIcon, Film, Link2, Download, RotateCcw } from 'lucide-react'
import VoicePlayer from './VoicePlayer'
import { fetchBlob, releaseBlob, categorize, fileLabel, formatSize, extFromMime } from './helpers'

const KIND_ICON = { image: ImageIcon, video: Film, document: FileText, other: FileText }

/**
 * One attachment inside a bubble. Images render a lazy thumbnail that opens a
 * lightbox; audio becomes a waveform voice note; documents render an icon tile
 * with Open / Download. Upload progress and a retry action are supported for
 * optimistic sends.
 */
export default function AttachmentView({ message, onZoom, uploading = false, progress = 0, onRetry }) {
  const url = message.attachmentUrl
  const [objectUrl, setObjectUrl] = useState(null)
  const [fail, setFail] = useState(false)

  useEffect(() => {
    let active = true
    if (!url) return undefined
    setFail(false)
    fetchBlob(url)
      .then((blobUrl) => {
        if (active) setObjectUrl(blobUrl)
      })
      .catch(() => active && setFail(true))
    return () => {
      active = false
      if (objectUrl) releaseBlob(url, objectUrl)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url])

  const category = categorize(message.attachmentMimeType || message.attachmentUrl, message.attachmentName)
  const caption = message.content && message.content !== message.attachmentName ? message.content : ''

  if (uploading) {
    return (
      <div className="mt-2 w-full max-w-[260px] rounded-xl border border-[color:var(--c-border)] bg-black/[0.03] p-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 shrink-0 opacity-70" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-sm">{message.attachmentName || 'Attachment'}</span>
          <span className="text-[11px] tabular-nums opacity-70">{Math.round(progress)}%</span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/10">
          <div className="h-full rounded-full bg-current transition-all" style={{ width: `${Math.max(4, progress)}%` }} />
        </div>
      </div>
    )
  }

  if (fail) {
    return (
      <div className="mt-2 flex items-center gap-2 rounded-xl border border-[color:var(--c-danger-border)] rd-msg-danger px-3 py-2 text-xs">
        <span className="min-w-0 flex-1 truncate">Attachment unavailable</span>
        {onRetry && (
          <button type="button" onClick={onRetry} className="rd-msg-focus inline-flex items-center gap-1 font-semibold underline">
            <RotateCcw className="h-3 w-3" /> Retry
          </button>
        )}
      </div>
    )
  }

  if (category === 'image') {
    return (
      <div className="mt-2">
        {caption && <p className="mb-1 whitespace-pre-wrap break-words text-sm">{caption}</p>}
        {objectUrl ? (
          <button
            type="button"
            onClick={() => onZoom?.(objectUrl)}
            className="rd-msg-focus block overflow-hidden rounded-xl border border-black/10"
            title="View image"
          >
            <img
              src={objectUrl}
              alt={message.attachmentName || 'Attachment'}
              loading="lazy"
              decoding="async"
              className="h-auto max-h-56 w-full max-w-[260px] object-cover"
            />
          </button>
        ) : (
          <div className="rd-msg-skeleton h-40 w-56 rounded-xl" />
        )}
      </div>
    )
  }

  if (category === 'audio' || category === 'video') {
    const duration = message.attachmentDurationSec || message.durationSec || message.attachmentDuration
    return (
      <div className="mt-2 w-full max-w-[280px]">
        {caption && <p className="mb-1 whitespace-pre-wrap break-words text-sm">{caption}</p>}
        {category === 'audio' ? (
          objectUrl ? <VoicePlayer src={objectUrl} duration={duration} /> : <div className="rd-msg-skeleton h-11 w-52 rounded-xl" />
        ) : objectUrl ? (
          <video controls preload="metadata" src={objectUrl} className="max-h-64 w-full rounded-xl" />
        ) : (
          <div className="rd-msg-skeleton h-40 w-64 rounded-xl" />
        )}
      </div>
    )
  }

  const Icon = KIND_ICON[category] || FileText
  const label = fileLabel(message.attachmentMimeType || message.attachmentUrl, message.attachmentName)
  const ext = extFromMime(message.attachmentMimeType) && !message.attachmentName ? extFromMime(message.attachmentMimeType) : null

  return (
    <div className="mt-2">
      {caption && <p className="mb-1 whitespace-pre-wrap break-words text-sm">{caption}</p>}
      <div className="flex items-center gap-3 rounded-xl border border-[color:var(--c-border)] bg-black/[0.03] p-3" style={{ minWidth: 220, maxWidth: 280 }}>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg rd-msg-blush text-[var(--c-crimson)]">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{message.attachmentName || `File.${ext || ''}`}</span>
          <span className="block text-[11px] opacity-70">
            {label}
            {message.attachmentSize ? ` · ${formatSize(message.attachmentSize)}` : ''}
          </span>
        </span>
        <span className="flex shrink-0 flex-col gap-1 text-[11px] font-semibold">
          {objectUrl && (
            <a href={objectUrl} target="_blank" rel="noreferrer" className="rd-msg-focus inline-flex items-center gap-1 underline" onClick={(e) => e.stopPropagation()}>
              <Link2 className="h-3 w-3" /> Open
            </a>
          )}
          {objectUrl && (
            <a href={objectUrl} download={message.attachmentName} className="rd-msg-focus inline-flex items-center gap-1 underline" onClick={(e) => e.stopPropagation()}>
              <Download className="h-3 w-3" /> Download
            </a>
          )}
          {!objectUrl && <span className="rd-msg-skeleton h-3 w-10 rounded" />}
        </span>
      </div>
    </div>
  )
}
