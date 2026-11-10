import api from '../../api/client'

/**
 * Pure helpers for the Messages surface.
 *
 * Everything here is presentation-only: it formats server payloads (times,
 * sizes, file kinds, previews) or wraps the shared axios client for protected
 * attachment downloads. No React, no state — components stay declarative.
 */

const blobCache = new Map()

const VOICE_MIMES = [
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/ogg',
]

/** First supported recorder mime, '' for browser default, null when unsupported. */
export function pickVoiceMime() {
  if (typeof MediaRecorder === 'undefined') return null
  for (const m of VOICE_MIMES) {
    try {
      if (MediaRecorder.isTypeSupported(m)) return m
    } catch {
      /* try the next candidate */
    }
  }
  return ''
}

export function extFromMime(mime) {
  const t = (mime || '').toLowerCase()
  if (t.includes('webm')) return 'webm'
  if (t.includes('ogg')) return 'ogg'
  if (t.includes('mp4') || t.includes('m4a') || t.includes('aac') || t.includes('mp4a')) return 'm4a'
  if (t.includes('wav')) return 'wav'
  if (t.includes('mpeg') || t.includes('mp3')) return 'mp3'
  return 'webm'
}

export function toApiPath(url) {
  return url.startsWith('/api') ? url.slice(4) : url
}

/** Fetch a protected attachment as an object URL, cached per source URL. */
export function fetchBlob(url) {
  if (blobCache.has(url)) return Promise.resolve(blobCache.get(url))
  return api.get(toApiPath(url), { responseType: 'blob' }).then((res) => {
    const objectUrl = URL.createObjectURL(res.data)
    blobCache.set(url, objectUrl)
    return objectUrl
  })
}

export function releaseBlob(url, objectUrl) {
  if (blobCache.get(url) === objectUrl) {
    URL.revokeObjectURL(objectUrl)
    blobCache.delete(url)
  }
}

export function formatSize(bytes) {
  if (!bytes && bytes !== 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** Seconds -> `0:12`, `1:05:00`. */
export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.floor(Number(totalSeconds) || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  return `${m}:${String(sec).padStart(2, '0')}`
}

export function fmtTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

/** Short relative stamp for the conversation list: time today, else date. */
export function fmtListTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  if (sameDay) return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

export function dayLabel(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const thatDay = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diffDays = Math.round((today - thatDay) / 86400000)
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

export function fmtDateStamp(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
}

const EXT_LABEL = {
  mp3: 'Audio', ogg: 'Audio', webm: 'Audio', wav: 'Audio', m4a: 'Audio', aac: 'Audio', flac: 'Audio',
  opus: 'Audio', mp4: 'Video', mov: 'Video', mkv: 'Video', avi: 'Video',
  jpg: 'Image', jpeg: 'Image', png: 'Image', gif: 'Image', webp: 'Image', bmp: 'Image',
  pdf: 'PDF', doc: 'Word', docx: 'Word', xls: 'Excel', xlsx: 'Excel',
  ppt: 'PowerPoint', pptx: 'PowerPoint', txt: 'Text', zip: 'Archive',
}

export function extOf(name) {
  const m = /\.([a-zA-Z0-9]+)$/.exec(name || '')
  return m ? m[1].toLowerCase() : ''
}

/** Human label for an attachment type, e.g. PDF / Word / Image. */
export function fileLabel(mimeType, name) {
  const ext = extOf(name)
  if (EXT_LABEL[ext]) return EXT_LABEL[ext]
  const t = (mimeType || '').toLowerCase()
  if (t.startsWith('image/')) return 'Image'
  if (t.startsWith('audio/')) return 'Audio'
  if (t.startsWith('video/')) return 'Video'
  if (t === 'application/pdf') return 'PDF'
  return 'File'
}

/** Coarse kind used to pick an icon / preview treatment. */
export function categorize(mimeType, name) {
  const t = (mimeType || '').toLowerCase()
  if (t.startsWith('image/')) return 'image'
  if (t.startsWith('audio/')) return 'audio'
  if (t.startsWith('video/')) return 'video'
  if (['application/pdf', 'text/plain', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/zip'].includes(t)) return 'document'
  const ext = extOf(name)
  if (/^(jpg|jpeg|png|gif|webp|bmp)$/.test(ext)) return 'image'
  if (/^(mp3|ogg|wav|webm|m4a|aac|flac|opus)$/.test(ext)) return 'audio'
  if (/^(mp4|mov|mkv|avi)$/.test(ext)) return 'video'
  return 'other'
}

export function initialsOf(name) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[words.length - 1][0]).toUpperCase()
}

/**
 * A row-preview for a conversation, never a raw filename. Returns a coarse
 * `kind` (for the leading icon) plus ready-to-render `text`.
 */
export function previewOf(last) {
  if (!last) return { kind: 'none', text: 'Say hello' }
  if (last.deleted) return { kind: 'deleted', text: 'This message was deleted' }
  if (last.protectedMessage) return { kind: 'protected', text: 'Protected message' }
  if (last.attachmentUrl || last.attachmentName) {
    const kind = categorize(last.attachmentMimeType || last.attachmentUrl, last.attachmentName)
    const dur = last.attachmentDurationSec || last.durationSec || last.attachmentDuration
    if (kind === 'audio') return { kind: 'voice', text: `Voice message${dur ? ` · ${formatDuration(dur)}` : ''}` }
    if (kind === 'image') return { kind: 'image', text: 'Photo' }
    if (kind === 'video') return { kind: 'video', text: 'Video' }
    return { kind: 'file', text: last.attachmentName || 'File' }
  }
  return { kind: 'text', text: last.content || 'Say hello' }
}

/** Extract the list of attachments in a thread for the details panel. */
export function sharedFilesFromMessages(messages) {
  return (messages || [])
    .filter((m) => m.attachmentUrl && !m.deleted)
    .map((m) => ({
      id: m.id,
      url: m.attachmentUrl,
      name: m.attachmentName || 'File',
      size: m.attachmentSize,
      mimeType: m.attachmentMimeType,
      createdAt: m.createdAt,
    }))
    .reverse()
}

const URL_RE = /((?:https?:\/\/|www\.)[^\s<>()]+[^\s<>().,;:!?])/g

/**
 * Split text into plain and link tokens so message bodies can auto-link URLs
 * without dangerouslySetInnerHTML. Line breaks are preserved by the renderer.
 */
export function tokenizeText(text) {
  const value = String(text || '')
  const tokens = []
  let lastIndex = 0
  let match
  URL_RE.lastIndex = 0
  while ((match = URL_RE.exec(value)) !== null) {
    if (match.index > lastIndex) tokens.push({ type: 'text', value: value.slice(lastIndex, match.index) })
    tokens.push({ type: 'link', value: match[0] })
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < value.length) tokens.push({ type: 'text', value: value.slice(lastIndex) })
  return tokens
}

/** True when the scroll container is parked near its bottom. */
export function isNearBottom(el, threshold = 120) {
  if (!el) return true
  return el.scrollHeight - el.scrollTop - el.clientHeight < threshold
}
