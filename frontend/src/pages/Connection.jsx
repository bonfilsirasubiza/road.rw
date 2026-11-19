import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import useRequireAuthRedirect from '../hooks/useRequireAuthRedirect'
import { useAuth } from '../context/AuthContext'
import api from '../api/client'
import {
  Mic, X, ShieldAlert,
  Clock, Phone, PhoneOff, Video, VideoOff, MicOff,
  UserRound, Crown, ShieldHalf, SmilePlus,
} from 'lucide-react'
import useChatSocket from '../hooks/useChatSocket'
import useMessageQuota from '../hooks/useMessageQuota'
import AddFriendsPanel from '../components/messages/AddFriendsPanel'
import DivorcePanel from '../components/DivorcePanel'
import VerificationTick from '../components/VerificationTick'
import ConversationList from '../components/messages/ConversationList'
import ChatHeader from '../components/messages/ChatHeader'
import MessageList from '../components/messages/MessageList'
import Composer from '../components/messages/Composer'
import DetailsPanel from '../components/messages/DetailsPanel'
import ProtectedOverlay from '../components/messages/ProtectedOverlay'
import ConfirmDialog from '../components/messages/ConfirmDialog'
import { sharedFilesFromMessages } from '../components/messages/helpers'
import { initiateDivorce } from '../api/divorce'
import { CaptureGuardProvider, useCaptureGuard, ProtectedMessage, ProtectedReveal } from '../components/ProtectedContent'
import '../components/messages/messages-premium.css'

/**
 * Free members get 10 messages per day (resetting at midnight UTC), then the
 * composer locks until the day rolls over or they upgrade. Paid tiers are
 * exempt entirely. The server enforces this; the flag only decides whether the
 * composer warns at all.
 */
const MESSAGING_SUBSCRIPTION_REQUIRED = true

/** Product copy. Same words on the client, the API 429, and the in-app notification. */
const UPGRADE_DIRECTIVE =
  "You've used your free messages for today — upgrade to keep messaging"

const blobCache = new Map()

const VOICE_MIMES = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/ogg']

function pickVoiceMime() {
  if (typeof MediaRecorder === 'undefined') return null
  for (const m of VOICE_MIMES) {
    try {
      if (MediaRecorder.isTypeSupported(m)) return m
    } catch { /* fall through */ }
  }
  return ''
}

function extFromMime(mime) {
  const t = (mime || '').toLowerCase()
  if (t.includes('webm')) return 'webm'
  if (t.includes('ogg')) return 'ogg'
  if (t.includes('mp4') || t.includes('m4a') || t.includes('aac') || t.includes('mp4a')) return 'm4a'
  if (t.includes('wav')) return 'wav'
  if (t.includes('mpeg') || t.includes('mp3')) return 'mp3'
  return 'webm'
}

function toApiPath(url) {
  return url.startsWith('/api') ? url.slice(4) : url
}

function fetchBlob(url) {
  if (blobCache.has(url)) return Promise.resolve(blobCache.get(url))
  return api.get(toApiPath(url), { responseType: 'blob' }).then((res) => {
    const objectUrl = URL.createObjectURL(res.data)
    blobCache.set(url, objectUrl)
    return objectUrl
  })
}

