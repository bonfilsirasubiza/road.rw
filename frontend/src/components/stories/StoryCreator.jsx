import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  X,
  Undo2,
  Redo2,
  Image as ImageIcon,
  Video,
  Music2,
  Mic,
  Type,
  Check,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Globe,
  Users,
  Lock,
  Sparkles,
  AtSign,
  MapPin,
  Pencil,
  Smile,
  SlidersHorizontal,
  Upload,
} from 'lucide-react'
import { useToast } from '../../context/ToastContext'
import { getImage, resolveMediaUrl } from '../../config/images'
import api from '../../api/client'
import {
  storyReducer,
  initialStoryState,
  canUndo,
  canRedo,
  toStoryPayload,
  STORY_TYPES,
  STORY_FILTERS,
  STORY_EFFECTS,
  STORY_MUSIC,
  STORY_AUDIENCES,
  STORY_DURATIONS,
} from './storyReducer'
import { uploadStoryAsset, publishStory } from '../../services/storyService'
import { useStoryMusic, hasMusic } from './storyMusic'

const TYPE_META = {
  photo: { label: 'Photo', Icon: ImageIcon },
  video: { label: 'Video', Icon: Video },
  audio: { label: 'Audio', Icon: Mic },
  text: { label: 'Text', Icon: Type },
}

const STICKER_CHOICES = ['❤️', '🔥', '🎉', '✨', '😂', '👏', '💯', '🌍', '☀️', '🥰']
const BG_SWATCHES = ['#111827', '#18181B', '#FDECEE', '#E11D2E', '#B71C2C', '#0A0A0A']
const GALLERY = [0, 1, 2, 3, 4, 5].map(() => getImage('friends community', { w: 480, h: 854 }))

const AUDIENCE_ICONS = { everyone: Globe, friends: Users, onlyme: Lock }

const TABS = [
  { key: 'media', label: 'Media & Text', Icon: ImageIcon },
  { key: 'filters', label: 'Filters & Effects', Icon: SlidersHorizontal },
  { key: 'stickers', label: 'Stickers & Tags', Icon: Smile },
  { key: 'audience', label: 'Audience & Lifetime', Icon: Users },
]

