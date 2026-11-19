import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BadgeCheck, Bookmark, Camera, ChevronDown, ChevronUp, Heart, MessageCircle, MoreHorizontal, Plus, Send, ShieldAlert, Sparkles, Trash2, UserPlus, UserRoundX, X } from 'lucide-react'
import { momentsCopy, fill } from '../../content/momentsCopy'
import { resolveMediaUrl } from '../../config/images'
import { autoImageFor } from '../../utils/autoImage'
import relativeTime from '../../utils/relativeTime'
import { filterMoments, momentFilters, readMomentFilter, readSavedMoments, writeMomentFilter, writeSavedMoments } from '../../utils/momentsFeed'
import useFocusTrap from '../shell/useFocusTrap'
import useFocusReturn from '../shell/useFocusReturn'
import Avatar from '../ui/Avatar'

const EMOJIS = ['❤️', '😂', '👍', '🎉', '😍', '🔥']
const PAGE_SIZE = 10

function SkeletonCards() {
  return (
    <div className="space-y-4" role="status" aria-label={momentsCopy.feed.loading}>
      {[0, 1, 2].map((card) => (
        <div key={card} data-px-reveal className="px-cine-card animate-pulse overflow-hidden rounded-[20px] bg-portal-surface shadow-portal-sm ring-1 ring-portal-line dark:bg-portal-surface-dark">
          <div className="flex items-center gap-3 p-4">
            <div className="h-11 w-11 rounded-full bg-portal-surface-muted dark:bg-portal-surface-muted-dark" />
            <div className="space-y-2">
              <div className="h-3 w-28 rounded bg-portal-surface-muted dark:bg-portal-surface-muted-dark" />
              <div className="h-3 w-40 rounded bg-portal-surface-muted dark:bg-portal-surface-muted-dark" />
            </div>
          </div>
          <div className="aspect-video bg-portal-surface-muted dark:bg-portal-surface-muted-dark" />
          <div className="space-y-3 p-4">
            <div className="h-3 w-4/5 rounded bg-portal-surface-muted dark:bg-portal-surface-muted-dark" />
            <div className="h-3 w-2/3 rounded bg-portal-surface-muted dark:bg-portal-surface-muted-dark" />
          </div>
        </div>
      ))}
    </div>
  )
}