function formatSize(bytes) {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function categorize(mimeType, name) {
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

function fmtTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

function dayLabel(iso) {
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

/**
 * Stamped into the protected-message watermark alongside the reader's name, so
 * an escaped copy carries both who read it and which message it came from.
 */
function fmtDateStamp(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
}

const EXT_LABEL = { mp3: 'Audio', ogg: 'Audio', webm: 'Audio', wav: 'Audio', m4a: 'Audio', aac: 'Audio', flac: 'Audio',
  mp4: 'Video', mov: 'Video', jpg: 'Image', jpeg: 'Image', png: 'Image', gif: 'Image',
  pdf: 'PDF', doc: 'Word', docx: 'Word', xls: 'Excel', xlsx: 'Excel', ppt: 'PowerPoint', pptx: 'PowerPoint',
  txt: 'Text', zip: 'Archive' }

function extOf(name) {
  const m = /\.([a-zA-Z0-9]+)$/.exec(name || '')
  return m ? m[1].toLowerCase() : ''
}

function Avatar({ user, size, online, className }) {
  const sz = size || 'h-11 w-11'
  return (
    <div className={`relative shrink-0 ${className || ''}`}>
      <div className={`${sz} rounded-full overflow-hidden bg-slate-100 text-slate-500 flex items-center justify-center ring-2 ring-white shadow-sm`}>
        {user?.profileImage
          ? <img src={user.profileImage} alt={user?.displayName || ''} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />
          : <UserRound className="h-[55%] w-[55%]" strokeWidth={1.8} aria-hidden="true" />}
      </div>
      {online && (
        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white" />
      )}
    </div>
  )
}

function AttachmentView({ message, onZoom }) {
  const [objectUrl, setObjectUrl] = useState(null)
  const [fail, setFail] = useState(false)
  const url = message.attachmentUrl

  useEffect(() => {
    let active = true
    let created = null
    if (!url) return
    fetchBlob(url)
      .then((blobUrl) => {
        if (!active) return
        created = blobUrl
        setObjectUrl(blobUrl)
      })
      .catch(() => active && setFail(true))
    return () => {
      if (created && blobCache.get(url) === created) {
        URL.revokeObjectURL(created)
        blobCache.delete(url)
      }
    }
  }, [url])

  if (fail) return <p className="mt-2 text-xs text-slate-500">Attachment unavailable.</p>

  const category = categorize(message.attachmentMimeType || message.attachmentUrl, message.attachmentName)
  const caption = message.content && message.content !== message.attachmentName ? message.content : ''
  const ext = extOf(message.attachmentName)

  if (!objectUrl && category !== 'document' && category !== 'other') {
    return <div className="mt-2 h-16 w-40 bg-slate-100 animate-pulse rounded-xl" />
  }

  if (category === 'image') {
    return (
      <div className="mt-2">
        {caption && <p className="text-sm break-words mb-1">{caption}</p>}
        <button
          onClick={() => onZoom(objectUrl)}
          className="block max-w-[260px] rounded-xl overflow-hidden border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          title="View image"
        >
          <img src={objectUrl} alt={message.attachmentName || 'Attachment'} className="w-full h-auto max-h-56 object-cover" />
        </button>
      </div>
    )
  }

  if (category === 'audio') {
    return (
      <div className="mt-2 flex items-center gap-2">
        {caption && <p className="text-sm break-words mb-1 w-full">{caption}</p>}
        <audio controls src={objectUrl} className="w-full max-w-[260px]" />
      </div>
    )
  }

  if (category === 'video') {
    return (
      <div className="mt-2">
        {caption && <p className="text-sm break-words mb-1">{caption}</p>}
        <video controls preload="metadata" src={objectUrl} className="w-full max-w-[280px] max-h-64 rounded-xl" />
      </div>
    )
  }

  const label = (message.attachmentMimeType && EXT_LABEL[ext]) || 'File'
  return (
    <div className="mt-2 flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 min-w-[220px] max-w-[260px]">
      <div className="h-10 w-10 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center text-lg">📄</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-800 truncate">{message.attachmentName}</p>
        <p className="text-[11px] text-slate-500">{label} · {formatSize(message.attachmentSize)}</p>
        {caption && <p className="text-xs text-slate-600 mt-0.5 break-words">{caption}</p>}
      </div>
      <div className="flex flex-col gap-1">
        {objectUrl && (
          <a href={objectUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}
            className="text-[10px] text-brand-600 hover:underline text-center">
            Open
          </a>
        )}
        {objectUrl && (
          <a href={objectUrl} download={message.attachmentName} onClick={(e) => e.stopPropagation()}
            className="text-[10px] text-brand-600 hover:underline text-center">
            Download
          </a>
        )}
      </div>
    </div>
  )
}

function MessageMenu({ message, mine, onEdit, onDelete, onCopy, onReply, onReport, menuOpen, onToggle }) {
  const ref = useRef(null)

  useEffect(() => {
    if (!menuOpen) return
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) onToggle(null) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menuOpen, onToggle])

  const item = 'block w-full text-left text-xs px-3 py-2 hover:bg-slate-100 text-slate-700'

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={(e) => { e.stopPropagation(); onToggle(menuOpen ? null : message.id) }}
        className="p-1 rounded hover:bg-black/5 text-slate-400 hover:text-slate-700"
        aria-label="Message options"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
      </button>
      {menuOpen && (
        <div className="absolute right-0 top-6 z-20 min-w-[140px] bg-white rounded-lg shadow-lg border border-slate-200 py-1">
          {mine && message.type === 'TEXT' && !message.deleted && (
            <button onClick={() => { onToggle(null); onEdit() }} className={item}>Edit</button>
          )}
          {mine && (
            <button onClick={() => { onToggle(null); onDelete() }} className={`${item} text-red-600 hover:bg-red-50`}>Delete</button>
          )}
          <button onClick={() => { onToggle(null); onCopy() }} className={item}>Copy</button>
          {!message.deleted && (
            <button onClick={() => { onToggle(null); onReply() }} className={item}>Reply</button>
          )}
          {!mine && (
            <button onClick={() => { onToggle(null); onReport() }} className={`${item} text-red-600 hover:bg-red-50`}>Report</button>
          )}
        </div>
      )}
    </div>
  )
}

function MessageBubble({ message, myId, user, showAvatar, menuOpenId, setMenuOpenId, onEdit, onDeleteRequest, onCopy, onReply, onReport, onZoom, onReact, editing, editText, setEditText, saveEdit, cancelEdit }) {
  const mine = message.senderId === myId
  const isDeleted = message.deleted
  const replyTo = message.replyTo
  // Attribution for the watermark on a protected body: the reader's own name,
  // so a copy that does escape identifies who it leaked to.
  const watermarkFor = [user?.displayName || user?.username, message.createdAt ? fmtDateStamp(message.createdAt) : null]
    .filter(Boolean)
    .join(' · ')
  const replyStrip = (isMine) =>
    replyTo ? (
      <div className={`mb-1.5 px-2.5 py-1.5 rounded-md text-xs border-l-2 ${isMine ? 'bg-white/15 border-white/40 text-white/90' : 'bg-slate-50 border-brand-300 text-slate-600'}`}>
        <span className="font-semibold">{replyTo.senderId === myId ? 'You' : 'You replied to a message'}</span>
        <p className="mt-0.5 truncate text-[11px]">
          {replyTo.protectedMessage ? 'Protected message' : replyTo.content}
        </p>
      </div>
    ) : null
  const reactions = message.reactions || []
  const myReaction = reactions.find((r) => r.me)
  const [pickOpen, setPickOpen] = useState(false)
  const pickerRef = useRef(null)
  const [revealedProtected, setRevealedProtected] = useState(false)
  const { blocked: captureBlocked } = useCaptureGuard()

  const REACT_EMOJIS = ['❤️', '😂', '👍', '😮', '😢', '🔥', '👏', '🎉']

  useEffect(() => {
    if (!pickOpen) return
    const close = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) setPickOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [pickOpen])

  const renderBody = () => {
    if (editing) {
      return (
        <div className="flex gap-2 items-center">
          <input
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit() }}
            autoFocus
            maxLength={4000}
            className="flex-1 min-w-0 rounded-md border border-brand-300 px-2 py-1 text-sm bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-400"
          />
          <button onClick={saveEdit} className="text-brand-600 text-xs font-medium">Save</button>
          <button onClick={cancelEdit} className="text-slate-400 text-xs">✕</button>
        </div>
      )
    }
    if (isDeleted) {
      return <p className="italic text-[13px] opacity-70">This message was deleted</p>
    }
    // A protected body is withheld behind the white blocked card until the
    // reader deliberately reveals it. `mine` short-circuits the reveal — the
    // sender can always read what they wrote.
    if (message.protectedMessage && !mine) {
      return (
        <>
          {replyStrip(mine)}
          <div className="flex gap-1.5 items-end">
            <div className="min-w-0 flex-1">
              {revealedProtected ? (
                <ProtectedMessage revealed blocked={captureBlocked} viewerLabel={watermarkFor} tone="peer">
                  <p className="whitespace-pre-wrap break-words text-sm">{message.content}</p>
                </ProtectedMessage>
              ) : (
                <ProtectedReveal onReveal={() => setRevealedProtected(true)} />
              )}
              <span className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
                <ShieldHalf className="h-3 w-3" aria-hidden="true" /> Protected
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <span className="text-[10px] opacity-70">{fmtTime(message.createdAt)}</span>
            </div>
          </div>
        </>
      )
    }
    return (
      <>
        {replyStrip(mine)}
        <div className="flex gap-1.5 items-end">
          <div className="min-w-0 flex-1">
            {message.type === 'TEXT' && (
              message.protectedMessage ? (
                <ProtectedMessage revealed blocked={captureBlocked} viewerLabel={watermarkFor} tone="mine">
                  <p className="whitespace-pre-wrap break-words text-sm">{message.content}</p>
                </ProtectedMessage>
              ) : (
                <p className="whitespace-pre-wrap break-words text-sm">{message.content}</p>
              )
            )}
            {message.attachmentUrl ? <AttachmentView message={message} onZoom={onZoom} /> : null}
            {message.type === 'TEXT' && message.editedAt && <span className="text-[10px] opacity-60 ml-1">(edited)</span>}
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            <span className="text-[10px] opacity-70">{fmtTime(message.createdAt)}</span>
            {mine && !isDeleted && (
              <span className={`text-[10px] font-semibold ${message.readAt ? 'text-emerald-400' : 'text-white/60'}`} title={message.readAt ? 'Read' : 'Sent'}>
                {message.readAt ? '✓✓' : '✓'}
              </span>
            )}
          </div>
        </div>
      </>
    )
  }

  return (
    <div id={`msg-${message.id}`} className={`flex ${mine ? 'justify-end' : 'justify-start'} group ${mine || !showAvatar ? '' : 'mt-1'}`}>
      {!mine && showAvatar && (
        <Avatar user={user} size="h-7 w-7" className="mr-1.5 mb-1" />
      )}
      <div className={`relative max-w-[80%] sm:max-w-[62%] rounded-2xl px-3.5 py-2 shadow-sm ${mine ? 'bg-accent-gradient text-white rounded-br-md' : 'bg-white border border-slate-200 text-slate-800 rounded-bl-md'}`}>
        {renderBody()}
        {!isDeleted && onReact && (
          <div className={`mt-1.5 flex flex-wrap items-center gap-1.5 ${mine ? 'justify-end' : 'justify-start'}`}>
            {reactions.map((r) => (
              <button
                key={r.emoji}
                onClick={() => onReact(message.id, r.emoji)}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium transition hover:scale-105 ${
                  r.me
                    ? mine
                      ? 'bg-white/25 text-white ring-1 ring-white/70'
                      : 'bg-primary/10 text-primary ring-1 ring-primary/40'
                    : mine
                      ? 'bg-white/15 text-white/90 hover:bg-white/20'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
                title={r.me ? 'Remove your reaction' : 'React'}
              >
                <span className="text-[13px] leading-none">{r.emoji}</span>
                {r.count > 1 && <span>{r.count}</span>}
              </button>
            ))}

            <div className="relative" ref={pickerRef}>
              <button
                onClick={(e) => { e.stopPropagation(); setPickOpen((o) => !o) }}
                className={`p-0.5 rounded-full transition ${mine ? 'text-white/60 hover:text-white' : 'text-slate-400 hover:text-slate-700'} opacity-0 group-hover:opacity-100`}
                title="React"
              >
                <SmilePlus className="h-3.5 w-3.5" />
              </button>
              {pickOpen && (
                <div className={`absolute bottom-full mb-1 z-30 flex gap-1 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg ${mine ? 'right-0' : 'left-0'}`}>
                  {REACT_EMOJIS.map((em) => (
                    <button
                      key={em}
                      className={`text-lg leading-none hover:scale-125 transition ${myReaction?.emoji === em ? 'bg-primary/10 rounded-md p-0.5' : 'p-0.5'}`}
                      onClick={() => { setPickOpen(false); onReact(message.id, em) }}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        <div className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition">
          <MessageMenu
            message={message}
            mine={mine}
            onEdit={() => onEdit(message)}
            onDelete={() => onDeleteRequest(message)}
            onCopy={() => onCopy(message)}
            onReply={() => onReply(message)}
            onReport={() => onReport(message)}
            menuOpen={menuOpenId === message.id}
            onToggle={setMenuOpenId}
          />
        </div>
      </div>
    </div>
  )
}

function VoiceRecorder({ recording, timeStr, cancelRecord, stopRecord }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-red-50 border border-red-200 px-3 py-2">
      <span className="h-3 w-3 rounded-full bg-red-500 animate-pulse" />
      <span className="text-sm font-semibold text-red-700">Recording… {timeStr}</span>
      <div className="ml-auto flex gap-2">
        <button onClick={cancelRecord} className="text-xs text-slate-500 hover:underline">Cancel</button>
        <button onClick={stopRecord} className="rounded-lg bg-red-600 text-white text-xs font-semibold px-3 py-1.5 hover:bg-red-700 transition">
          Stop &amp; Send
        </button>
      </div>
    </div>
  )
}

const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }]

function CallOverlay({ call, setCall, socket, otherUser, myId, onToast }) {
  const pcRef = useRef(null)
  const localStreamRef = useRef(null)
  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const pendingIceRef = useRef([])
  const callRef = useRef(call)
  const [muted, setMuted] = useState(false)
  const [camOn, setCamOn] = useState(true)
  const [elapsed, setElapsed] = useState(0)
  const [accepting, setAccepting] = useState(false)
  useEffect(() => { callRef.current = call }, [call])

  const stopMedia = useCallback(() => {
    try {
      localStreamRef.current?.getTracks().forEach((t) => t.stop())
    } catch { /* noop */ }
    try {
      pcRef.current?.close()
    } catch { /* noop */ }
    localStreamRef.current = null
    pcRef.current = null
    pendingIceRef.current = []
  }, [])

  const sendSignal = useCallback((type, extra) => {
    socket.send({ type, connectionId: callRef.current.connectionId, callId: callRef.current.callId, ...extra })
  }, [socket])

  const setupPeer = useCallback(async (offerSdp) => {
    const constraints = {
      audio: true,
      video: callRef.current.video ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false
    }
    const stream = await navigator.mediaDevices.getUserMedia(constraints)
    localStreamRef.current = stream
    if (localVideoRef.current) localVideoRef.current.srcObject = stream

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })
    pcRef.current = pc
    stream.getTracks().forEach((track) => pc.addTrack(track, stream))
    pc.ontrack = (e) => {
      if (remoteVideoRef.current && e.streams[0]) remoteVideoRef.current.srcObject = e.streams[0]
    }
    pc.onicecandidate = (e) => {
      if (e.candidate) sendSignal('call_ice', { candidate: e.candidate.toJSON() })
    }

    if (offerSdp) {
      await pc.setRemoteDescription(offerSdp)
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      sendSignal('call_answer', { sdp: pc.localDescription })
      for (const ice of pendingIceRef.current) {
        try { await pc.addIceCandidate(ice) } catch { /* noop */ }
      }
      pendingIceRef.current = []
      setCall((c) => (c && c.callId === callRef.current.callId ? { ...c, phase: 'active' } : c))
    } else {
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)
      sendSignal('call_offer', { sdp: pc.localDescription, video: !!callRef.current.video })
      setCall((c) => (c && c.callId === callRef.current.callId ? { ...c, phase: 'outgoing' } : c))
    }
    return pc
  }, [sendSignal, setCall])

  useEffect(() => {
    if (call.phase !== 'outgoing') return
    setupPeer(null).catch(() => {
      onToast('Could not start the call.')
      setCall(null)
    })
    return stopMedia
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const acceptCall = async () => {
    if (!call || call.phase !== 'incoming') return
    setAccepting(true)
    try {
      await setupPeer(call.sdp)
      setCall((c) => (c ? { ...c, phase: 'active' } : c))
    } catch {
      onToast('Could not accept the call.')
      setCall(null)
    } finally {
      setAccepting(false)
    }
  }

  const declineCall = () => {
    sendSignal('call_reject', {})
    stopMedia()
    setCall(null)
  }

  const hangUp = () => {
    sendSignal('call_end', {})
    stopMedia()
    setCall(null)
  }

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    localStreamRef.current?.getAudioTracks().forEach((t) => { t.enabled = !next })
  }

  const toggleCam = () => {
    const next = !camOn
    setCamOn(next)
    localStreamRef.current?.getVideoTracks().forEach((t) => { t.enabled = next })
  }

  useEffect(() => {
    if (call?.phase !== 'active') return
    const t = setInterval(() => setElapsed((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [call?.phase])

  useEffect(() => {
    const off = socket.onEvent((ev) => {
      if (!ev || !callRef.current) return
      if (ev.connectionId !== callRef.current.connectionId || !ev.callId) return
      if (ev.callId !== callRef.current.callId) return
      const pc = pcRef.current
      if (ev.type === 'call_answer' && callRef.current.phase === 'outgoing') {
        pc?.setRemoteDescription(ev.sdp).then(() => {
          setCall((c) => (c ? { ...c, phase: 'active' } : c))
          for (const ice of pendingIceRef.current) {
            try { pc.addIceCandidate(ice) } catch { /* noop */ }
          }
          pendingIceRef.current = []
        }).catch(() => { /* noop */ })
      }
      if (ev.type === 'call_ice') {
        const cand = new RTCIceCandidate(ev.candidate)
        if (pc && pc.remoteDescription) {
          pc.addIceCandidate(cand).catch(() => { /* noop */ })
        } else {
          pendingIceRef.current.push(cand)
        }
      }
      if (ev.type === 'call_cancel') {
        onToast('Call cancelled.')
        stopMedia()
        setCall(null)
      }
      if (ev.type === 'call_end') {
        stopMedia()
        setCall(null)
      }
    })
    return off
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket])

  const isVideo = !!call?.video
  const outgoingOrActive = call?.phase === 'outgoing' || call?.phase === 'active'
  const timeStr = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`

  return (
    <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-gradient-to-b from-night-950 via-[#140f24] to-night-950 px-6" style={{ animation: 'rd-anim-scale-in .25s ease both' }}>
      {(!isVideo || !outgoingOrActive || call.phase === 'incoming') && (
        <div className="mb-3 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-slate-800 text-slate-300 shadow-2xl ring-4 ring-white/10">
          {otherUser?.profileImage
            ? <img src={otherUser.profileImage} alt={otherUser?.displayName || ''} className="h-full w-full rounded-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />
            : <UserRound className="h-14 w-14" strokeWidth={1.4} aria-hidden="true" />}
        </div>
      )}

      <div className="relative min-h-[340px] w-full max-w-lg flex-1 max-h-[56vh] overflow-hidden rounded-3xl bg-black/40">
        {isVideo && (
          <video ref={remoteVideoRef} autoPlay playsInline className="absolute inset-0 h-full w-full object-contain" />
        )}
        {isVideo && (
          <video ref={localVideoRef} autoPlay playsInline muted
            className={`absolute bottom-4 right-4 h-28 w-40 rounded-2xl object-cover border-2 border-white/20 bg-black ${camOn ? '' : 'opacity-0'}`} />
        )}
      </div>

      <div className="mt-5 text-center">
        <p className="text-lg font-extrabold text-white">{otherUser?.displayName || 'Calling…'}</p>
        <p className="mt-1 text-sm text-white/60">
          {call?.phase === 'incoming' ? `${isVideo ? 'Video' : 'Voice'} call…` :
            call?.phase === 'active' ? timeStr :
              call?.phase === 'outgoing' ? 'Ringing…' : ''}
        </p>
      </div>

      <div className="mt-7 flex items-center gap-5">
        {call?.phase === 'incoming' ? (
          <>
            <button onClick={declineCall}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600 text-white shadow-xl transition hover:bg-red-700"
              title="Decline">
              <PhoneOff className="h-6 w-6 rotate-[135deg]" />
            </button>
            <button onClick={acceptCall} disabled={accepting}
              className={`flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xl transition hover:bg-emerald-600 ${accepting ? 'opacity-60' : ''}`}
              title="Accept">
              {isVideo ? <Video className="h-6 w-6" /> : <Phone className="h-6 w-6" />}
            </button>
          </>
        ) : (
          <>
            <button onClick={toggleMute}
              className={`flex h-14 w-14 items-center justify-center rounded-full p-4 text-white shadow-xl transition ${muted ? 'bg-red-600' : 'bg-white/15 hover:bg-white/25'}`}
              title={muted ? 'Unmute' : 'Mute'}>
              {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>
            {isVideo && (
              <button onClick={toggleCam}
                className={`flex h-14 w-14 items-center justify-center rounded-full p-4 text-white shadow-xl transition ${camOn ? 'bg-white/15 hover:bg-white/25' : 'bg-amber-500'}`}
                title={camOn ? 'Turn camera off' : 'Turn camera on'}>
                {camOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
              </button>
            )}
            <button onClick={hangUp}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600 text-white shadow-xl transition hover:bg-red-700"
              title="End call">
              <PhoneOff className="h-6 w-6 rotate-[135deg]" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

function Conversation({ conn, otherUser, myId, socket, onlineInitial, onBack, onZoom, onToast, onCall, onReadAll, liveCall, ent, entLoading, onUpgrade, onEntitlementChange }) {
  const navigate = useNavigate()
  const redirectToAuth = useRequireAuthRedirect()
  const [messages, setMessages] = useState([])
  const [hasMore, setHasMore] = useState(false)
  const [loadingInit, setLoadingInit] = useState(true)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [menuOpenId, setMenuOpenId] = useState(null)
  const [editing, setEditing] = useState(null)
  const [editText, setEditText] = useState('')
  const [replyTo, setReplyTo] = useState(null)
  const [text, setText] = useState('')
  const [otherOnline, setOtherOnline] = useState(!!onlineInitial)
  const [otherTyping, setOtherTyping] = useState(false)
  const [otherRecording, setOtherRecording] = useState(false)
  const [recording, setRecording] = useState(false)
  const [secs, setSecs] = useState(0)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQ, setSearchQ] = useState('')
  const [results, setResults] = useState(null)
  const [searching, setSearching] = useState(false)
  const [sending, setSending] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  // Set by the 10th message's response: the last free message carries the
  // upgrade directive, which stays on screen while the composer is locked.
  const [limitNotice, setLimitNotice] = useState('')
  const [sendingFile, setSendingFile] = useState(false)
  // New messages that arrived while the member was reading further up.
  const [unseenWhileScrolledUp, setUnseenWhileScrolledUp] = useState(0)
  // Attachment feedback, since uploads over the 20MB line are zipped server-side
  // and a large file can take a moment to finish.
  const [fileNote, setFileNote] = useState('')
  const [screenshotWarned, setScreenshotWarned] = useState(false)
  // Per-message, not per-thread: the sender decides which sentences are
  // sensitive. Reset after every send so protection is never a sticky mode.
  const [sendProtected, setSendProtected] = useState(false)
  // The personal-info / shared-files sidebar is hidden by default so the chat
  // thread owns the full width. It opens only on an explicit toggle (the
  // contact header, the toolbar info icon, or the kebab's "Conversation
  // details" item).
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [muted, setMuted] = useState(false)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [endingBusy, setEndingBusy] = useState(false)
  const [divorceKey, setDivorceKey] = useState(0)

  const sharedFiles = useMemo(() => sharedFilesFromMessages(messages), [messages])
  const listApiRef = useRef(null)
  const listRef = useRef(null)
  const mediaRecorderRef = useRef(null)
  const chunkRef = useRef([])
  const timerRef = useRef(null)
  const typingSentAtRef = useRef(0)
  const typingResetRef = useRef(null)
  const recordingSentAtRef = useRef(0)
  const recordingResetRef = useRef(null)
  const onlineInitialRef = useRef(!!onlineInitial)

  const connectionId = conn.connectionId

  const loadLatest = useCallback(async () => {
    if (!connectionId) return
    setLoadingInit(true)
    try {
      const res = await api.get(`/chat/${connectionId}/messages`, { params: { limit: 40 } })
      const list = res.data.messages || []
      setMessages(list.slice().reverse())
      setHasMore(!!res.data.hasMore)
      api.post(`/chat/${connectionId}/read`).catch(() => {})
      onReadAll(connectionId)
    } catch (e) {
      setErrorMsg(e.response?.data?.message || 'Could not load conversation.')
    } finally {
      setLoadingInit(false)
    }
  }, [connectionId, onReadAll])

  const loadOlder = useCallback(async () => {
    if (!connectionId || messages.length === 0 || loadingOlder || !hasMore) return
    setLoadingOlder(true)
    const beforeId = messages[0].id
    const listEl = listRef.current
    const prevScrollHeight = listEl ? listEl.scrollHeight : 0
    try {
      const res = await api.get(`/chat/${connectionId}/messages`, { params: { before: beforeId, limit: 40 } })
      const older = (res.data.messages || []).slice().reverse()
      setMessages((prev) => [...older, ...prev])
      setHasMore(!!res.data.hasMore)
      if (listEl) requestAnimationFrame(() => { listEl.scrollTop += listEl.scrollHeight - prevScrollHeight })
    } catch { /* noop */ } finally {
      setLoadingOlder(false)
    }
  }, [connectionId, messages, loadingOlder, hasMore])

  useEffect(() => {
    if (!connectionId) return
    setMessages([])
    setHasMore(false)
    setMenuOpenId(null)
    setEditing(null)
    setReplyTo(null)
    setText('')
    setOtherOnline(onlineInitialRef.current)
    setOtherTyping(false)
    setOtherRecording(false)
    setSearchOpen(false)
    setResults(null)
    setErrorMsg('')
    setLoadingInit(true)
    loadLatest()
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (typingResetRef.current) clearTimeout(typingResetRef.current)
      if (recordingResetRef.current) clearTimeout(recordingResetRef.current)
    }
  }, [connectionId, loadLatest])

  useEffect(() => {
    const off = socket.onEvent((ev) => {
      if (!ev || !ev.type) return
      if (ev.type === 'connected') {
        setOtherTyping(false)
        loadLatest()
        return
      }
      if (ev.type === 'presence') {
        if (String(ev.userId) === String(otherUser?.id) && String(ev.connectionId) === String(connectionId)) setOtherOnline(!!ev.online)
        return
      }
      if (ev.type === 'typing') {
        if (String(ev.userId) === String(otherUser?.id) && String(ev.connectionId) === String(connectionId)) {
          setOtherTyping(!!ev.typing)
          if (ev.typing) {
            if (typingResetRef.current) clearTimeout(typingResetRef.current)
            typingResetRef.current = setTimeout(() => setOtherTyping(false), 5000)
          }
        }
        return
      }
      if (ev.type === 'recording') {
        if (String(ev.userId) === String(otherUser?.id) && String(ev.connectionId) === String(connectionId)) {
          setOtherRecording(!!ev.recording)
          if (ev.recording) {
            if (recordingResetRef.current) clearTimeout(recordingResetRef.current)
            recordingResetRef.current = setTimeout(() => setOtherRecording(false), 45000)
          }
        }
        return
      }
      if (ev.type === 'read') {
        if (!ev.connectionId || ev.connectionId === connectionId) {
          setMessages((prev) => prev.map((m) => (String(m.senderId) === String(myId) ? { ...m, readAt: m.readAt || 'now' } : m)))
        }
        return
      }
      // The server refuses to relay calls for a member without paid access. Without
      // handling this the overlay would sit on "calling…" forever, since the
      // peer is never notified.
      // Plan limits hit on a socket send (the 10 free messages). The REST path
      // returns a 403; without the equivalent frame the optimistic bubble
      // would never resolve and the member would see nothing at all.
      if (ev.type === 'message_error') {
        if (ev.connectionId && String(ev.connectionId) !== String(connectionId)) return
        setErrorMsg(ev.reason || 'Message could not be sent.')
        if (ev.upgradeRequired) onUpgrade?.('TEXT_MESSAGE', ev.reason)
        onEntitlementChange?.()
        return
      }
      if (ev.type === 'call_rejected') {
        if (ev.connectionId && String(ev.connectionId) !== String(connectionId)) return
        setErrorMsg(ev.reason || 'Calls need a paid subscription.')
        if (ev.upgradeRequired) onUpgrade?.('VOICE_CALL', ev.reason)
        return
      }
      if (ev.connectionId && String(ev.connectionId) !== String(connectionId)) return
      if (!ev.message) return
      const msg = ev.message
      if (ev.type === 'new_message' && String(msg.senderId) !== String(myId)) {
        api.post(`/chat/${connectionId}/read`).catch(() => {})
        onReadAll(connectionId)
      }
      setMessages((prev) => {
        const exists = prev.some((m) => m.id === msg.id)
        if (ev.type === 'new_message' || ev.type === 'message_edited' || ev.type === 'message_deleted' || ev.type === 'message_reacted') {
          if (exists) return prev.map((m) => (m.id === msg.id ? msg : m))
          return [...prev, msg]
        }
        return prev
      })
    })
    return off
  }, [socket, connectionId, otherUser?.id, myId, loadLatest, onReadAll])

  // Follow the tail only when the member is already at (or near) the bottom.
// Yanking someone out of the history they were reading is the classic chat bug,
// so a new message while scrolled up leaves the position alone and raises the
// "jump to latest" button instead.
useEffect(() => {
    const el = listRef.current
    if (el && !atBottomRef.current) {
      setUnseenWhileScrolledUp((n) => n + 1)
      return
    }
    if (el) el.scrollTop = el.scrollHeight
  }, [messages.length, loadingInit])

  // Tracks whether the viewport is parked at the tail. Read inside the effect
  // above, so it is a ref rather than state (no extra render per scroll event).
  const atBottomRef = useRef(true)
  const trackScrollPosition = () => {
    const el = listRef.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    atBottomRef.current = distanceFromBottom < 120
    if (atBottomRef.current && unseenWhileScrolledUp > 0) setUnseenWhileScrolledUp(0)
  }

  const jumpToLatest = () => {
    const el = listRef.current
    if (!el) return
    atBottomRef.current = true
    setUnseenWhileScrolledUp(0)
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }

  useEffect(() => {
    if (!searchOpen) setSearchQ('')
  }, [searchOpen])

  // The capture guard owns the listeners. This only surfaces what it decided,
  // so there is a single source of truth for "is this content currently hidden"
  // and one place that decides what the member is told about it.
  const { warning: captureWarning } = useCaptureGuard()
  useEffect(() => {
    if (captureWarning) {
      setScreenshotWarned(true)
      onToast?.(captureWarning, 'info')
    }
  }, [captureWarning, onToast])

  const onScroll = () => {
    const el = listRef.current
    trackScrollPosition()
    if (el && el.scrollTop < 80) loadOlder()
  }

  // null means "no limit applies" (paid plan); a number is the free allowance.
  // The daily window comes from the server's quota endpoint so the composer can
  // unlock itself, without a reload, the moment it rolls over at midnight UTC.
  // Declared before sendText so the send guard and the composer read the same
  // value: a stale entitlement must never refuse a message the server would take.
  const { quota: messageQuota, blocked: windowBlocked, refresh: refreshQuota } = useMessageQuota()
  // The polled `/chat/limits` number is the fresher of the two, so it wins once
  // it has loaded. `ent` is only a snapshot taken when the conversation opened,
  // which goes stale as the window drains.
  const entRemaining =
    typeof ent?.textMessagesRemaining === 'number' ? ent.textMessagesRemaining : null
  const freeRemaining = messageQuota.remaining ?? entRemaining
  // The allowance is a daily one, so the block lifts on its own at the next
  // midnight UTC — it must never read as "spend the day locked" after the
  // boundary has passed. `windowBlocked` already carries the server's own
  // expiry; this covers the moment just past resetAt before the refetch lands.
  const resetPassed = messageQuota.resetAt
    ? new Date(messageQuota.resetAt).getTime() <= Date.now()
    : false
  // Paid plans answer `unlimited: true` with a negative remainder, which must
  // never read as "spent". Only a counted allowance of zero locks the composer.
  const atFreeLimit = MESSAGING_SUBSCRIPTION_REQUIRED
    && !messageQuota.unlimited
    && (windowBlocked || (freeRemaining !== null && freeRemaining <= 0 && !resetPassed))

  // The limit is reached silently from the member's point of view — the send
  // fails, or a conversation opens with the counter already spent. The upgrade
  // gate must appear the moment that is true, not on the next tap, so raise it
  // once per conversation mount.
  const gateAnnounced = useRef(false)
  useEffect(() => {
    if (!atFreeLimit || gateAnnounced.current) return
    gateAnnounced.current = true
    onUpgrade?.('TEXT_MESSAGE', messageQuota.upgradeDirective || UPGRADE_DIRECTIVE)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atFreeLimit])

  const sendText = async () => {
    const content = text.trim()
    if (!content || sending || !connectionId) return
    // Free subscription limit: a rolling 24-hour window of 10 messages. Uses the
    // same flag the composer button is disabled by, so the button and the guard
    // can never disagree about whether a message may be sent.
    if (atFreeLimit) {
      // Day's allowance spent. Rather than a bare "limit reached", give the
      // upgrade directive verbatim — the composer is already disabled, so this
      // is the path a stale button or a keyboard shortcut takes.
      onUpgrade?.('TEXT_MESSAGE', messageQuota.upgradeDirective || UPGRADE_DIRECTIVE)
      return
    }
    setSending(true)
    try {
      api.post(`/chat/${connectionId}/typing`, { typing: 'false' }).catch(() => {})
      const res = await api.post(`/chat/${connectionId}/messages`, {
        content,
        replyToMessageId: replyTo ? replyTo.id : null,
        // Always sent as a real boolean. The server rejects a non-boolean here
        // rather than coercing it, so this can never be turned into an
        // unprotected message by a client that mistyped it.
        protectedMessage: sendProtected
      })
      setMessages((prev) =>
        prev.some((m) => m.id === res.data.id) ? prev.map((m) => (m.id === res.data.id ? res.data : m)) : [...prev, res.data])
      setText('')
      setReplyTo(null)
      setSendProtected(false)
      // The server is the authority on the free allowance, so re-read it on every
      // send: the meter reads messageQuota (which only polls every 60s) ahead of
      // ent, so without this the count sat on its starting number until the next
      // poll. The entitlement counter itself is refreshed by refreshEntitlements
      // via onEntitlementChange below — this component receives `ent` but not
      // `setEnt`, and calling setEnt here used to throw on every successful send,
      // which skipped this refresh and surfaced a false "could not be sent".
      refreshQuota()
      // The 10th message sends normally but arrives carrying the upgrade
      // notice, so the composer locks the moment the day's allowance is spent
      // instead of waiting for the next send to fail first.
      if (res.data?.upgradeNotice) {
        setLimitNotice(res.data.upgradeNotice)
        onUpgrade?.('TEXT_MESSAGE', res.data.upgradeNotice)
      }
      onEntitlementChange?.()
    } catch (e) {
      const message = e.response?.data?.message || 'Message could not be sent.'
      setErrorMsg(message)
      // Running out of the free allowance is a plan limit, not a transient
      // failure, so route it to the upgrade prompt instead of an inline error.
      if (e.response?.status === 403 || e.response?.data?.code === 'MESSAGE_LIMIT') {
        onUpgrade?.('TEXT_MESSAGE', message)
        refreshQuota()
      }
      onEntitlementChange?.()
    } finally {
      setSending(false)
    }
  }

  const startEdit = (message) => {
    setEditing(message)
    setEditText(message.content)
    setMenuOpenId(null)
  }

  const saveEdit = async () => {
    const content = editText.trim()
    if (!editing || !content || !connectionId) return
    try {
      const res = await api.patch(`/chat/${connectionId}/messages/${editing.id}`, { content })
      setMessages((prev) => prev.map((m) => (m.id === res.data.id ? res.data : m)))
      setEditing(null)
      setEditText('')
      onToast('Message edited.')
    } catch (e) {
      setErrorMsg(e.response?.data?.message || 'Could not edit message.')
    }
  }

  const cancelEdit = () => { setEditing(null); setEditText('') }

  const cancelMenu = useCallback(() => setMenuOpenId(null), [])

  const requestDelete = async (message) => {
    cancelMenu()
    if (!window.confirm('Delete this message? This cannot be undone.')) return
    try {
      const res = await api.delete(`/chat/${connectionId}/messages/${message.id}`)
      setMessages((prev) => prev.map((m) => (m.id === res.data.id ? res.data : m)))
      onToast('Message deleted.')
    } catch (e) {
      setErrorMsg(e.response?.data?.message || 'Could not delete message.')
    }
  }

  const reactToMessage = async (messageId, emoji) => {
    try {
      const res = await api.post(`/chat/${connectionId}/messages/${messageId}/reactions`, { emoji })
      setMessages((prev) => prev.map((m) => (m.id === res.data.id ? res.data : m)))
    } catch (e) {
      if (e.response?.status === 401) {
        // Lapsed session: return the member to this exact conversation rather
        // than replacing the chat with a login page. The reaction is not
        // replayed automatically here — a chat message may be gone by the time
        // they are back, and posting a reaction they never confirmed would be
        // worse than asking them to tap it again.
        redirectToAuth(`/connection?connection=${encodeURIComponent(connectionId)}`)
        return
      }
      setErrorMsg(e.response?.data?.message || 'Could not react to this message.')
    }
  }

  const copyMessage = async (message) => {
    cancelMenu()
    try {
      await navigator.clipboard.writeText(message.content || '')
      onToast('Message copied.')
    } catch {
      setErrorMsg('Could not copy message.')
    }
  }

  const startReply = (message) => {
    setReplyTo(message)
    cancelMenu()
    const input = document.getElementById('composer-text')
    if (input) input.focus()
  }

  const reportMessage = (message) => {
    cancelMenu()
    window.location.href = `/safety?type=message&id=${message.id}`
  }

  const handleComposerKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendText()
    }
  }

  const notifyTyping = (typing) => {
    if (!connectionId) return
    const now = Date.now()
    if (typing && now - typingSentAtRef.current < 8000) return
    typingSentAtRef.current = typing ? now : 0
    api.post(`/chat/${connectionId}/typing`, { typing: typing ? 'true' : 'false' }).catch(() => {})
  }

  const notifyRecording = (recordingNotify) => {
    if (!connectionId) return
    const now = Date.now()
    if (recordingNotify && now - recordingSentAtRef.current < 30000) return
    recordingSentAtRef.current = recordingNotify ? now : 0
    api.post(`/chat/${connectionId}/recording`, { recording: recordingNotify ? 'true' : 'false' }).catch(() => {})
  }

  const didStopRef = useRef(false)

  const startRecording = async () => {
    if (typeof MediaRecorder === 'undefined') {
      setErrorMsg('Voice messages are not supported in this browser.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mime = pickVoiceMime()
      const options = mime ? { mimeType: mime } : undefined
      const recorder = new MediaRecorder(stream, options)
      chunkRef.current = []
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunkRef.current.push(e.data) }
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        notifyRecording(false)
        if (didStopRef.current) {
          const blob = new Blob(chunkRef.current, { type: recorder.mimeType || mime || 'audio/webm' })
          sendAudioBlob(blob, recorder.mimeType || mime)
        }
      }
      mediaRecorderRef.current = recorder
      didStopRef.current = true
      recorder.start()
      setRecording(true)
      setSecs(0)
      notifyRecording(true)
      if (timerRef.current) clearInterval(timerRef.current)
      timerRef.current = setInterval(() => setSecs((s) => s + 1), 1000)
    } catch (err) {
      const name = err?.name || ''
      if (/NotAllowed|Permission/i.test(name)) {
        setErrorMsg('Microphone permission is required to record a voice message.')
      } else if (/NotFound|Devices/i.test(name)) {
        setErrorMsg('No microphone was found on this device.')
      } else {
        setErrorMsg('Could not start voice recording. Please try again.')
      }
    }
  }

  const stopRecord = () => {
    const r = mediaRecorderRef.current
    if (r && r.state !== 'inactive') {
      didStopRef.current = true
      r.stop()
      if (timerRef.current) clearInterval(timerRef.current)
      setRecording(false)
      setSecs(0)
    }
  }

  const cancelRecord = () => {
    didStopRef.current = false
    const r = mediaRecorderRef.current
    if (r && r.state !== 'inactive') r.stop()
    if (timerRef.current) clearInterval(timerRef.current)
    setRecording(false)
    setSecs(0)
  }

  const sendAudioBlob = async (blob, mime) => {
    if (!connectionId || blob.size >= 50 * 1024 * 1024) {
      setErrorMsg(blob.size >= 50 * 1024 * 1024 ? 'Voice message is too large.' : 'Voice message failed to send.')
      return
    }
    const filename = `voice.${extFromMime(mime)}`
    setSending(true)
    try {
      const fd = new FormData()
      fd.append('file', blob, filename)
      fd.append('caption', '')
      if (replyTo) fd.append('replyToMessageId', replyTo.id)
      const res = await api.post(`/chat/${connectionId}/attachments`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setMessages((prev) =>
        prev.some((m) => m.id === res.data.id) ? prev.map((m) => (m.id === res.data.id ? res.data : m)) : [...prev, res.data])
      setReplyTo(null)
    } catch (e) {
      setErrorMsg(e.response?.data?.message || 'Voice message could not be sent.')
    } finally {
      setSending(false)
    }
  }

  const ATTACHMENT_FEATURE = {
    image: 'IMAGE_ATTACHMENT',
    video: 'VIDEO_ATTACHMENT',
    document: 'DOCUMENT_ATTACHMENT',
    audio: 'AUDIO_ATTACHMENT',
  }

  // Mirror the server's own rules so the member gets an instant, specific answer
  // instead of waiting for a rejected upload. Anything over 20MB is zipped on
  // arrival; over 50MB is refused outright. Returns '' when the file is fine.
  const validateFile = (file) => {
    if (!file) return ''
    const feature = ATTACHMENT_FEATURE[categorize(file.type, file.name)]
    if (feature && !canCall(feature)) {
      onUpgrade?.(feature, ent?.upgradeMessage)
      return 'That attachment type needs a paid plan.'
    }
    if (file.size > 50 * 1024 * 1024) {
      return 'That file is larger than 50MB. Please send a smaller file.'
    }
    return ''
  }

  const uploadFile = async (file, caption) => {
    if (!file || !connectionId) return
    const feature = ATTACHMENT_FEATURE[categorize(file.type, file.name)]
    const maxBytes = ent?.maxAttachmentBytes || 20 * 1024 * 1024
    setSendingFile(true)
    setFileNote(file.size > maxBytes ? `Sending ${formatSize(file.size)} — it will be compressed to a ZIP on arrival.` : '')
    try {
      const fd = new FormData()
      fd.append('file', file)
      if (caption && caption.trim()) fd.append('caption', caption.trim())
      if (replyTo) fd.append('replyToMessageId', replyTo.id)
      const res = await api.post(`/chat/${connectionId}/attachments`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setMessages((prev) =>
        prev.some((m) => m.id === res.data.id) ? prev.map((m) => (m.id === res.data.id ? res.data : m)) : [...prev, res.data])
      setText('')
      setReplyTo(null)
      // The server may have replaced a large file with a ZIP; say so plainly so
      // the recipient is not surprised by a different file.
      if (res.data?.attachmentCompressed || res.data?.compressed) {
        onToast?.(`${file.name} was compressed to a ZIP before sending.`)
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to upload attachment. Try again.'
      setErrorMsg(msg)
      if (err.response?.status === 403) onUpgrade?.(feature, msg)
    } finally {
      setSendingFile(false)
      setFileNote('')
    }
  }

  const runSearch = async (e) => {
    e.preventDefault()
    if (!searchQ.trim() || !connectionId) return
    setSearching(true)
    try {
      const res = await api.get(`/chat/${connectionId}/search`, { params: { q: searchQ.trim(), page: 0, size: 20 } })
      setResults(res.data)
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Search failed.')
    } finally {
      setSearching(false)
    }
  }

  const goToMessage = (id) => {
    setSearchOpen(false)
    setResults(null)
    requestAnimationFrame(() => listApiRef.current?.scrollToMessage(id))
  }

  const timeStr = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`

  // Stay locked while entitlements load, so a free member never sees an active
  // call button that the server will refuse to relay.
  const canCall = (feature) => !entLoading && ent?.features?.[feature] !== false

  let groups = []
  let lastLabel = null
  let group = []
  for (const m of messages) {
    const label = dayLabel(m.createdAt)
    if (label !== lastLabel) {
      if (group.length) groups.push({ label: lastLabel, items: group })
      group = []
      lastLabel = label
    }
    group.push(m)
  }
  if (group.length) groups.push({ label: lastLabel, items: group })

  const runStartIds = new Set()
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i]
    const prev = messages[i - 1]
    if (!prev || prev.senderId !== m.senderId || prev.deleted) runStartIds.add(m.id)
  }

  return (
    <div className="rd-msg-panel flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden">
      <div className="relative flex min-h-0 w-full flex-1 overflow-hidden">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <ChatHeader
            otherUser={otherUser}
            online={otherOnline}
            typing={otherTyping}
            recording={otherRecording}
            onBack={onBack}
            onVoice={() => onCall(false)}
            onVideo={() => onCall(true)}
            canVoice={canCall('VOICE_CALL')}
            canVideo={canCall('VIDEO_CALL')}
            onToggleDetails={() => setDetailsOpen((v) => !v)}
            onSearch={() => setSearchOpen((s) => !s)}
            onOpenProfile={() => setDetailsOpen(true)}
            onEndConnection={() => setConfirmEnd(true)}
            muted={muted}
            onToggleMute={() => setMuted((v) => !v)}
            detailsOpen={detailsOpen}
          />

        {/* Ending a connection is a request, not an action: opening one leaves the
            thread writable so the two can talk it through, and it only ends when
            the peer accepts or the deadline passes. Both people watch the same
            socket for the decision. */}
        <DivorcePanel
          key={divorceKey}
          connectionId={conn.connectionId}
          otherUser={otherUser}
          socket={socket}
          onToast={onToast}
          onClosed={onBack}
        />

        {searchOpen && (
          <div className="border-b border-[color:var(--c-border)] rd-msg-panel p-3">
            <form onSubmit={runSearch} className="flex gap-2">
              <input
                value={searchQ}
                onChange={(e) => { setSearchQ(e.target.value); setResults(null) }}
                placeholder="Search messages"
                aria-label="Search messages"
                className="rd-msg-input rd-msg-focus flex-1 px-3 py-2 text-sm"
              />
              <button type="submit" className="rd-msg-btn rd-msg-btn-primary px-4 text-sm">Search</button>
            </form>
            {searching && <p className="rd-msg-muted mt-2 text-xs">Searching…</p>}
            {results && (
              <div className="rd-msg-scroll no-scrollbar mt-2 max-h-48 overflow-y-auto">
                {results.total === 0 ? (
                  <p className="rd-msg-muted text-xs">No matches.</p>
                ) : (
                  <ul className="px-cine-list">
                    {results.results.map((r) => (
                      <li key={r.id}>
                        <button type="button" onClick={() => goToMessage(r.id)} className="px-cine-list-item rd-msg-focus w-full text-left text-xs">
                          <span className="font-semibold">{String(r.senderId) === String(myId) ? 'You' : otherUser.displayName}</span>
                          <span className="rd-msg-muted ml-2">{fmtTime(r.createdAt)}</span>
                          <p className="mt-0.5 truncate text-[color:var(--c-muted)]">{r.deleted ? 'This message was deleted' : r.content}</p>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}

          <div className="relative min-h-0 flex-1 overflow-hidden">
            <ProtectedOverlay />
            <MessageList
              ref={listApiRef}
              threadKey={connectionId}
              messages={messages}
              myId={myId}
              otherUser={otherUser}
              loading={false}
              hasMore={hasMore}
              loadingOlder={loadingOlder}
              onLoadOlder={loadOlder}
              typing={otherTyping}
              otherRecording={otherRecording}
              menuOpenId={menuOpenId}
              setMenuOpenId={setMenuOpenId}
              onEdit={startEdit}
              onDelete={requestDelete}
              onCopy={copyMessage}
              onReply={startReply}
              onReport={reportMessage}
              onZoom={onZoom}
              onReact={reactToMessage}
              editing={editing}
              editText={editText}
              setEditText={setEditText}
              saveEdit={saveEdit}
              cancelEdit={cancelEdit}
            />
          </div>

          {liveCall && liveCall.connectionId === connectionId && (
            <div className="border-t border-[color:var(--c-border)] rd-msg-panel px-4 py-2">
              <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-[color:var(--c-border)] rd-msg-surface px-3 py-1.5 text-xs font-medium text-[color:var(--c-muted)]">
                {liveCall.video ? <Video className="h-3.5 w-3.5 text-[var(--c-crimson)]" /> : <Phone className="h-3.5 w-3.5 text-[var(--c-crimson)]" />}
                <span>{liveCall.phase === 'incoming' ? 'Incoming call…' : liveCall.phase === 'outgoing' ? 'Ringing…' : 'Call in progress'}</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center justify-between rd-msg-danger px-4 py-2 text-xs">
              <span>{errorMsg}</span>
              <button type="button" onClick={() => setErrorMsg('')} className="rd-msg-focus rounded px-1 hover:underline">✕</button>
            </div>
          )}

          {/* The paywall bar. It appears only once the day's allowance is actually
              spent — never a running "N left" count beforehand. Product copy,
              rendered verbatim, with the working route to the plans page beside it. */}
          {atFreeLimit && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[color:var(--c-border)] rd-msg-panel px-3 pt-3">
              <span className="min-w-0 flex-1 text-[11px] font-medium leading-snug text-[color:var(--c-danger-ink)]">
                {limitNotice || messageQuota.upgradeDirective || UPGRADE_DIRECTIVE}
              </span>
              <button
                type="button"
                onClick={() => onUpgrade?.('TEXT_MESSAGE', limitNotice || messageQuota.upgradeDirective || UPGRADE_DIRECTIVE)}
                className="rd-msg-btn rd-msg-btn-primary shrink-0 px-2.5 py-1 text-[11px]"
              >
                <Crown className="h-3 w-3" /> Upgrade
              </button>
            </div>
          )}

          {fileNote && <div className="rd-msg-muted px-3 pt-2 text-[11px]">{fileNote}</div>}

          <Composer
            value={text}
            onChange={setText}
            onSend={sendText}
            onSendFile={uploadFile}
            validateFile={validateFile}
            sending={sending}
            sendingFile={sendingFile}
            disabled={atFreeLimit}
            replyTo={replyTo}
            onCancelReply={() => setReplyTo(null)}
            recording={recording}
            seconds={secs}
            onStartRecording={startRecording}
            onStopRecord={stopRecord}
            onCancelRecord={cancelRecord}
            onTypingChange={notifyTyping}
            onToast={onToast}
            canProtect={canCall('PROTECTED_MESSAGE')}
            sendProtected={sendProtected}
            onToggleProtect={() => setSendProtected((v) => !v)}
            offline={!socket.connected}
          />
        </div>

        {detailsOpen && (
          <aside className="rd-msg-sheet hidden w-80 shrink-0 flex-col border-l border-[color:var(--c-border)] rd-msg-panel transition-all duration-300 xl:flex">
            <div className="flex items-center justify-between border-b border-[color:var(--c-border)] px-4 py-2.5">
              <span className="rd-msg-heading text-sm font-bold">Contact Info</span>
              <button type="button" onClick={() => setDetailsOpen(false)} aria-label="Close details" className="rd-msg-btn rd-msg-btn-ghost h-9 w-9 p-0">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <DetailsPanel
                otherUser={otherUser}
                online={otherOnline}
                muted={muted}
                onToggleMute={() => setMuted((v) => !v)}
                onVoice={() => onCall(false)}
                onVideo={() => onCall(true)}
                canVoice={canCall('VOICE_CALL')}
                canVideo={canCall('VIDEO_CALL')}
                sharedFiles={sharedFiles}
                onReport={() => navigate(`/safety?type=user&id=${otherUser.id}`)}
                onBlock={() => navigate(`/safety?type=user&id=${otherUser.id}`)}
                onEndConnection={() => setConfirmEnd(true)}
              />
            </div>
          </aside>
        )}
      </div>

      {detailsOpen && (
        <div className="fixed inset-0 z-[60] xl:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDetailsOpen(false)} />
          <div className="rd-msg-panel rd-msg-sheet absolute right-0 top-0 flex h-full w-[340px] max-w-[88vw] flex-col border-l border-[color:var(--c-border)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[color:var(--c-border)] px-4 py-2.5">
              <span className="rd-msg-heading text-sm font-bold">Details</span>
              <button type="button" onClick={() => setDetailsOpen(false)} aria-label="Close details" className="rd-msg-btn rd-msg-btn-ghost h-9 w-9 p-0">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <DetailsPanel
                otherUser={otherUser}
                online={otherOnline}
                muted={muted}
                onToggleMute={() => setMuted((v) => !v)}
                onVoice={() => onCall(false)}
                onVideo={() => onCall(true)}
                canVoice={canCall('VOICE_CALL')}
                canVideo={canCall('VIDEO_CALL')}
                sharedFiles={sharedFiles}
                onReport={() => navigate(`/safety?type=user&id=${otherUser.id}`)}
                onBlock={() => navigate(`/safety?type=user&id=${otherUser.id}`)}
                onEndConnection={() => setConfirmEnd(true)}
              />
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmEnd}
        title="End this connection?"
        body={`This sends ${otherUser.displayName || 'them'} a request to end your connection. Your chat stays open until it is accepted.`}
        confirmLabel="Send request"
        busy={endingBusy}
        onCancel={() => setConfirmEnd(false)}
        onConfirm={async () => {
          setEndingBusy(true)
          try {
            await initiateDivorce(connectionId)
            onToast?.('Request sent.')
            setDivorceKey((k) => k + 1)
            setConfirmEnd(false)
          } catch (e) {
            setErrorMsg(e.response?.data?.message || 'Could not send the request.')
            setConfirmEnd(false)
          } finally {
            setEndingBusy(false)
          }
        }}
      />
    </div>
  )
}

/**
 * Explains a paid-only chat feature instead of failing silently.
 *
 * Shown when a member taps a locked control, so the reason is always visible at
 * the moment they hit it rather than as a generic error afterwards.
 */
function UpgradePrompt({ feature, message, onClose }) {
  const COPY = {
    VOICE_CALL: {
      title: 'Voice calls need a paid plan',
      body: 'Send unlimited messages and start voice calls with a paid subscription.',
    },
    VIDEO_CALL: {
      title: 'Video calls need a paid plan',
      body: 'Send unlimited messages and start voice and video calls with a paid subscription.',
    },
    TEXT_MESSAGE: {
      title: "You've used your free messages for today",
      // Exact product copy — `message` carries the server's wording, so prefer it.
      body: message || UPGRADE_DIRECTIVE,
    },
    IMAGE_ATTACHMENT: { title: 'Photos need a paid plan', body: 'Upgrade to share photos in your chats.' },
    VIDEO_ATTACHMENT: { title: 'Videos need a paid plan', body: 'Upgrade to share videos in your chats.' },
    DOCUMENT_ATTACHMENT: { title: 'Documents need a paid plan', body: 'Upgrade to share documents in your chats.' },
  }
  const copy = COPY[feature] || { title: 'This is a paid feature', body: message || 'Upgrade to unlock it.' }

  return (
    <div
      className="fixed inset-0 z-[95] flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="px-cine-card px-cine-card--pad w-full max-w-sm overflow-hidden sm:rounded-3xl">
        <div className="flex items-start gap-3">
          <span className="rd-msg-blush flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[color:var(--c-crimson)]">
            <Crown className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h3 className="px-cine-title text-base">{copy.title}</h3>
            <p className="px-cine-copy mt-1">{copy.body}</p>
          </div>
        </div>

        <div className="mt-5 flex gap-2">
          <Link
            to="/subscription"
            onClick={onClose}
            className="flex-1 rounded-2xl bg-accent-gradient px-4 py-2.5 text-center text-sm font-semibold text-white shadow-md shadow-primary/25 transition hover:shadow-primary/40"
          >
            See plans
          </Link>
          <button
            onClick={onClose}
            className="rounded-2xl px-4 py-2.5 text-sm font-semibold text-[color:var(--c-muted)] transition hover:bg-[color:var(--c-hover)] hover:text-[color:var(--c-ink)]"
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  )
}

function PendingRow({ row, onClick }) {
  return (
    <button onClick={onClick} className="px-cine-list-item w-full text-left">
      <div className="relative shrink-0">
        <div className="h-10 w-10 rounded-full overflow-hidden bg-slate-100 text-slate-400 flex items-center justify-center ring-2 ring-amber-100">
          {row.recipientProfileImage
            ? <img src={row.recipientProfileImage} alt={row.recipientName || ''} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />
            : <UserRound className="h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden="true" />}
        </div>
        <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-amber-400 ring-2 ring-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-slate-900 truncate">{row.recipientName}</p>
        <p className="text-xs text-slate-400 truncate">Pending introduction</p>
      </div>
      <Clock className="h-3.5 w-3.5 text-amber-500 shrink-0" />
    </button>
  )
}

export default function Chat() {
  const redirectToAuth = useRequireAuthRedirect()
  return (
    <CaptureGuardProvider>
      <ChatInner />
    </CaptureGuardProvider>
  )
}

function ChatInner() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [connections, setChat] = useState([])
  const [pendingIntros, setPendingIntros] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeConn, setActiveConn] = useState(null)
  const [summaries, setSummaries] = useState({})
  const [unreadMap, setUnreadMap] = useState({})
  const [typingMap, setTypingMap] = useState({})
  const typingTimersRef = useRef({})
  const [recordingMap, setRecordingMap] = useState({})
  const recordingTimersRef = useRef({})
  const [call, setCall] = useState(null)
  const [zoomImg, setZoomImg] = useState(null)
  const [toast, setToast] = useState('')
  const [showPending, setShowPending] = useState(false)
  const [showAddFriends, setShowAddFriends] = useState(false)
  // Set when a member taps something their plan does not include, so the thread
  // can explain what to upgrade for rather than failing silently. Holds both
  // the feature and the server's reason text as named fields — an array here
  // previously lost the message argument.
  const [upgradePrompt, setUpgradePrompt] = useState(null)
  const [entLoading, setEntLoading] = useState(true)
  // What the signed-in member may do in chat right now: paid features, and how
  // many free messages are left. Null until /chat/entitlements answers, so the
  // UI can avoid flashing locked controls before it knows the plan.
  const [ent, setEnt] = useState(null)

  const socket = useChatSocket()

  const { user } = useAuth() || {}
  let cachedUserId
  try {
    cachedUserId = JSON.parse(localStorage.getItem('roadnet_user') || '{}').id
  } catch {
    cachedUserId = undefined
  }
  const myId = user?.id ?? cachedUserId

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2000)
  }

  const handleReadAll = useCallback((connectionId) => {
    setUnreadMap((prev) => ({ ...prev, [connectionId]: 0 }))
  }, [])

  useEffect(() => {
    Promise.all([
      api.get('/connection'),
      api.get('/chat/summary')
    ])
      .then(([connRes, sumRes]) => {
        setChat(connRes.data?.connections || [])
        const s = {}
        const u = {}
        ;(sumRes.data?.summaries || []).forEach((item) => {
          s[item.connectionId] = item
          u[item.connectionId] = item.unread || 0
        })
        setSummaries(s)
        setUnreadMap(u)
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load connections.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    api.get('/introductions/sent')
      .then((res) => setPendingIntros((res.data || []).filter((r) => r.status === 'PENDING')))
      .catch(() => {})
  }, [connections.length])

  // Entitlement snapshot drives every locked control in the chat UI: call
  // buttons and the attachment picker. Re-read after each send so the plan the
  // server sees tracks the one on screen, rather than guessing on the client.
  const refreshEntitlements = useCallback(() => {
    setEntLoading(true)
    api.get('/chat/entitlements')
      .then((res) => setEnt(res.data))
      // On failure the plan is genuinely unknown, so treat the member as free
      // rather than paid: paid controls then show the upgrade prompt instead of
      // failing server-side with an opaque error.
      .catch(() => setEnt(null))
      .finally(() => setEntLoading(false))
  }, [])

  useEffect(() => {
    refreshEntitlements()
  }, [refreshEntitlements])

  // /connection?addFriends=1 comes from the sidebar entry.
  useEffect(() => {
    if (searchParams.get('addFriends') === '1') {
      setShowAddFriends(true)
      const next = new URLSearchParams(searchParams)
      next.delete('addFriends')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  useEffect(() => {
    const off = socket.onEvent((ev) => {
      if (!ev || !ev.type) return
      if (ev.type === 'new_message' && ev.message) {
        setSummaries((prev) => {
          const old = prev[ev.connectionId]
          if (!old) return prev
          return { ...prev, [ev.connectionId]: { ...old, lastMessage: ev.message } }
        })
        if (String(ev.message.senderId) !== String(myId) && String(ev.connectionId) !== String(activeConn?.connectionId)) {
          setUnreadMap((prev) => ({ ...prev, [ev.connectionId]: (prev[ev.connectionId] || 0) + 1 }))
        }
        return
      }
      if ((ev.type === 'message_edited' || ev.type === 'message_deleted' || ev.type === 'message_reacted') && ev.message) {
        setSummaries((prev) => {
          const old = prev[ev.connectionId]
          if (!old) return prev
          return { ...prev, [ev.connectionId]: { ...old, lastMessage: ev.message } }
        })
        return
      }
      if (ev.type === 'read') {
        setUnreadMap((prev) => ({ ...prev, [ev.connectionId]: 0 }))
        return
      }
      if (ev.type === 'typing') {
        const key = ev.connectionId
        if (!key) return
        if (ev.typing) {
          setTypingMap((prev) => ({ ...prev, [key]: true }))
          if (typingTimersRef.current[key]) clearTimeout(typingTimersRef.current[key])
          typingTimersRef.current[key] = setTimeout(() => {
            setTypingMap((prev) => (prev[key] ? { ...prev, [key]: false } : prev))
            delete typingTimersRef.current[key]
          }, 8000)
        } else {
          if (typingTimersRef.current[key]) {
            clearTimeout(typingTimersRef.current[key])
            delete typingTimersRef.current[key]
          }
          setTypingMap((prev) => (prev[key] ? { ...prev, [key]: false } : prev))
        }
        return
      }
      if (ev.type === 'recording') {
        const key = ev.connectionId
        if (!key) return
        if (ev.recording) {
          setRecordingMap((prev) => ({ ...prev, [key]: true }))
          if (recordingTimersRef.current[key]) clearTimeout(recordingTimersRef.current[key])
          recordingTimersRef.current[key] = setTimeout(() => {
            setRecordingMap((prev) => (prev[key] ? { ...prev, [key]: false } : prev))
            delete recordingTimersRef.current[key]
          }, 45000)
        } else {
          if (recordingTimersRef.current[key]) {
            clearTimeout(recordingTimersRef.current[key])
            delete recordingTimersRef.current[key]
          }
          setRecordingMap((prev) => (prev[key] ? { ...prev, [key]: false } : prev))
        }
        return
      }
      if (ev.type === 'call_offer' && ev.from && String(ev.from.userId) !== String(myId)) {
        setCall((prev) => {
          if (prev) {
            socket.send({ type: 'call_reject', connectionId: prev.connectionId, callId: prev.callId })
            return prev
          }
          const otherConn = connections.find((c) => String(c.otherUser?.id) === String(ev.from.userId)) || activeConn
          return {
            phase: 'incoming',
            callId: ev.callId,
            connectionId: ev.connectionId,
            video: !!ev.video,
            sdp: ev.sdp,
            otherUser: otherConn?.otherUser || { displayName: ev.from.name, id: ev.from.userId }
          }
        })
      }
    })
    return off
  }, [socket, myId, activeConn?.connectionId, connections])

  const openConversation = (conn) => {
    setActiveConn(conn)
    setShowAddFriends(false)
    handleReadAll(conn.connectionId)
    api.post(`/chat/${conn.connectionId}/read`).catch(() => {})
    if (conn.connectionId) {
      setSearchParams({ connection: String(conn.connectionId) }, { replace: true })
    }
  }

  const closeConversation = useCallback(() => {
    setActiveConn(null)
    setSearchParams({}, { replace: true })
  }, [setSearchParams])

  // Deep link from a notification: /connection?connection=<id> opens that thread
  // as soon as the connection list has loaded, and keeps it in sync on back/forward.
  useEffect(() => {
    const wanted = searchParams.get('connection')
    if (!wanted) {
      if (activeConn) setActiveConn(null)
      return
    }
    if (loading || connections.length === 0) return
    const match = connections.find((c) => String(c.connectionId) === wanted)
    if (match && activeConn?.connectionId !== match.connectionId) {
      setActiveConn(match)
      handleReadAll(match.connectionId)
      api.post(`/chat/${match.connectionId}/read`).catch(() => {})
    }
  }, [loading, connections, searchParams, activeConn?.connectionId, handleReadAll])

  /**
   * Whether the member's plan includes a paid feature.
   *
   * While entitlements are still loading the answer is `false`, not "allow":
   * the buttons must stay visibly locked until the server has spoken, otherwise
   * a free member sees an active-looking call button and gets a dead call.
   */
  const paidFeature = (name) => !entLoading && ent?.features?.[name] !== false

  // Messaging plan limits and paid chat features raise the upgrade gate so the
  // member sees the reason *and* the way out (the modal links to /subscription).
  // Server-sent frames (`upgradeRequired` on a message_error) land here too.
  const requestUpgrade = (feature, message) =>
    setUpgradePrompt({ feature, message })

  const startCall = (video) => {
    if (!activeConn) return
    // Gate before opening the overlay. Without this the caller sees a call
    // screen that never resolves, because the server refuses to relay the
    // offer to a free member and the peer is never told.
    const feature = video ? 'VIDEO_CALL' : 'VOICE_CALL'
    if (!paidFeature(feature)) {
      requestUpgrade(feature)
      return
    }
    setCall({
      phase: 'outgoing',
      callId: `call-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      connectionId: activeConn.connectionId,
      video,
      otherUser: activeConn.otherUser || {}
    })
  }

  const sortedChat = [...connections].sort((a, b) => {
    const ta = summaries[a.connectionId]?.lastMessage?.createdAt || ''
    const tb = summaries[b.connectionId]?.lastMessage?.createdAt || ''
    return (tb || '').localeCompare(ta || '')
  })

  if (error && connections.length === 0) {
    return (
      <div className="px-cine-page px-cine-empty" data-px-reveal>
        <div className="px-cine-card px-cine-card--pad w-full max-w-md text-center">
          <div className="px-cine-badge mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-red-600">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <p className="px-cine-copy mt-4">{error}</p>
          <button onClick={() => navigate('/discover')} className="mt-6 rounded-xl bg-accent-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25">
            Explore Discover
          </button>
        </div>
      </div>
    )
  }

  const selectedConn = activeConn
    ? connections.find((c) => String(c.connectionId) === String(activeConn.connectionId)) || activeConn
    : null

  return (
    <div className="rd-messages px-msg-surface flex h-full min-h-0 w-full flex-col overflow-hidden m-0 p-0 bg-white" data-px-reveal>
      <div className="flex h-full w-full overflow-hidden m-0 p-0">
        <aside className={`${selectedConn || showAddFriends ? 'hidden' : 'flex'} h-full min-h-0 w-full shrink-0 flex-col border-r border-[color:var(--c-border)] lg:flex lg:w-[340px] xl:w-[380px]`}>
          <ConversationList
            connections={connections}
            summaries={summaries}
            unreadMap={unreadMap}
            typingMap={typingMap}
            recordingMap={recordingMap}
            onlineUsers={socket.onlineUsers}
            activeId={selectedConn?.connectionId}
              loading={false}
              myId={myId}
            pendingIntros={pendingIntros}
            onSelect={openConversation}
            onAddFriends={() => setShowAddFriends(true)}
            onFindPeople={() => navigate('/discover')}
            onOpenIntroductions={() => navigate('/introduction')}
            onReportUser={(u) => u?.id && navigate(`/safety?type=user&id=${u.id}`)}
            onBlockUser={(u) => u?.id && navigate(`/safety?type=user&id=${u.id}`)}
          />
        </aside>

        <section className={`${selectedConn || showAddFriends ? 'flex' : 'hidden'} min-h-0 min-w-0 flex-1 flex-col overflow-hidden lg:flex`}>
          {showAddFriends || !selectedConn ? (
            <AddFriendsPanel
              pendingIntros={pendingIntros}
              onToast={showToast}
              onOpenIntroductions={() => navigate('/introduction')}
              onBack={() => (selectedConn ? setShowAddFriends(false) : navigate('/discover'))}
              onSent={() => {
                // An accepted request later creates the connection; re-read so a
                // fast acceptance shows up without a manual refresh.
                setTimeout(() => {
                  api.get('/connection')
                    .then((res) => setChat(res.data?.connections || []))
                    .catch(() => {})
                }, 1500)
              }}
            />
          ) : (
            <Conversation
              key={selectedConn.connectionId}
              conn={selectedConn}
              otherUser={selectedConn.otherUser || {}}
              myId={myId}
              socket={socket}
              onlineInitial={socket.onlineUsers[selectedConn.otherUser?.id] === true ? true : (summaries[selectedConn.connectionId]?.online || false)}
              onBack={closeConversation}
              onReadAll={handleReadAll}
              onCall={startCall}
              onZoom={(src) => src && setZoomImg(src)}
              onToast={showToast}
              liveCall={call}
              ent={ent}
              entLoading={entLoading}
              onUpgrade={requestUpgrade}
              onEntitlementChange={refreshEntitlements}
            />
          )}
        </section>
      </div>

      {/* Add friends lives in the middle column now — see AddFriendsPanel above. */}

      {upgradePrompt && (
        <UpgradePrompt
          feature={upgradePrompt.feature}
          message={upgradePrompt.message}
          onClose={() => setUpgradePrompt(null)}
        />
      )}

      {toast && (
        <div className="rd-msg-pop fixed bottom-6 left-1/2 z-[90] -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-2xl">
          {toast}
        </div>
      )}

      {call && (
        <CallOverlay
          call={call}
          setCall={setCall}
          socket={socket}
          otherUser={call.otherUser}
          myId={myId}
          onToast={showToast}
        />
      )}

      {zoomImg && (
        <div
          className="fixed inset-0 z-50 flex cursor-zoom-out items-center justify-center bg-slate-950/70 p-6 backdrop-blur-sm"
          onClick={() => setZoomImg(null)}
        >
          <img src={zoomImg} alt="Preview" className="rd-msg-pop max-h-[80vh] max-w-full rounded-2xl object-contain bg-white shadow-2xl" />
          <button
            onClick={(e) => { e.stopPropagation(); setZoomImg(null) }}
            className="absolute top-5 right-5 flex h-11 w-11 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur transition hover:bg-white/30"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  )
}