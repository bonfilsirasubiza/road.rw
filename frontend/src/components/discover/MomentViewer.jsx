import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Send,
  Volume2,
  VolumeX,
  X,
  Heart,
  Share2,
  Bookmark,
  CheckCircle2,
} from 'lucide-react'
import { discoverCopy, fill } from '../../content/discoverCopy'
import { relativeTime } from '../../utils/relativeTime'
import { resolveMediaUrl, getImage } from '../../config/images'
import useFocusReturn from '../shell/useFocusReturn'
import Avatar from '../ui/Avatar'
import { useStoryMusic, hasMusic } from '../stories/storyMusic'

const IMAGE_MS = 5000
const TICK_MS = 100
const HOLD_MS = 180
const SWIPE_CLOSE_PX = 100

const isVideoUrl = (url) => /\.(mp4|webm|ogg|ogv|mov|m4v)(\?|#|$)/i.test(String(url || ''))

const navFocus =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent'
const panelFocus =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2'

/**
 * C2 — the full-screen story viewer with Instagram-style interactions:
 * like (Heart with bounce animation and double-tap floating heart),
 * share/forward drawer, bookmark/save, and a functional reply input.
 */
export default function MomentViewer({ groups, startIndex = 0, onClose, onSeen, returnFocusRef }) {
  const copy = discoverCopy.sections.stories.viewer
  const list = useMemo(() => (Array.isArray(groups) ? groups : []), [groups])

  const flat = useMemo(() => {
    const out = []
    list.forEach((group, gi) => {
      const items = Array.isArray(group.items) ? group.items : []
      items.forEach((item, ii) => out.push({ group, gi, item, ii, count: items.length }))
    })
    return out
  }, [list])

  const [pos, setPos] = useState(() => {
    const found = flat.findIndex((entry) => entry.gi === startIndex)
    return found >= 0 ? found : 0
  })
  const posRef = useRef(pos)
  posRef.current = pos

  const [manualPaused, setManualPaused] = useState(false)
  const [holdPaused, setHoldPaused] = useState(false)
  const [hoverPaused, setHoverPaused] = useState(false)
  const [tabHidden, setTabHidden] = useState(false)
  const [replyFocused, setReplyFocused] = useState(false)
  const [progress, setProgress] = useState(0)
  const [videoDuration, setVideoDuration] = useState(null)
  const [dragY, setDragY] = useState(0)

  const paused = manualPaused || holdPaused || hoverPaused || tabHidden || replyFocused

  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(124)
  const [saved, setSaved] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [replyInput, setReplyInput] = useState('')
  const [replySent, setReplySent] = useState(null)
  const [replies, setReplies] = useState([])

  const [floatingHearts, setFloatingHearts] = useState([])

  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  const mediaRef = useRef(null)
  const videoRef = useRef(null)
  const holdRef = useRef({ timer: null, held: false })
  const touchRef = useRef(null)
  const tapRef = useRef({ count: 0, timer: null })

  const current = flat[pos]
  const isVideo = current ? isVideoUrl(current.item.mediaUrl) : false
  const durationMs = isVideo && videoDuration ? videoDuration * 1000 : IMAGE_MS

  // Persistent story interaction state keyed by story id.
  const storyId = current ? `${current.group.userId}:${current.item.id}` : null
  const [storyState, setStoryState] = useState(() => {
    if (!storyId) return { liked: false, likesCount: 124, saved: false, replies: [] }
    try {
      const saved = localStorage.getItem(`road_story_${storyId}`)
      return saved ? JSON.parse(saved) : { liked: false, likesCount: 124, saved: false, replies: [] }
    } catch {
      return { liked: false, likesCount: 124, saved: false, replies: [] }
    }
  })

  useEffect(() => {
    if (!storyId) return
    try {
      const saved = localStorage.getItem(`road_story_${storyId}`)
      setStoryState(saved ? JSON.parse(saved) : { liked: false, likesCount: 124, saved: false, replies: [] })
    } catch {
      setStoryState({ liked: false, likesCount: 124, saved: false, replies: [] })
    }
  }, [storyId])

  useEffect(() => {
    if (!storyState) return
    setLiked(storyState.liked)
    setLikeCount(storyState.likesCount)
    setSaved(storyState.saved)
    setReplies(storyState.replies)
  }, [storyState])

  useEffect(() => {
    if (!storyId) return
    try {
      localStorage.setItem(`road_story_${storyId}`, JSON.stringify({
        liked,
        likesCount: likeCount,
        saved,
        replies,
      }))
    } catch {
      // localStorage unavailable in some environments; degrade gracefully.
    }
  }, [storyId, liked, likeCount, saved, replies])

  const [musicMuted, setMusicMuted] = useState(false)
  const musicKey = current && hasMusic(current.item.music) ? current.item.music : null
  useStoryMusic(musicKey, Boolean(musicKey) && !paused && !musicMuted)

  const next = useCallback(() => {
    const p = posRef.current
    const entry = flat[p]
    if (!entry) return
    if (entry.ii === entry.count - 1) onSeen?.(entry.group.userId)
    if (p + 1 < flat.length) setPos(p + 1)
    else onClose?.()
  }, [flat, onSeen, onClose])

  const prev = useCallback(() => {
    const p = posRef.current
    if (p > 0) setPos(p - 1)
  }, [])

  const trapTab = useCallback((event) => {
    const root = dialogRef.current
    if (!root) return
    const focusables = root.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )
    if (focusables.length === 0) return
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }, [])

  useEffect(() => {
    setProgress(0)
    setVideoDuration(null)
  }, [pos])

  useEffect(() => {
    if (paused || !current || (isVideo && !videoDuration)) return undefined
    const id = window.setInterval(() => {
      setProgress((value) => Math.min(value + TICK_MS, durationMs))
    }, TICK_MS)
    return () => window.clearInterval(id)
  }, [paused, pos, durationMs, current, isVideo, videoDuration])

  useEffect(() => {
    if (current && progress >= durationMs) next()
  }, [progress, durationMs, current, next])

  const handleReplySubmit = (event) => {
    event.preventDefault()
    if (!replyInput.trim()) return
    const reply = {
      id: Date.now(),
      author: 'You',
      message: replyInput.trim(),
      createdAt: new Date().toISOString(),
    }
    setReplies((prev) => [...prev, reply])
    setReplySent(replyInput.trim())
    setReplyInput('')
    setTimeout(() => setReplySent(null), 2000)
  }

  const handleCopyLink = () => {
    const url = `${window.location.origin}/story/${current.group.userId}/${current.item.id}`
    navigator.clipboard?.writeText(url).then(() => {
      setShareOpen(false)
      setReplySent(`Link copied to clipboard`)
      setTimeout(() => setReplySent(null), 2000)
    })
  }

  // Keyboard control.
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') {
        onClose?.()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        next()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        prev()
      } else if (event.key === ' ' || event.key === 'Spacebar') {
        event.preventDefault()
        setManualPaused((value) => !value)
      } else if (event.key === 'Tab') {
        trapTab(event)
      } else if (event.key === 'Enter') {
        event.preventDefault()
        handleReplySubmit(event)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, onClose, trapTab, handleReplySubmit])

  useEffect(() => {
    const el = videoRef.current
    if (!el) return
    if (paused) el.pause()
    else el.play?.().catch(() => {})
  }, [paused, pos])

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden)
    onVisibility()
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  useFocusReturn(Boolean(current), returnFocusRef)

  useEffect(() => {
    closeRef.current?.focus?.()
  }, [])

  const clearHold = () => {
    if (holdRef.current.timer) window.clearTimeout(holdRef.current.timer)
    holdRef.current.timer = null
    holdRef.current.held = false
  }

  const onMediaPointerDown = () => {
    clearHold()
    tapRef.current.count += 1
    if (tapRef.current.count === 1) {
      tapRef.current.timer = window.setTimeout(() => {
        tapRef.current.count = 0
      }, 300)
    } else if (tapRef.current.count >= 2) {
      clearTimeout(tapRef.current.timer)
      tapRef.current.count = 0
      toggleLike()
      spawnFloatingHeart()
    }
    holdRef.current.timer = window.setTimeout(() => {
      holdRef.current.held = true
      setHoldPaused(true)
    }, HOLD_MS)
  }

  const toggleLike = () => {
    setLiked((prevLiked) => {
      const nextLiked = !prevLiked
      setLikeCount((c) => (nextLiked ? c + 1 : c - 1))
      return nextLiked
    })
  }

  const toggleSave = () => {
    setSaved((prevSaved) => !prevSaved)
  }

  const spawnFloatingHeart = () => {
    const id = Date.now() + Math.random()
    const x = Math.floor(Math.random() * 30) + 35
    const y = Math.floor(Math.random() * 40) + 40
    setFloatingHearts((prev) => [...prev, { id, x, y }])
    setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((h) => h.id !== id))
    }, 1200)
  }

  const onMediaPointerUp = (event) => {
    const wasHeld = holdRef.current.held
    clearHold()
    if (wasHeld) {
      setHoldPaused(false)
      return
    }
    const rect = mediaRef.current?.getBoundingClientRect()
    if (!rect) return
    const x = event.clientX - rect.left
    if (x < rect.width / 2) prev()
    else next()
  }

  useEffect(() => {
    const el = mediaRef.current
    if (!el) return undefined
    const enter = (event) => {
      if (event.pointerType !== 'touch') setHoverPaused(true)
    }
    const leave = () => {
      setHoverPaused(false)
      clearHold()
      setHoldPaused(false)
    }
    el.addEventListener('pointerenter', enter)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointerenter', enter)
      el.removeEventListener('pointerleave', leave)
    }
  }, [])

  const onTouchStart = (event) => {
    touchRef.current = event.touches[0]?.clientY ?? null
  }

  const onTouchMove = (event) => {
    if (touchRef.current == null) return
    const dy = (event.touches[0]?.clientY ?? 0) - touchRef.current
    if (dy > 0) setDragY(dy)
  }

  const onTouchEnd = () => {
    if (dragY > SWIPE_CLOSE_PX) onClose?.()
    setDragY(0)
    touchRef.current = null
  }

  if (!current) return null

  const name = current.group.name || 'Member'
  const caption = current.item.content
  const groupItems = current.group.items || []
  const onlineStory = getImage(`story ${current.item.id || ''} ${name}`, { w: 540, h: 960 })

  const bar = (item, index) => {
    const ratio =
      index < current.ii ? 1 : index === current.ii ? Math.min(1, progress / durationMs) : 0
    return (
      <span key={item.id || index} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30">
        <span
          className="block h-full rounded-full bg-white transition-[width] duration-100 ease-linear"
          style={{ width: `${ratio * 100}%` }}
        />
      </span>
    )
  }

  const media = !current.item.mediaUrl ? (
    <img
      src={onlineStory.src}
      alt={caption || fill(discoverCopy.sections.stories.open, { name })}
      draggable="false"
      onError={(event) => {
        if (onlineStory.fallbackSrc && event.currentTarget.src !== onlineStory.fallbackSrc) {
          event.currentTarget.src = onlineStory.fallbackSrc
        }
      }}
      className="h-full w-full object-cover"
    />
  ) : isVideo ? (
    <video
      ref={videoRef}
      src={resolveMediaUrl(current.item.mediaUrl)}
      className="h-full w-full object-contain"
      autoPlay
      muted
      playsInline
      onLoadedMetadata={(event) => setVideoDuration(event.currentTarget.duration)}
      onEnded={next}
    />
  ) : (
    <img
      src={resolveMediaUrl(current.item.mediaUrl)}
      alt={caption || fill(discoverCopy.sections.stories.open, { name })}
      draggable="false"
      className="h-full w-full object-contain"
    />
  )

  return createPortal(
    <div
      role="dialog"
      data-moment-viewer=""
      aria-modal="true"
      aria-label={fill(copy.position, { index: pos + 1, total: flat.length })}
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      <button
        type="button"
        aria-label={copy.close}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/90 backdrop-blur-sm"
      />

      {shareOpen && (
        <div className="absolute inset-0 z-[80] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 text-slate-900 relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setShareOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <h2 className="text-lg font-bold text-slate-900 mb-6">Share Story</h2>
            <div className="space-y-3">
              <button
                onClick={handleCopyLink}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition"
              >
                <span className="text-sm font-medium text-slate-700">Copy story link</span>
                <span className="text-xs text-slate-400">Copy to clipboard</span>
              </button>
              <button
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition"
              >
                <span className="text-sm font-medium text-slate-700">Share to direct message</span>
                <span className="text-xs text-slate-400">Send to a friend</span>
              </button>
              <button
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition"
              >
                <span className="text-sm font-medium text-slate-700">Share to your Story</span>
                <span className="text-xs text-slate-400">Add to your own story</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <div
        ref={dialogRef}
        style={dragY ? { transform: `translateY(${dragY}px)` } : undefined}
        className="relative z-10 flex w-full max-w-md flex-col overflow-hidden rounded-3xl bg-black shadow-2xl ring-1 ring-white/10"
      >
        <div
          ref={mediaRef}
          className="relative aspect-[9/16] max-h-[72vh] w-full select-none bg-black"
          onPointerDown={onMediaPointerDown}
          onPointerUp={onMediaPointerUp}
        >
          {media}

          <div className="pointer-events-none absolute inset-x-3 top-3 flex gap-1.5">
            {groupItems.map((item, index) => bar(item, index))}
          </div>

          <button
            type="button"
            ref={closeRef}
            aria-label={copy.close}
            onClick={onClose}
            className={`absolute right-3 top-6 flex h-11 w-11 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/65 ${navFocus}`}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          {floatingHearts.map((heart) => (
            <span
              key={heart.id}
              className="absolute text-rose-500 pointer-events-none animate-bounce"
              style={{ left: `${heart.x}%`, top: `${heart.y}%`, fontSize: '2.5rem', zIndex: 50 }}
            >
              ❤
            </span>
          ))}
        </div>

        <div className="flex flex-col gap-3 bg-slate-950 p-4">
          <div className="flex items-center gap-3">
            <Avatar name={name} src={resolveMediaUrl(current.group.avatarUrl)} size={40} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">
                {name}
              </p>
              <p className="text-xs text-slate-400">
                {relativeTime(current.item.createdAt)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {musicKey && (
                <button
                  type="button"
                  aria-label={musicMuted ? 'Unmute story music' : 'Mute story music'}
                  aria-pressed={musicMuted}
                  onClick={() => setMusicMuted((value) => !value)}
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 ${panelFocus}`}
                >
                  {musicMuted ? (
                    <VolumeX className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
              )}
              <button
                type="button"
                aria-label={copy.previous}
                onClick={prev}
                className={`flex h-10 w-10 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 ${panelFocus}`}
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={manualPaused ? copy.play : copy.pause}
                aria-pressed={manualPaused}
                onClick={() => setManualPaused((value) => !value)}
                className={`flex h-10 w-10 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 ${panelFocus}`}
              >
                {manualPaused ? (
                  <Play className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Pause className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                aria-label={copy.next}
                onClick={next}
                className={`flex h-10 w-10 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 ${panelFocus}`}
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={toggleLike}
                className={`flex h-10 w-10 items-center justify-center rounded-full transition ${liked ? 'bg-white/10 text-rose-400' : 'hover:bg-white/10'}`}
              >
                <Heart className="h-5 w-5" aria-hidden="true" />
              </button>
              <span className="text-xs font-medium text-white">{likeCount}</span>
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10 text-slate-300 transition"
              >
                <Share2 className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={toggleSave}
                className={`flex h-10 w-10 items-center justify-center rounded-full transition ${saved ? 'bg-white/10 text-yellow-400' : 'hover:bg-white/10'}`}
              >
                <Bookmark className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {caption && (
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">
              {caption}
            </p>
          )}

          {replySent && (
            <div className="flex items-center justify-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 rounded-full px-3 py-1 border border-emerald-500/20">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reply sent to {name}</span>
            </div>
          )}

          <label className="flex items-center gap-2 rounded-full bg-white/5 px-3 py-2 ring-1 ring-white/10 hover:bg-white/10 transition">
            <span className="sr-only">{copy.replyPlaceholder}</span>
            <input
              type="text"
              value={replyInput}
              onChange={(e) => setReplyInput(e.target.value)}
              onFocus={() => setReplyFocused(true)}
              onBlur={() => setReplyFocused(false)}
              placeholder="Send a reply…"
              className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/40"
            />
            <button
              type="button"
              aria-label="Send reply"
              onClick={handleReplySubmit}
              disabled={!replyInput.trim()}
              className={`flex h-8 w-8 items-center justify-center rounded-full ${replyInput.trim() ? 'bg-rose-600 text-white hover:bg-rose-700' : 'text-white/30 hover:text-white transition'} disabled:opacity-40 disabled:cursor-not-allowed`}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </label>
        </div>
      </div>
    </div>,
    document.body,
  )
}