function MomentCard({
  moment,
  story,
  onOpenStory,
  onReact,
  onToggleComments,
  commentsOpen,
  commentText,
  onCommentText,
  onSubmitComment,
  onSayHello,
  onDelete,
  onReport,
  onBlock,
  saved,
  onToggleSaved,
  onHide,
  expanded,
  onToggleExpanded,
}) {
  const [imageFailed, setImageFailed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef(null)
  useFocusReturn(menuOpen, menuButtonRef)
  const [reactionsOpen, setReactionsOpen] = useState(false)
  const [canExpandCaption, setCanExpandCaption] = useState(false)
  const captionRef = useRef(null)
  const name = moment.author.displayName
  const createdTime = moment.createdAt ? relativeTime(moment.createdAt) : ''
  const location = [moment.author.city, moment.author.country].filter(Boolean).join(', ')
  const meta = [location, createdTime].filter(Boolean).join(' · ')
  const imageUrl = resolveMediaUrl(moment.imageUrl) || autoImageFor({ id: moment.id, category: 'SOCIAL_ACTIVITIES', title: moment.content })
  const heartCount = Number(moment.reactions['❤️']) || 0
  const reactionCount = moment.reactionCount
  const commentCount = moment.comments.length
  const heartSelected = moment.myReaction === '❤️'
  const hasStory = Boolean(story)

  useEffect(() => {
    const element = captionRef.current
    if (!element || expanded) return undefined
    const measure = () => setCanExpandCaption(element.scrollHeight > element.clientHeight + 1)
    measure()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [moment.content, expanded])

  return (
    <article
      id={`moment-${moment.id}`}
      data-testid="moment-card"
      data-px-reveal
      className="px-cine-card overflow-hidden rounded-[20px] bg-portal-surface shadow-portal-sm ring-1 ring-portal-line dark:bg-portal-surface-dark dark:ring-portal-line-dark"
    >
      <header className="flex min-w-0 items-center gap-3 p-4">
        {hasStory ? (
          <button
            type="button"
            onClick={onOpenStory}
            aria-label={fill(momentsCopy.feed.openStory, { name })}
            className={`flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full p-[3px] focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2 ${
              story.seen ? 'bg-portal-structure-300' : 'bg-gradient-to-tr from-portal-accent to-info-500'
            }`}
          >
            <Avatar name={name} src={resolveMediaUrl(moment.author.profileImage)} size={44} className="border-2 border-portal-surface dark:border-portal-surface-dark" />
          </button>
        ) : (
          <Avatar name={name} src={resolveMediaUrl(moment.author.profileImage)} size={44} />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <p className="truncate text-sm font-extrabold text-portal-structure dark:text-slate-100">{name}</p>
            {moment.author.verified && (
              <span className="inline-flex shrink-0 items-center gap-1 text-info-500" aria-label={momentsCopy.feed.verified} title={momentsCopy.feed.verified}>
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">{momentsCopy.feed.verified}</span>
              </span>
            )}
          </div>
          {meta && <p className="truncate text-xs text-portal-structure-400 dark:text-portal-structure-300">{meta}</p>}
        </div>
        <div className="relative shrink-0">
          <button
            type="button"
            ref={menuButtonRef}
            aria-label={momentsCopy.feed.moreActions}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((value) => !value)}
            className="flex h-11 w-11 items-center justify-center rounded-full text-portal-structure-500 hover:bg-portal-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2 dark:text-portal-structure-300 dark:hover:bg-portal-surface-muted-dark"
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-full z-20 mt-1 min-w-44 rounded-xl bg-portal-surface p-1 shadow-portal-md ring-1 ring-portal-line dark:bg-portal-surface-dark dark:ring-portal-line-dark">
              <button
                type="button"
                onClick={() => { setMenuOpen(false); onToggleSaved(moment.id) }}
                className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-portal-structure-600 hover:bg-portal-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent dark:text-portal-structure-300 dark:hover:bg-portal-surface-muted-dark"
              >
                <Bookmark className={`h-4 w-4 ${saved ? 'fill-current text-portal-accent' : ''}`} aria-hidden="true" />
                {saved ? momentsCopy.feed.unsave : momentsCopy.feed.save}
              </button>
              {moment.isMine ? (
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); onDelete(moment, menuButtonRef) }}
                  className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-portal-error hover:bg-portal-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent dark:hover:bg-portal-surface-muted-dark"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" /> {momentsCopy.feed.delete}
                </button>
              ) : (
                <button type="button" onClick={() => { setMenuOpen(false); onReport(moment, menuButtonRef) }}
                  className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-portal-structure-600 hover:bg-portal-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent dark:text-portal-structure-300 dark:hover:bg-portal-surface-muted-dark">
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" /> {momentsCopy.feed.report}
                </button>
              )}
              {!moment.isMine && (
                <>
                  <button type="button" onClick={() => { setMenuOpen(false); onBlock(moment, menuButtonRef) }}
                    className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-portal-structure-600 hover:bg-portal-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent dark:text-portal-structure-300 dark:hover:bg-portal-surface-muted-dark">
                    <UserRoundX className="h-4 w-4" aria-hidden="true" /> {momentsCopy.feed.block}
                  </button>
                  <button type="button" onClick={() => { setMenuOpen(false); onHide(moment.id) }}
                    className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-portal-structure-600 hover:bg-portal-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent dark:text-portal-structure-300 dark:hover:bg-portal-surface-muted-dark">
                    <X className="h-4 w-4" aria-hidden="true" /> {momentsCopy.feed.hide}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      <div className="relative aspect-video w-full overflow-hidden bg-portal-surface-muted dark:bg-portal-surface-muted-dark">
        {imageUrl && !imageFailed ? (
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-portal-structure-400 dark:text-portal-structure-300">
            {imageFailed ? (
              <Avatar name={name} size={64} />
            ) : (
              <Camera className="h-8 w-8" aria-hidden="true" />
            )}
            <span className="text-sm font-medium">
              {imageFailed ? fill(momentsCopy.feed.noPhoto, { name }) : momentsCopy.feed.noMedia}
            </span>
          </div>
        )}
      </div>

      <div className="p-4">
        {moment.content && (
          <p ref={captionRef} className={`whitespace-pre-wrap text-sm leading-relaxed text-portal-structure-600 dark:text-slate-200 ${expanded ? '' : 'line-clamp-3'}`}>
            {moment.content}
          </p>
        )}
        {(canExpandCaption || expanded) && (
          <button
            type="button"
            onClick={onToggleExpanded}
            className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-portal-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent"
          >
            {expanded ? momentsCopy.feed.less : momentsCopy.feed.more}
            {expanded ? <ChevronUp className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
          </button>
        )}

        {reactionCount > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5" aria-label={fill(momentsCopy.feed.reactionCount, { count: reactionCount })}>
            {Object.entries(moment.reactions).filter(([, count]) => count > 0).map(([emoji, count]) => (
              <span key={emoji} className="rounded-full bg-portal-surface-muted px-2.5 py-1 text-xs text-portal-structure-600 dark:bg-portal-surface-muted-dark dark:text-portal-structure-300">
                {emoji} {count}
              </span>
            ))}
          </div>
        )}

        <footer className="mt-3 flex flex-wrap items-center gap-2 border-t border-portal-line pt-3 dark:border-portal-line-dark">
          <button
            type="button"
            aria-label={heartSelected ? momentsCopy.feed.unlike : momentsCopy.feed.like}
            aria-pressed={heartSelected}
            onClick={() => onReact(moment, '❤️')}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2 ${
              heartSelected ? 'bg-portal-accent/10 text-portal-accent' : 'text-portal-structure-600 hover:bg-portal-surface-muted dark:text-portal-structure-300 dark:hover:bg-portal-surface-muted-dark'
            }`}
          >
            <Heart className={`h-5 w-5 ${heartSelected ? 'fill-current' : ''}`} aria-hidden="true" />
            {heartCount}
          </button>
          <button
            type="button"
            aria-label={saved ? momentsCopy.feed.unsave : momentsCopy.feed.save}
            aria-pressed={saved}
            onClick={() => onToggleSaved(moment.id)}
            className={`inline-flex min-h-11 items-center justify-center rounded-full px-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent ${
              saved ? 'text-portal-accent' : 'text-portal-structure-500 hover:bg-portal-surface-muted dark:text-portal-structure-300 dark:hover:bg-portal-surface-muted-dark'
            }`}
          >
            <Bookmark className={`h-5 w-5 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={`${momentsCopy.feed.comments} (${commentCount})`}
            aria-expanded={commentsOpen}
            onClick={() => onToggleComments(moment.id)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-portal-structure-600 hover:bg-portal-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2 dark:text-portal-structure-300 dark:hover:bg-portal-surface-muted-dark"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            {commentCount}
          </button>
          <button
            type="button"
            aria-label={momentsCopy.feed.moreReactions}
            aria-expanded={reactionsOpen}
            onClick={() => setReactionsOpen((value) => !value)}
            className="inline-flex min-h-11 items-center justify-center rounded-full px-3 text-portal-structure-500 hover:bg-portal-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent dark:text-portal-structure-300 dark:hover:bg-portal-surface-muted-dark"
          >
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </button>
          {!moment.isMine && (
            <button
              type="button"
              onClick={() => onSayHello(moment)}
              className="ml-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-portal-accent px-4 text-sm font-bold text-white transition hover:bg-portal-accent/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              {momentsCopy.feed.sayHello}
            </button>
          )}

          {reactionsOpen && (
            <div className="flex w-full flex-wrap gap-1" role="group" aria-label={momentsCopy.feed.reactions}>
              {EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  aria-label={fill(momentsCopy.feed.reactWith, { emoji })}
                  aria-pressed={moment.myReaction === emoji}
                  onClick={() => { onReact(moment, emoji); setReactionsOpen(false) }}
                  className="flex h-11 w-11 items-center justify-center rounded-lg text-xl hover:bg-portal-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent dark:hover:bg-portal-surface-muted-dark"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </footer>

        {commentsOpen && (
          <div className="mt-3 space-y-3">
            {moment.comments.map((comment) => (
              <div key={comment.id} className="flex items-start gap-2.5">
                <Avatar name={comment.author.displayName} src={resolveMediaUrl(comment.author.profileImage)} size={32} />
                <p className="min-w-0 flex-1 rounded-xl bg-portal-surface-muted px-3 py-2 text-sm text-portal-structure-600 dark:bg-portal-surface-muted-dark dark:text-portal-structure-300">
                  <span className="mr-1 font-bold">{comment.author.displayName}</span>{comment.comment}
                </p>
              </div>
            ))}
            <form
              className="flex gap-2"
              onSubmit={(event) => { event.preventDefault(); onSubmitComment(moment.id) }}
            >
              <input
                value={commentText}
                onChange={(event) => onCommentText(moment.id, event.target.value.slice(0, 280))}
                maxLength={280}
                placeholder={momentsCopy.feed.addComment}
                aria-label={momentsCopy.feed.addComment}
                className="min-h-11 min-w-0 flex-1 rounded-xl border border-portal-line bg-portal-surface px-3 text-sm text-portal-structure focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent dark:border-portal-line-dark dark:bg-portal-surface-dark dark:text-slate-100"
              />
              <span className="self-center text-xs text-portal-structure-400" aria-live="polite">
                {fill(momentsCopy.feed.commentCounter, { count: commentText.length })}
              </span>
              <button
                type="submit"
                disabled={!commentText.trim()}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-portal-accent px-4 text-sm font-bold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2 disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {momentsCopy.feed.postComment}
              </button>
            </form>
          </div>
        )}
      </div>
    </article>
  )
}

function MomentActionDialog({ action, onClose, onConfirm }) {
  const dialogRef = useRef(null)
  const [busy, setBusy] = useState(false)
  useFocusTrap(dialogRef, Boolean(action), action?.trigger)

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [busy, onClose])

  if (!action) return null
  const title = action.type === 'delete'
    ? momentsCopy.feed.deleteTitle
    : action.type === 'report'
      ? momentsCopy.feed.reportTitle
      : momentsCopy.feed.blockTitle
  const description = action.type === 'delete'
    ? momentsCopy.feed.deleteDescription
    : action.type === 'report'
      ? momentsCopy.feed.reportDescription
      : momentsCopy.feed.blockDescription
  const confirmLabel = action.type === 'delete'
    ? momentsCopy.feed.confirmDelete
    : action.type === 'report'
      ? momentsCopy.feed.confirmReport
      : momentsCopy.feed.confirmBlock

  const confirm = async () => {
    setBusy(true)
    try {
      await onConfirm(action)
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}
    >
      <section
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="moment-action-title"
        aria-describedby="moment-action-description"
        tabIndex={-1}
        className="px-cine-card px-cine-card--pad w-full max-w-md rounded-2xl bg-portal-surface p-5 shadow-portal-lg ring-1 ring-portal-line dark:bg-portal-surface-dark dark:ring-portal-line-dark"
      >
        <h2 id="moment-action-title" className="text-lg font-extrabold text-portal-structure dark:text-slate-100">{title}</h2>
        <p id="moment-action-description" className="mt-2 text-sm leading-relaxed text-portal-structure-500 dark:text-portal-structure-300">{description}</p>
        {action.type === 'report' && (
          <p className="mt-4 rounded-xl bg-portal-surface-muted p-3 text-sm text-portal-structure-600 dark:bg-portal-surface-muted-dark dark:text-portal-structure-300">
            {momentsCopy.feed.reportReason}
          </p>
        )}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" disabled={busy} onClick={onClose} className="min-h-11 rounded-full px-4 text-sm font-bold text-portal-structure-600 hover:bg-portal-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent dark:text-portal-structure-300 dark:hover:bg-portal-surface-muted-dark">
            {momentsCopy.feed.cancel}
          </button>
          <button type="button" disabled={busy} onClick={confirm} className="min-h-11 rounded-full bg-portal-accent px-4 text-sm font-bold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2 disabled:opacity-60">
            {confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}

export default function MomentsFeed({
  moments,
  loading,
  error,
  onRetry,
  onCreate,
  stories = [],
  onOpenStory,
  onReact,
  onToggleComments,
  expandedComments,
  commentText,
  onCommentText,
  onSubmitComment,
  onSayHello,
  onDelete,
  onReport,
  onBlock,
}) {
  const [filter, setFilter] = useState(readMomentFilter)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [expandedCaptions, setExpandedCaptions] = useState({})
  const [savedIds, setSavedIds] = useState(readSavedMoments)
  const [hiddenIds, setHiddenIds] = useState([])
  const [hiddenMomentId, setHiddenMomentId] = useState(null)
  const [action, setAction] = useState(null)
  const undoTimer = useRef(null)
  const filtered = useMemo(
    () => filterMoments(moments, filter, Date.now(), savedIds).filter((moment) => !hiddenIds.includes(String(moment.id))),
    [moments, filter, savedIds, hiddenIds],
  )

  useEffect(() => () => window.clearTimeout(undoTimer.current), [])

  const visible = filtered.slice(0, visibleCount)
  const selectFilter = useCallback((next) => {
    setFilter(next)
    setVisibleCount(PAGE_SIZE)
    writeMomentFilter(next)
  }, [])

  const toggleSaved = useCallback((id) => {
    setSavedIds((current) => {
      const key = String(id)
      const next = current.includes(key) ? current.filter((savedId) => savedId !== key) : [...current, key]
      writeSavedMoments(next)
      return next
    })
  }, [])

  const hideMoment = useCallback((id) => {
    const key = String(id)
    setHiddenIds((current) => current.includes(key) ? current : [...current, key])
    setHiddenMomentId(key)
    window.clearTimeout(undoTimer.current)
    undoTimer.current = window.setTimeout(() => setHiddenMomentId(null), 5000)
  }, [])

  const undoHide = useCallback(() => {
    if (!hiddenMomentId) return
    setHiddenIds((current) => current.filter((id) => id !== hiddenMomentId))
    setHiddenMomentId(null)
    window.clearTimeout(undoTimer.current)
  }, [hiddenMomentId])

  const confirmAction = async (pending) => {
    if (pending.type === 'delete') await onDelete(pending.moment.id)
    if (pending.type === 'report') await onReport(pending.moment)
    if (pending.type === 'block') await onBlock(pending.moment)
  }

  const closeActionDialog = () => {
    setAction(null)
  }
  const actionDialog = (
    <MomentActionDialog action={action} onClose={closeActionDialog} onConfirm={confirmAction} />
  )

  const hiddenToast = hiddenMomentId && (
    <div className="fixed bottom-4 left-1/2 z-40 flex min-h-12 -translate-x-1/2 items-center gap-4 rounded-xl bg-portal-structure px-4 py-2 text-sm font-semibold text-white shadow-portal-lg" role="status">
      <span>{momentsCopy.feed.hidden}</span>
      <button type="button" onClick={undoHide} className="min-h-11 rounded-lg px-3 text-sm font-extrabold text-portal-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
        {momentsCopy.feed.undoHide}
      </button>
    </div>
  )

  const filterChips = (
    <div className="px-cine-tabs flex gap-2 overflow-x-auto pb-1" role="group" aria-label={momentsCopy.filters.label}>
      {momentFilters.map(({ id, labelKey }) => (
        <button
          key={id}
          type="button"
          aria-pressed={filter === id}
          onClick={() => selectFilter(id)}
          className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2 ${
            filter === id
              ? 'bg-portal-accent text-white'
              : 'bg-portal-surface text-portal-structure-600 ring-1 ring-portal-line hover:bg-portal-surface-muted dark:bg-portal-surface-dark dark:text-portal-structure-300 dark:ring-portal-line-dark dark:hover:bg-portal-surface-muted-dark'
          }`}
        >
          {momentsCopy.filters[labelKey]}
        </button>
      ))}
    </div>
  )

  if (loading) return <section className="px-cine-section"><div className="mb-1">{filterChips}</div><SkeletonCards />{hiddenToast}{actionDialog}</section>

  if (error) {
    return (
      <section className="px-cine-section space-y-4">
        {filterChips}
        <div role="alert" data-px-reveal className="px-cine-card px-cine-empty rounded-[20px] bg-portal-surface p-8 text-center shadow-portal-sm ring-1 ring-portal-line dark:bg-portal-surface-dark dark:ring-portal-line-dark">
          <p className="text-sm text-portal-structure-600 dark:text-portal-structure-300">{momentsCopy.feed.loadError}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full bg-portal-accent px-5 text-sm font-bold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2"
          >
            {momentsCopy.feed.retry}
          </button>
        </div>
        {hiddenToast}
        {actionDialog}
      </section>
    )
  }

  if (filtered.length === 0) {
    const recentEmpty = filter === 'recent' && moments.length > 0
    return (
      <section className="px-cine-section space-y-4">
        {filterChips}
        <div data-px-reveal className="px-cine-card px-cine-empty rounded-[20px] bg-portal-surface px-6 py-12 text-center shadow-portal-sm ring-1 ring-portal-line dark:bg-portal-surface-dark dark:ring-portal-line-dark">
          <Camera className="mx-auto h-9 w-9 text-portal-accent" aria-hidden="true" />
          <p className="mt-4 text-lg font-extrabold text-portal-structure dark:text-slate-100">
            {recentEmpty ? momentsCopy.feed.noRecent : momentsCopy.feed.emptyTitle}
          </p>
          {!recentEmpty && <p className="mt-1 text-sm text-portal-structure-500 dark:text-portal-structure-300">{momentsCopy.feed.emptyAction}</p>}
          <button
            type="button"
            onClick={onCreate}
            className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-portal-accent px-5 text-sm font-bold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {momentsCopy.feed.newMoment}
          </button>
        </div>
        {hiddenToast}
        {actionDialog}
      </section>
    )
  }

  return (
    <section className="px-cine-section space-y-4">
      {filterChips}
      <div data-testid="moments-grid" className="px-cine-grid px-cine-grid--wide grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((moment) => {
          const story = stories.find((group) => String(group.userId) === String(moment.author.id))
          const storyIndex = story ? stories.indexOf(story) : -1
          return (
            <MomentCard
              key={moment.id}
              moment={moment}
              story={story}
              onOpenStory={() => onOpenStory(storyIndex)}
              onReact={onReact}
              onToggleComments={onToggleComments}
              commentsOpen={Boolean(expandedComments[moment.id])}
              commentText={commentText[moment.id] || ''}
              onCommentText={onCommentText}
              onSubmitComment={onSubmitComment}
              onSayHello={onSayHello}
              onDelete={(moment, trigger) => setAction({ type: 'delete', moment, trigger })}
              onReport={(moment, trigger) => setAction({ type: 'report', moment, trigger })}
              onBlock={(moment, trigger) => setAction({ type: 'block', moment, trigger })}
              onHide={hideMoment}
              saved={savedIds.includes(String(moment.id))}
              onToggleSaved={toggleSaved}
              expanded={Boolean(expandedCaptions[moment.id])}
              onToggleExpanded={() => setExpandedCaptions((current) => ({ ...current, [moment.id]: !current[moment.id] }))}
            />
          )
        })}
      </div>
      {visible.length < filtered.length && (
        <button
          type="button"
          onClick={() => setVisibleCount((current) => current + PAGE_SIZE)}
          className="flex min-h-11 w-full items-center justify-center rounded-xl bg-portal-surface text-sm font-bold text-portal-accent ring-1 ring-portal-line hover:bg-portal-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent dark:bg-portal-surface-dark dark:ring-portal-line-dark dark:hover:bg-portal-surface-muted-dark"
        >
          {momentsCopy.feed.showMore}
        </button>
      )}
      {hiddenToast}
      {actionDialog}
    </section>
  )
}
