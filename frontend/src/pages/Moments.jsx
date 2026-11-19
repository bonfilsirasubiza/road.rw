import { Suspense, lazy, useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../api/client'
import { autoImageFor } from '../utils/autoImage'
import { resolveMediaUrl } from '../config/images'
import useRequireAuthRedirect from '../hooks/useRequireAuthRedirect'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'
import { useStories } from '../hooks/useDiscover'
import { fill, momentsCopy } from '../content/momentsCopy'
import { getMomentFeed, normalizeMoment } from '../services/momentsApi'
import MomentsFeed from '../components/moments/MomentsFeed'
import StoryCreator from '../components/stories/StoryCreator'
import { markSeen, readSeen } from '../utils/storySeen'
import { toggleMomentReactionOptimistically } from '../utils/momentsFeed'
import { useToast } from '../context/ToastContext'
import useFocusTrap from '../components/shell/useFocusTrap'
import {
  clearPendingReaction,
  peekPendingReaction,
  rememberPendingReaction,
} from '../utils/pendingReaction'
import {
  Camera,
  Heart,
  MessageCircle,
  Trash2,
  ShieldAlert,
  X,
  Send,
  Plus,
  UserRound,
  UserPlus,
  Type,
  Music2,
  Video,
  ChevronRight,
} from 'lucide-react'

const EMOJIS = ['❤️', '😂', '👍', '🎉', '😍', '🔥']
const MomentViewer = lazy(() => import('../components/discover/MomentViewer'))

export function MomentsStepOneIntro({ count, firstName, profileImage, onCreate }) {
  const name = firstName || momentsCopy.fallbackFirstName

  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-portal-surface p-5 shadow-portal-sm ring-1 ring-portal-line dark:bg-portal-surface-dark sm:p-7">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <span className="inline-flex items-center rounded-full bg-portal-accent/10 px-3 py-1 text-xs font-bold text-portal-accent ring-1 ring-portal-accent/20">
              {momentsCopy.label}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-portal-structure dark:text-slate-100 sm:text-3xl">
              {momentsCopy.headlineLead}{' '}
              <span className="text-portal-accent">{momentsCopy.headlineAccent}</span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-portal-structure-500 dark:text-portal-structure-300 sm:text-base">
              {momentsCopy.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onCreate}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-portal-accent px-5 py-2.5 text-sm font-bold text-white transition hover:bg-portal-accent/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {momentsCopy.newMoment}
          </button>
        </div>
        {Number.isFinite(count) && count >= 0 && (
          <p className="mt-5 border-t border-portal-line pt-4 text-[11px] font-extrabold uppercase tracking-[0.14em] text-portal-structure-400 dark:border-portal-line-dark dark:text-portal-structure-300">
            {fill(momentsCopy.communityCount, { n: count })}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-4 rounded-2xl bg-portal-surface p-4 shadow-portal-sm ring-1 ring-portal-line dark:bg-portal-surface-dark sm:flex-row sm:items-center sm:p-5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar name={name} src={profileImage} size="md" />
          <button
            type="button"
            onClick={onCreate}
            className="min-h-11 min-w-0 flex-1 rounded-xl bg-portal-surface-muted px-4 py-3 text-left text-sm font-medium text-portal-structure-500 transition hover:bg-portal-surface-muted-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2 dark:bg-portal-surface-muted-dark dark:text-portal-structure-300"
          >
            {fill(momentsCopy.sharePrompt, { firstName: name })}
          </button>
        </div>
        <div className="flex gap-2 sm:shrink-0">
          <button
            type="button"
            onClick={onCreate}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-portal-accent transition hover:bg-portal-accent/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2 sm:flex-none"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            {momentsCopy.photo}
          </button>
          <button
            type="button"
            onClick={onCreate}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-info-500 transition hover:bg-info-500/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-info-500 focus-visible:ring-offset-2 sm:flex-none"
          >
            <Video className="h-4 w-4" aria-hidden="true" />
            {momentsCopy.video}
          </button>
        </div>
      </section>
    </div>
  )
}

export function LegacyMomentsHero({ count, onCreate }) {
  return (
    <div className="relative overflow-hidden bg-[#FFFFFF]">
      <div className="relative mx-auto max-w-3xl px-4 pb-4 pt-6 sm:px-6 sm:pt-7">
        <div className="flex flex-col items-center text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary ring-1 ring-primary/15">
            <Camera className="h-3 w-3" aria-hidden="true" /> {momentsCopy.label}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {momentsCopy.headlineLead}{' '}
            <span className="bg-accent-gradient bg-clip-text text-transparent">
              {momentsCopy.headlineAccent}
            </span>
          </h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500 sm:text-base">
            {momentsCopy.subtitle}
          </p>
          <button
            type="button"
            onClick={onCreate}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-accent-gradient px-5 py-2 text-xs font-semibold text-white shadow-lg shadow-primary/25 transition hover:shadow-primary/40 sm:text-sm"
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> {momentsCopy.newMoment}
          </button>
          {Number.isFinite(count) && count > 0 && (
            <p className="mt-4 text-[11px] font-bold uppercase tracking-widest text-slate-400">
              {fill(momentsCopy.communityCount, { n: count })}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export default function Moments() {
  const { user } = useAuth()
  const toast = useToast()
  const { data: stories } = useStories(user?.id ? { currentUserId: user.id } : undefined)
  const [moments, setMoments] = useState([])
  const [loading, setLoading] = useState(true)
  const [momentsError, setMomentsError] = useState(false)
  const [composerType, setComposerType] = useState(null)
  const [expanded, setExpanded] = useState({})
  const [reactOpen, setReactOpen] = useState(null)
  const [commentText, setCommentText] = useState({})
  const [introMoment, setIntroMoment] = useState(null)
  const introDialogRef = useRef(null)
  const [introMsg, setIntroMsg] = useState('')
  const [sendingIntro, setSendingIntro] = useState(false)
  const [msg, setMsg] = useState('')
  const [storyViewerIndex, setStoryViewerIndex] = useState(null)
  const [seenStoryIds, setSeenStoryIds] = useState(() => readSeen())
  const [visibleLimit, setVisibleLimit] = useState(3)
  const [searchParams, setSearchParams] = useSearchParams()
  const redirectToAuth = useRequireAuthRedirect()
  useFocusTrap(introDialogRef, Boolean(introMoment))
  const reactingMomentIds = useRef(new Set())

  useEffect(() => {
    if (!introMoment) return undefined
    const closeOnEscape = (event) => {
      if (event.key === 'Escape' && !sendingIntro) setIntroMoment(null)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [introMoment, sendingIntro])

  // A reaction/comment notification deep-links to one specific moment.
  const highlightId = searchParams.get('moment')

  const clearHighlight = useCallback(() => {
    if (searchParams.get('moment')) {
      const next = {}
      searchParams.forEach((v, k) => { next[k] = v })
      delete next.moment
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const load = useCallback(async () => {
    setLoading(true)
    setMomentsError(false)
    try {
      const nextMoments = await getMomentFeed()
      setMoments(nextMoments)
    } catch {
      setMomentsError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  // Sort moments newest-first and slice to the visible limit for clean,
  // paginated rendering. Re-sorted whenever the feed or limit changes.
  const sortedMoments = useMemo(() => {
    if (!Array.isArray(moments)) return []
    return [...moments].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
  }, [moments])

  const displayedMoments = sortedMoments.slice(0, visibleLimit)
  const hasMore = visibleLimit < sortedMoments.length

  const showMore = () => setVisibleLimit((prev) => (prev + 3 < sortedMoments.length ? prev + 3 : sortedMoments.length))

  useEffect(() => { load() }, [load])

  // Expand the linked moment and scroll it into view once its row exists.
  useEffect(() => {
    if (!highlightId) return
    const target = String(highlightId)
    setExpanded((prev) => (prev[target] ? prev : { ...prev, [target]: true }))
    const el = document.getElementById(`moment-${highlightId}`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [highlightId, moments])

  // Drop the query param once we know the moment is not visible to this user,
  // so the URL does not claim a deep link that resolves to nothing.
  useEffect(() => {
    if (!highlightId || loading) return
    if (!moments.some((m) => String(m.id) === String(highlightId))) clearHighlight()
  }, [highlightId, moments, loading, clearHighlight])

  const openComposer = (type = 'photo') => setComposerType(type)
  const closeComposer = () => setComposerType(null)

  // A moment published through the shared StoryCreator lands at the top of the
  // feed immediately (optimistic), before the next feed refresh.
  const handlePublished = useCallback((story) => {
    if (!story) return
    const created = normalizeMoment({
      id: story.id,
      content: story.caption || story.text || '',
      imageUrl: story.mediaUrl || '',
      createdAt: story.createdAt,
      isMine: true,
      author: {
        id: user?.id,
        displayName: user?.displayName || user?.username || 'You',
        profileImage: user?.profileImage,
      },
    })
    setMoments((prev) => [created, ...prev])
  }, [user])

  const toggleReact = async (moment, emoji) => {
    const momentId = String(moment.id)
    if (reactingMomentIds.current.has(momentId)) return
    reactingMomentIds.current.add(momentId)
    try {
      await toggleMomentReactionOptimistically({
        moments,
        setMoments,
        momentId: moment.id,
        emoji,
        request: (nextReaction) => nextReaction
          ? api.post(`/moments/${moment.id}/react`, { emoji: nextReaction })
          : api.delete(`/moments/${moment.id}/react`),
      })
    } catch (e) {
      // A session can lapse while the feed is open. Treat that the same way the
      // public like button does: remember where the member was and send them
      // through auth, instead of dumping a raw backend string on the page.
      if (e.response?.status === 401) {
        rememberPendingReaction({ momentId: moment.id, emoji })
        redirectToAuth(`/moments?moment=${encodeURIComponent(moment.id)}`)
        return
      }
      toast?.error(e.response?.data?.message || momentsCopy.feed.actionError)
    } finally {
      reactingMomentIds.current.delete(momentId)
    }
  }

  // Replay a like that was attempted before the member signed in. Runs once the
  // deep-linked row is on screen, and only when they have not already reacted,
  // so it can never double-like or undo a reaction they made by hand.
  const replayApplied = useRef(false)
  useEffect(() => {
    if (replayApplied.current) return
    if (loading || !highlightId) return
    const target = moments.find((m) => String(m.id) === String(highlightId))
    if (!target) return // row not loaded yet; this effect re-runs when it is

    const pending = peekPendingReaction()
    if (!pending || String(pending.momentId) !== String(highlightId)) return

    // Cleared first: if the request fails the intent must not be replayed on
    // every subsequent re-render.
    replayApplied.current = true
    clearPendingReaction()
    if (target.myReaction === pending.emoji) return

    api.post(`/moments/${target.id}/react`, { emoji: pending.emoji })
      .then(load)
      .catch(() => setMsg('We could not save that like. Please try again.'))
  }, [moments, loading, highlightId, load])

  const submitComment = async (momentId) => {
    const text = (commentText[momentId] || '').slice(0, 280).trim()
    if (!text) return
    try {
      await api.post(`/moments/${momentId}/comments`, { comment: text })
      setCommentText((prev) => ({ ...prev, [momentId]: '' }))
      load()
    } catch (e) {
      toast?.error(e.response?.data?.message || momentsCopy.feed.actionError)
    }
  }

  const removeMoment = async (id) => {
    try {
      await api.delete(`/moments/${id}`)
      load()
    } catch (e) {
      toast?.error(e.response?.data?.message || momentsCopy.feed.actionError)
    }
  }

  const reportMoment = async (moment) => {
    try {
      await api.post('/safety/report/moment', {
        momentId: String(moment.id),
        reason: momentsCopy.feed.reportReason,
      })
      toast?.success(momentsCopy.feed.reportSent)
    } catch (e) {
      toast?.error(e.response?.data?.message || momentsCopy.feed.actionError)
    }
  }

  const blockMember = async (moment) => {
    try {
      await api.post('/safety/block', { userId: String(moment.author.id) })
      setMoments((current) => current.filter((item) => String(item.author.id) !== String(moment.author.id)))
      toast?.success(momentsCopy.feed.memberBlocked)
    } catch (e) {
      toast?.error(e.response?.data?.message || momentsCopy.feed.actionError)
    }
  }

  const openIntro = (moment) => {
    const name = moment.author?.displayName || ''
    const caption = (moment.content || '').trim().slice(0, 60)
    setIntroMsg(fill(momentsCopy.feed.introductionOpening, { name, caption }))
    setIntroMoment(moment)
  }

  const submitIntro = async () => {
    if (!introMsg.trim() || !introMoment?.author?.id) return
    setSendingIntro(true)
    setMsg('')
    try {
      await api.post('/introductions', {
        recipientId: introMoment.author.id,
        message: introMsg.trim(),
      })
      setMsg(fill(momentsCopy.feed.introductionSent, { name: introMoment.author.displayName }))
      setIntroMoment(null)
    } catch (e) {
      setMsg(e.response?.data?.message || momentsCopy.feed.introductionError)
    } finally {
      setSendingIntro(false)
    }
  }

  const fmt = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' · ' + (iso.slice(11, 16)) : '')

  return (
    <div className="px-cine-page">
      <section className="px-cine-section" data-px-reveal>
        <div
          data-testid="moment-composer"
          className="px-cine-card px-cine-card--pad"
        >
          <div className="flex items-center gap-4">
            <Avatar
              name={(user?.displayName || user?.username || '').trim().split(/\s+/)[0]}
              src={user?.profileImage ? resolveMediaUrl(user.profileImage) : ''}
              size="lg"
              className="border-2 border-rose-500/20 shadow-sm"
            />
            <button
              type="button"
              onClick={() => openComposer('photo')}
              className="min-h-11 min-w-0 flex-1 rounded-full border border-zinc-200 bg-zinc-50 px-4 py-3 text-left text-sm font-medium text-zinc-500 transition-all hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700"
            >
              What moment would you like to share today?
            </button>
          </div>
          <div
            className="mt-3 flex flex-wrap items-center gap-2 px-cine-tabs"
            role="group"
            aria-label={momentsCopy.composer.label}
          >
            {[
              { id: 'photo', label: momentsCopy.composer.photo, Icon: Camera },
              { id: 'video', label: momentsCopy.composer.video, Icon: Video },
              { id: 'text', label: momentsCopy.composer.text, Icon: Type },
              { id: 'audio', label: momentsCopy.composer.music, Icon: Music2 },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                data-testid={`moment-composer-${id}`}
                onClick={() => openComposer(id)}
                className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3.5 py-2 text-sm font-medium text-zinc-700 transition-all hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {msg && (
        <div className="px-cine-card px-cine-list-item mb-4 flex items-center justify-between rounded-xl bg-primary/5 px-4 py-3 text-sm text-primary ring-1 ring-primary/10" data-px-reveal role="status">
          <span>{msg}</span>
          <button type="button" onClick={() => setMsg('')} className="text-slate-400 hover:text-slate-600"><X className="h-4 w-4" /></button>
        </div>
      )}

      <section className="px-cine-section" data-px-reveal>
        <MomentsFeed
          moments={moments}
          loading={loading}
          error={momentsError}
          onRetry={load}
          onCreate={() => openComposer('photo')}
          stories={Array.isArray(stories) ? stories.map((story) => ({
            ...story,
            seen: Boolean(story.seen || seenStoryIds.includes(String(story.userId))),
          })) : []}
          onOpenStory={setStoryViewerIndex}
          onReact={toggleReact}
          onToggleComments={(id) => setExpanded((current) => ({ ...current, [id]: !current[id] }))}
          expandedComments={expanded}
          commentText={commentText}
          onCommentText={(id, value) => setCommentText((current) => ({ ...current, [id]: value.slice(0, 280) }))}
          onSubmitComment={submitComment}
          onSayHello={openIntro}
          onDelete={removeMoment}
          onReport={reportMoment}
          onBlock={blockMember}
        />
      </section>
      {storyViewerIndex !== null && Array.isArray(stories) && stories.length > 0 && (
        <Suspense fallback={null}>
          <MomentViewer
            groups={stories.map((story) => ({
              ...story,
              seen: Boolean(story.seen || seenStoryIds.includes(String(story.userId))),
            }))}
            startIndex={storyViewerIndex}
            onSeen={(userId) => setSeenStoryIds(markSeen(userId))}
            onClose={() => setStoryViewerIndex(null)}
          />
        </Suspense>
      )}

      {false && (loading ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
          <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
          <p className="text-sm text-slate-400">Loading moments...</p>
        </div>
      ) : moments.length === 0 ? (
        <div className="rounded-[2rem] bg-white py-16 text-center shadow-xl ring-1 ring-slate-100">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-white text-primary shadow-lg shadow-primary/30">
            <Camera className="h-8 w-8" />
          </div>
          <h3 className="mt-5 text-lg font-extrabold text-slate-900">No moments yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">Be the first to share a moment with the community.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {displayedMoments.map((m) => {
            const myReaction = m.myReaction
            const highlighted = String(m.id) === String(highlightId)
            return (
              <div
                key={m.id}
                id={`moment-${m.id}`}
                className={`overflow-hidden rounded-[1.5rem] bg-white shadow-md ${
                  highlighted ? 'ring-2 ring-primary' : 'ring-1 ring-slate-100'
                }`}
              >
                {(m.imageUrl || true) && (
                  <div className="h-56 w-full overflow-hidden bg-slate-100">
                    <img
                      src={m.imageUrl || autoImageFor({ id: m.id, category: 'SOCIAL_ACTIVITIES', title: m.content || m.title })}
                      className="h-full w-full object-cover"
                      alt=""
                      loading="lazy"
                      onError={(e) => { if (!m.imageUrl) e.currentTarget.style.opacity = '0' }}
                    />
                  </div>
                )}
                <div className="p-5">
                  {/* header */}
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        {m.author?.profileImage ? (
                          <img src={m.author.profileImage} className="h-11 w-11 rounded-full object-cover ring-2 ring-white shadow" alt="" />
                        ) : (
                          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400 ring-2 ring-white shadow" role="img" aria-label={`${m.author?.displayName || 'Profile'} photo not provided`}>
                            <UserRound className="h-6 w-6" strokeWidth={1.8} aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">{m.author?.displayName}</p>
                        <p className="text-xs text-slate-400">{fmt(m.createdAt)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {!m.isMine && (
                        <button onClick={() => openIntro(m)} title="Send an introduction"
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary ring-1 ring-primary/15 transition hover:bg-primary/5">
                          <UserPlus className="h-3.5 w-3.5" /> Say hi
                        </button>
                      )}
                      <Link to={`/safety?type=moment&id=${m.id}`} title="Report"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition hover:bg-red-50 hover:text-red-500">
                        <ShieldAlert className="h-4 w-4" />
                      </Link>
                      {m.isMine && (
                        <button onClick={() => removeMoment(m.id)} title="Delete"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition hover:bg-red-50 hover:text-red-500">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="mb-4 whitespace-pre-wrap text-sm text-slate-800">{m.content}</p>

                  {/* reactions */}
                  {m.reactionCount > 0 && (
                    <div className="mb-3 flex flex-wrap items-center gap-1.5">
                      {Object.entries(m.reactions || {}).map(([emoji, count]) => (
                        <span key={emoji} className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-100">
                          {emoji} {count}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* emoji actions */}
                  <div className="relative mb-4 flex flex-wrap items-center gap-2 border-y border-slate-100 py-2.5">
                    <button
                      onClick={() => setReactOpen(reactOpen === m.id ? null : m.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        myReaction
                          ? 'bg-primary/5 text-primary ring-1 ring-primary/20'
                          : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${myReaction ? 'fill-pink-500 text-primary' : ''}`} /> React
                    </button>
                    <button
                      onClick={() => setExpanded((prev) => ({ ...prev, [m.id]: !prev[m.id] }))}
                      className="inline-flex min-h-[32px] items-center gap-1.5 px-1 text-xs font-semibold text-primary transition hover:underline"
                    >
                      <MessageCircle className="h-4 w-4" /> Comments ({m.comments?.length || 0})
                    </button>

                    {reactOpen === m.id && (
                      <div
                        className="absolute left-0 top-full z-20 mt-1 flex flex-wrap items-center gap-1 rounded-2xl border border-slate-100 bg-white p-2.5 shadow-xl"
                        style={{ animation: 'rd-anim-scale-in .25s cubic-bezier(.22,1,.36,1) both' }}
                      >
                        {EMOJIS.map((e) => (
                          <button
                            key={e}
                            onClick={() => { toggleReact(m, e); setReactOpen(null) }}
                            title={`React with ${e}`}
                            className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl transition hover:scale-110 hover:bg-primary/5 ${
                              myReaction === e ? 'bg-primary/5 ring-2 ring-primary/20' : ''
                            }`}
                          >
                            {e}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* comments */}
                  {expanded[m.id] && (
                    <div className="space-y-2.5">
                      {(m.comments || []).map((c) => (
                        <div key={c.id} className="flex items-start gap-2.5">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400" role="img" aria-label={`${c.author?.displayName || 'Profile'} photo not provided`}>
                            {c.author?.profileImage ? <img src={c.author.profileImage} className="h-full w-full rounded-full object-cover" alt="" onError={(e) => { e.currentTarget.style.display = 'none' }} /> : <UserRound className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />}
                          </div>
                          <div className="rounded-2xl rounded-tl-sm bg-gradient-to-br from-rose-50/70 to-slate-50 px-3.5 py-2 ring-1 ring-rose-100/50">
                            <p className="text-xs font-bold text-slate-900">{c.author?.displayName}</p>
                            <p className="mt-0.5 text-sm text-slate-700">{c.comment}</p>
                          </div>
                        </div>
                      ))}
                      <div className="mt-2 flex gap-2">
                        <input
                          value={commentText[m.id] || ''}
                          onChange={(e) => setCommentText((prev) => ({ ...prev, [m.id]: e.target.value }))}
                          onKeyDown={(e) => { if (e.key === 'Enter') submitComment(m.id) }}
                          placeholder="Write a comment..."
                          className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                        <button
                          onClick={() => submitComment(m.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-accent-gradient px-4 py-2 text-sm font-semibold text-white shadow shadow-primary/25 transition hover:shadow-primary/40"
                        >
                          <Send className="h-4 w-4" /> Post
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
          {hasMore && (
            <button
              type="button"
              onClick={showMore}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent-gradient px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition hover:shadow-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <ChevronRight className="h-4 w-4" /> Show more stories
            </button>
          )}
          {!hasMore && sortedMoments.length > 0 && (
            <p className="text-center text-xs text-slate-400 dark:text-slate-500 mt-4">No more stories to load</p>
          )}
        </div>
      ))}

      {/* Send Introduction modal */}
      {introMoment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => !sendingIntro && setIntroMoment(null)}>
          <div ref={introDialogRef} role="dialog" aria-modal="true" aria-labelledby="moment-intro-title" tabIndex={-1} className="w-full max-w-lg overflow-hidden rounded-[1.75rem] bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="h-1.5 w-full bg-accent-gradient" />
            <div className="p-6 sm:p-7">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-primary shadow-lg shadow-primary/25">
                  <UserPlus className="h-5 w-5" />
                </span>
                <div>
                  <h3 id="moment-intro-title" className="text-lg font-extrabold text-slate-900">{momentsCopy.feed.introductionTitle}</h3>
                  <p className="text-sm text-slate-500">{fill(momentsCopy.feed.introductionTo, { name: introMoment.author?.displayName || '' })}</p>
                </div>
                <button onClick={() => !sendingIntro && setIntroMoment(null)} aria-label={momentsCopy.feed.closeDialog}
                  className="ml-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 p-2 text-slate-500 transition hover:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="px-6 pb-2 text-xs text-slate-500">{momentsCopy.feed.introductionUnavailable}</p>
              <textarea
                value={introMsg}
                onChange={(e) => setIntroMsg(e.target.value)}
                aria-label={momentsCopy.feed.introductionPlaceholder}
                placeholder={momentsCopy.feed.introductionPlaceholder}
                maxLength={500}
                rows={4}
                autoFocus
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-800 placeholder-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <p className="text-right text-xs text-slate-400">{fill(momentsCopy.feed.introductionCounter, { count: introMsg.length })}</p>
              <div className="mt-3 flex justify-end">
                <button onClick={submitIntro} disabled={sendingIntro || !introMsg.trim()}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition hover:shadow-primary/40 disabled:opacity-50">
                  {sendingIntro ? momentsCopy.feed.sendingIntroduction : momentsCopy.feed.sendIntroduction}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <StoryCreator
        open={composerType !== null}
        initialType={composerType || undefined}
        onClose={closeComposer}
        onPublished={handlePublished}
        currentUser={{ id: user?.id, displayName: user?.displayName || user?.username }}
      />
    </div>
  )
}