export default function StoryCreator({ open, onClose, onPublished, currentUser = {}, initialType = null }) {
  const toast = useToast()
  const [state, dispatch] = useReducer(storyReducer, initialStoryState)
  const [media, setMedia] = useState({ url: '', preview: '' })
  const [busy, setBusy] = useState(false)
  const [musicPreview, setMusicPreview] = useState(false)
  const [plan, setPlan] = useState(null)
  const [overlayOpen, setOverlayOpen] = useState(false)
  const [drawMode, setDrawMode] = useState(false)
  const [tag, setTag] = useState('')
  const [location, setLocation] = useState('')
  const [activeTab, setActiveTab] = useState('media')
  const canvasRef = useRef(null)
  const overlayRef = useRef(null)
  const strokeRef = useRef(null)

  useEffect(() => {
    if (!open) {
      dispatch({ type: 'RESET' })
      setMedia({ url: '', preview: '' })
      setOverlayOpen(false)
      setDrawMode(false)
      setTag('')
      setLocation('')
      setActiveTab('media')
    }
  }, [open])

  useEffect(() => {
    if (open && initialType) {
      dispatch({ type: 'SET_TYPE', value: initialType })
      dispatch({ type: 'SET_STEP', step: 'edit' })
    }
  }, [open, initialType])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && !busy && onClose?.()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, busy, onClose])

  useEffect(() => {
    if (!open) return undefined
    let cancelled = false
    api.get('/portal/me/plan-permissions')
      .then((res) => { if (!cancelled) setPlan(res.data || null) })
      .catch(() => { if (!cancelled) setPlan(null) })
    return () => { cancelled = true }
  }, [open])

  useEffect(() => () => {
    if (media.preview?.startsWith('blob:')) URL.revokeObjectURL(media.preview)
  }, [media.preview])

  useEffect(() => {
    if (overlayOpen) overlayRef.current?.focus()
  }, [overlayOpen])

  const filterCss = useMemo(
    () => STORY_FILTERS.find((f) => f.key === state.filter)?.css ?? 'none',
    [state.filter],
  )
  const effectCls = useMemo(
    () => STORY_EFFECTS.find((e) => e.key === state.effect)?.className ?? '',
    [state.effect],
  )

  const maxDurationDays = plan?.storyMaxDurationDays ?? 1
  const musicAllowed = Boolean(plan?.musicAllowed)
  const dayOptions = [1, 7, 30].filter((d) => d <= maxDurationDays || d === 1)

  const musicPlaying = musicPreview && hasMusic(state.music) && musicAllowed
  useStoryMusic(state.music, musicPlaying)

  useEffect(() => {
    if (!open) setMusicPreview(false)
  }, [open])

  useEffect(() => {
    if (open && plan && !musicAllowed && state.music !== 'none') {
      dispatch({ type: 'SET_FIELD', field: 'music', value: 'none' })
    }
  }, [open, plan, musicAllowed, state.music])

  useEffect(() => {
    if (open && plan && state.durationDays > maxDurationDays) {
      dispatch({ type: 'SET_FIELD', field: 'durationDays', value: maxDurationDays })
    }
  }, [open, plan, maxDurationDays, state.durationDays])

  if (!open) return null

  const setType = (value) => {
    dispatch({ type: 'SET_TYPE', value })
    dispatch({ type: 'SET_STEP', step: 'edit' })
  }

  const chooseFile = (file) => {
    if (!file) return
    if (file.type.startsWith('video/')) setType('video')
    else if (file.type.startsWith('audio/')) setType('audio')
    else if (file.type.startsWith('image/')) setType('photo')
    const preview = URL.createObjectURL(file)
    setMedia({ url: '', preview, file })
  }

  const onDrop = (e) => {
    e.preventDefault()
    chooseFile(e.dataTransfer?.files?.[0])
  }

  const pickGallery = (slot) => {
    setType('photo')
    setMedia({ url: slot.src, preview: slot.src })
  }

  const onPointerDown = (e) => {
    if (!drawMode) return
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    strokeRef.current = { points: [{ x: ((e.clientX - rect.left) / rect.width) * 100, y: ((e.clientY - rect.top) / rect.height) * 100 }], color: '#E11D2E', width: 4 }
    canvasRef.current.setPointerCapture?.(e.pointerId)
  }
  const onPointerMove = (e) => {
    if (!strokeRef.current) return
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    strokeRef.current.points.push({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    })
  }
  const onPointerUp = () => {
    if (!strokeRef.current) return
    const { points, color, width } = strokeRef.current
    strokeRef.current = null
    if (points.length > 1) dispatch({ type: 'ADD_DRAWING', points, color, width })
  }

  const share = async () => {
    setBusy(true)
    try {
      let mediaUrl = media.url
      if (media.file) {
        const uploaded = await uploadStoryAsset({ file: media.file, kind: state.type })
        mediaUrl = uploaded.url
      }
      const payload = toStoryPayload(state, { mediaUrl, currentUser })
      const story = await publishStory(payload)
      toast.success('Your story is live')
      onPublished?.(story)
      onClose?.()
    } catch {
      toast.error('Could not publish your story. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const typeMeta = state.type ? TYPE_META[state.type] : null
  const hasOverlayText = state.type !== 'text' && (overlayOpen || state.text.trim().length > 0)

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/40 p-3 backdrop-blur-sm"
      data-testid="story-creator"
      role="dialog"
      aria-modal="true"
      aria-label="Create a story"
    >
      <div className="px-cine-card flex h-[88dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl ring-1 ring-slate-200" data-px-reveal>
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-rose-600" aria-hidden="true" />
            <h2 className="text-sm font-bold text-slate-900">Create story</h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-testid="story-undo"
              onClick={() => dispatch({ type: 'UNDO' })}
              disabled={!canUndo(state)}
              aria-label="Undo"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="story-redo"
              onClick={() => dispatch({ type: 'REDO' })}
              disabled={!canRedo(state)}
              aria-label="Redo"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
            >
              <Redo2 className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="ml-1 rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden bg-slate-50 px-4 py-4 sm:px-5 lg:flex-row xl:gap-6">
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 [--preview-h:32dvh] lg:[--preview-h:58dvh]">
            <div
              ref={canvasRef}
              data-testid="story-editor-canvas"
              onDragOver={(e) => e.preventDefault()}
              onDrop={onDrop}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              className={`relative flex aspect-[9/16] h-full max-h-[var(--preview-h)] items-stretch justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-900 shadow-sm ${drawMode ? 'cursor-crosshair' : ''}`}
              style={state.type === 'text' ? { backgroundColor: state.background } : undefined}
            >
              {state.type === 'text' ? (
                <textarea
                  value={state.text}
                  onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'text', value: e.target.value })}
                  placeholder="Say something…"
                  className={`h-full w-full resize-none bg-transparent p-6 text-center text-2xl font-bold text-white outline-none ${effectCls}`}
                />
              ) : media.preview ? (
                state.type === 'video' ? (
                  <video src={media.preview} className={`h-full w-full object-cover ${effectCls}`} style={{ filter: filterCss }} muted loop autoPlay playsInline />
                ) : state.type === 'audio' ? (
                  <div className={`flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#E11D2E] to-[#9A1522] text-white ${effectCls}`}>
                    <Music2 className="h-10 w-10" aria-hidden="true" />
                    <audio src={media.preview} controls className="w-4/5" />
                  </div>
                ) : (
                  <img src={resolveMediaUrl(media.preview)} alt="" className={`h-full w-full object-cover ${effectCls}`} style={{ filter: filterCss }} />
                )
              ) : (
                <label className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 text-white/60 transition hover:text-white/80">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10">
                    {typeMeta ? <typeMeta.Icon className="h-6 w-6" aria-hidden="true" /> : <Upload className="h-6 w-6" aria-hidden="true" />}
                  </span>
                  <p className="px-6 text-center text-[12px]">Drag &amp; drop a photo or video, or click to upload</p>
                  <input
                    type="file"
                    accept={state.type === 'video' ? 'video/*' : state.type === 'audio' ? 'audio/*' : 'image/*'}
                    onChange={(e) => chooseFile(e.target.files?.[0])}
                    data-testid="story-file-input"
                    className="sr-only"
                  />
                </label>
              )}

              {hasOverlayText && (
                <textarea
                  ref={overlayRef}
                  data-testid="story-overlay-text"
                  value={state.text}
                  onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'text', value: e.target.value })}
                  onBlur={() => { if (!state.text.trim()) setOverlayOpen(false) }}
                  placeholder="Add text"
                  rows={2}
                  className={`absolute left-1/2 top-1/2 w-4/5 -translate-x-1/2 -translate-y-1/2 resize-none rounded-lg bg-black/35 p-2 text-center text-xl font-bold text-white outline-none backdrop-blur-sm ${effectCls}`}
                />
              )}

              {tag.trim() && (
                <span className="absolute left-1/2 top-4 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
                  <AtSign className="h-3.5 w-3.5" aria-hidden="true" /> {tag.trim()}
                </span>
              )}

              {state.stickers.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onDoubleClick={() => dispatch({ type: 'REMOVE_STICKER', id: s.id })}
                  className="absolute text-3xl"
                  style={{ left: `${s.x}%`, top: `${s.y}%` }}
                  aria-label="Remove sticker"
                >
                  {s.emoji}
                </button>
              ))}

              <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                {state.drawings.map((d) => (
                  <polyline
                    key={d.id}
                    points={d.points.map((p) => `${p.x},${p.y}`).join(' ')}
                    fill="none"
                    stroke={d.color}
                    strokeWidth={d.width / 4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
              </svg>

              <div className="absolute inset-x-2 bottom-3 flex items-end justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-1.5">
                  {location.trim() && (
                    <span className="flex w-fit max-w-full items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
                      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{location.trim()}</span>
                    </span>
                  )}
                  <div className="flex w-fit items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur">
                    <Music2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <select
                      value={state.music}
                      onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'music', value: e.target.value })}
                      data-testid="story-music-select"
                      disabled={!musicAllowed}
                      aria-label="Story music"
                      className="max-w-[8.5rem] cursor-pointer truncate bg-transparent text-[11px] font-semibold text-white outline-none disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {(musicAllowed ? STORY_MUSIC : [{ key: 'none', label: 'No music' }]).map((m) => (
                        <option key={m.key} value={m.key} className="text-slate-900">{m.label}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      data-testid="story-music-preview"
                      onClick={() => setMusicPreview((value) => !value)}
                      disabled={!hasMusic(state.music) || !musicAllowed}
                      aria-label={musicPreview ? 'Stop music preview' : 'Preview music'}
                      aria-pressed={musicPreview}
                      className="rounded-full p-0.5 transition hover:bg-white/20 disabled:opacity-40"
                    >
                      {musicPreview ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
                    </button>
                  </div>
                </div>
                <span className="pointer-events-none shrink-0 text-[10px] font-semibold uppercase tracking-wide text-white/60">
                  {state.type ? `${TYPE_META[state.type].label} · 9:16` : '9:16'}
                </span>
              </div>
            </div>

            {state.type === 'photo' && (
              <div
                className="flex shrink-0 justify-center gap-1.5 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm"
                style={{ width: 'min(100%, calc(var(--preview-h) * 0.5625))' }}
              >
                {GALLERY.map((slot, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => pickGallery(slot)}
                    aria-label={`Gallery image ${i + 1}`}
                    className="h-11 w-11 shrink-0 overflow-hidden rounded-lg ring-1 ring-slate-200 transition hover:ring-rose-400"
                  >
                    <img src={slot.src} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <aside className="flex min-h-0 w-full flex-1 flex-col gap-3 lg:w-[22rem] lg:flex-none xl:w-[26rem]">
            <div
              data-testid="story-creator-step-type"
              className="flex rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200"
              role="group"
              aria-label="Story type"
            >
              {STORY_TYPES.map((type) => {
                const { label, Icon } = TYPE_META[type]
                const on = state.type === type
                return (
                  <button
                    key={type}
                    type="button"
                    data-testid="story-type-option"
                    data-type={type}
                    aria-pressed={on}
                    onClick={() => setType(type)}
                    className={[
                      'flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-[11px] font-semibold transition',
                      on ? 'border-[#E11D2E] bg-rose-600 text-white shadow-sm' : 'border-transparent text-slate-600 hover:bg-white hover:text-slate-900',
                    ].join(' ')}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="truncate">{label}</span>
                  </button>
                )
              })}
            </div>

            <div className="grid grid-cols-2 gap-1.5" role="tablist" aria-label="Story tools">
              {TABS.map(({ key, label, Icon }) => {
                const on = activeTab === key
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    data-testid={`story-tab-${key}`}
                    onClick={() => setActiveTab(key)}
                    className={[
                      'flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-left text-[11px] font-semibold transition',
                      on ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900',
                    ].join(' ')}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{label}</span>
                  </button>
                )
              })}
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
              {activeTab === 'media' && (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-slate-100 px-3 text-[12px] font-semibold text-slate-700 transition hover:bg-slate-200">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" /> Upload
                      <input
                        type="file"
                        accept={state.type === 'video' ? 'video/*' : state.type === 'audio' ? 'audio/*' : 'image/*'}
                        onChange={(e) => chooseFile(e.target.files?.[0])}
                        data-testid="story-file-input-secondary"
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      data-testid="story-text-tool"
                      onClick={() => setOverlayOpen((v) => !v)}
                      aria-pressed={overlayOpen}
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition ${overlayOpen ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                    >
                      <Type className="h-3.5 w-3.5" aria-hidden="true" /> Text
                    </button>
                    <button
                      type="button"
                      data-testid="story-draw-toggle"
                      onClick={() => setDrawMode((v) => !v)}
                      aria-pressed={drawMode}
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition ${drawMode ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Draw
                    </button>
                  </div>

                  {state.type === 'text' && (
                    <div>
                      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">Background</p>
                      <div className="flex flex-wrap gap-1.5">
                        {BG_SWATCHES.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => dispatch({ type: 'SET_FIELD', field: 'background', value: c })}
                            aria-label={`Background ${c}`}
                            style={{ backgroundColor: c }}
                            className={`h-7 w-7 rounded-full ring-2 ring-offset-2 ring-offset-white transition ${state.background === c ? 'ring-[#E11D2E]' : 'ring-transparent'}`}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {(state.type === 'video' || state.type === 'audio') && (
                    <div>
                      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">Trim</p>
                      <input
                        type="range"
                        min="0"
                        max="85"
                        value={state.trim.start}
                        onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'trim', value: { ...state.trim, start: Number(e.target.value) } })}
                        className="w-full accent-[#E11D2E]"
                        aria-label="Trim start"
                      />
                    </div>
                  )}

                  <div className="rounded-2xl border border-slate-200 bg-white p-3">
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      <Music2 className="h-3 w-3" aria-hidden="true" /> Music
                    </p>
                    {!musicAllowed ? (
                      <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Music is available on paid plans.
                      </p>
                    ) : hasMusic(state.music) ? (
                      <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> Tap play on the preview to hear this track.
                      </p>
                    ) : (
                      <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <VolumeX className="h-3.5 w-3.5" aria-hidden="true" /> Your story plays silently.
                      </p>
                    )}
                  </div>
                </>
              )}

              {activeTab === 'filters' && (
                <>
                  <div>
                    <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      <SlidersHorizontal className="h-3 w-3" aria-hidden="true" /> Filters
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {STORY_FILTERS.map((f) => (
                        <button
                          key={f.key}
                          type="button"
                          data-testid="story-filter"
                          data-filter={f.key}
                          onClick={() => dispatch({ type: 'SET_FIELD', field: 'filter', value: f.key })}
                          className={[
                            'rounded-full px-3 py-1.5 text-[12px] font-semibold transition',
                            state.filter === f.key ? 'bg-rose-600 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
                          ].join(' ')}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      <Sparkles className="h-3 w-3" aria-hidden="true" /> Effects
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {STORY_EFFECTS.map((e) => (
                        <button
                          key={e.key}
                          type="button"
                          data-testid="story-effect"
                          onClick={() => dispatch({ type: 'SET_FIELD', field: 'effect', value: e.key })}
                          className={[
                            'rounded-full px-3 py-1.5 text-[12px] font-semibold transition',
                            state.effect === e.key ? 'bg-rose-600 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
                          ].join(' ')}
                        >
                          {e.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'stickers' && (
                <>
                  <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3">
                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 transition focus-within:border-rose-600">
                      <AtSign className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                      <input
                        type="text"
                        value={tag}
                        onChange={(e) => setTag(e.target.value.replace(/^@+/, ''))}
                        data-testid="story-tag-input"
                        aria-label="Tag people"
                        placeholder="Tag people"
                        className="min-w-0 flex-1 bg-transparent text-[13px] text-slate-800 placeholder-slate-400 outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 transition focus-within:border-rose-600">
                      <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        data-testid="story-location-input"
                        aria-label="Add location"
                        placeholder="Add location"
                        className="min-w-0 flex-1 bg-transparent text-[13px] text-slate-800 placeholder-slate-400 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      <Smile className="h-3 w-3" aria-hidden="true" /> Stickers
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {STICKER_CHOICES.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          data-testid="story-sticker"
                          onClick={() => dispatch({ type: 'ADD_STICKER', emoji, x: 20 + (state.stickers.length * 17) % 60, y: 25 + (state.stickers.length * 23) % 50 })}
                          className="rounded-lg bg-slate-50 px-2 py-1 text-lg transition hover:bg-slate-100"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'audience' && (
                <>
                  <div>
                    <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">Who can see this?</p>
                    <div className="flex flex-wrap gap-1.5">
                      {STORY_AUDIENCES.map((a) => {
                        const Icon = AUDIENCE_ICONS[a.key]
                        const on = state.audience === a.key
                        return (
                          <button
                            key={a.key}
                            type="button"
                            data-testid="story-audience"
                            data-audience={a.key}
                            onClick={() => dispatch({ type: 'SET_FIELD', field: 'audience', value: a.key })}
                            className={[
                              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold transition',
                              on ? 'border-rose-600 bg-rose-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50',
                            ].join(' ')}
                          >
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {a.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      Story lifetime{plan ? <span className="ml-1 font-semibold normal-case tracking-normal text-slate-500">up to {maxDurationDays} day(s)</span> : null}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {dayOptions.map((d) => (
                        <button
                          key={d}
                          type="button"
                          data-testid="story-lifetime"
                          onClick={() => dispatch({ type: 'SET_FIELD', field: 'durationDays', value: d })}
                          className={[
                            'rounded-full px-3 py-1 text-[12px] font-semibold transition',
                            state.durationDays === d ? 'bg-rose-600 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
                          ].join(' ')}
                        >
                          {d} day{d === 1 ? '' : 's'}
                        </button>
                      ))}
                      {maxDurationDays > 1 && !dayOptions.includes(maxDurationDays) && (
                        <button
                          type="button"
                          onClick={() => dispatch({ type: 'SET_FIELD', field: 'durationDays', value: maxDurationDays })}
                          className={[
                            'rounded-full px-3 py-1 text-[12px] font-semibold transition',
                            state.durationDays === maxDurationDays ? 'bg-rose-600 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
                          ].join(' ')}
                        >
                          {maxDurationDays} days
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">Clip length</p>
                    <div className="flex flex-wrap gap-1.5">
                      {STORY_DURATIONS.map((d) => (
                        <button
                          key={d}
                          type="button"
                          data-testid="story-duration"
                          onClick={() => dispatch({ type: 'SET_FIELD', field: 'duration', value: d })}
                          className={[
                            'rounded-full px-3 py-1 text-[12px] font-semibold transition',
                            state.duration === d ? 'bg-rose-600 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
                          ].join(' ')}
                        >
                          {d}s
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">Caption</p>
                    <input
                      type="text"
                      data-testid="story-caption"
                      value={state.caption}
                      onChange={(e) => dispatch({ type: 'SET_FIELD', field: 'caption', value: e.target.value })}
                      placeholder="Add a short caption"
                      maxLength={120}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-800 placeholder-slate-400 outline-none transition focus:border-rose-600"
                    />
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3 sm:px-6">
          <button
            type="button"
            data-testid="story-discard"
            onClick={() => {
              dispatch({ type: 'RESET' })
              onClose?.()
            }}
            className="rounded-full px-4 py-2 text-[13px] font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            Cancel
          </button>
          <button
            type="button"
            data-testid="story-share"
            onClick={share}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#E11D2E] to-[#B71C2C] px-5 py-2 text-[13px] font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
          >
            <Check className="h-4 w-4" aria-hidden="true" /> {busy ? 'Sharing…' : 'Share to Story'}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  )
}
