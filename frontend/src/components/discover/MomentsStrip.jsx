import { Suspense, lazy, useMemo, useRef, useState } from 'react'
import { ArrowRight, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { discoverCopy, fill } from '../../content/discoverCopy'
import { resolveMediaUrl } from '../../config/images'
import { markSeen, readSeen } from '../../utils/storySeen'
import Avatar from '../ui/Avatar'

// The full-screen viewer is heavy and only needed on demand, so it ships in its
// own chunk and is pulled in the moment a ring is tapped.
const MomentViewer = lazy(() => import('./MomentViewer'))

const RING_CORE = 56

const sectionClass =
  'bg-white rounded-2xl border border-slate-200/80 shadow-md p-6 mb-6'

/**
 * C2 — the horizontal story rail: Add Story first, then one ring per member who
 * shared a moment. Unseen rings carry the pink-to-purple gradient, seen rings
 * are grey. Tapping opens the lazy full-screen viewer.
 *
 * The feed is defensive: `groups` may arrive as null from a partial response,
 * so it always resolves to an array and the section renders an honest one-line
 * empty state (or an ErrorState with Retry) rather than throwing.
 */
export default function MomentsStrip({
  groups,
  loading = false,
  onAddStory,
  onOpenStory,
}) {
  const copy = discoverCopy.sections.stories
  const [seenIds, setSeenIds] = useState(() => readSeen())
  const [viewerIndex, setViewerIndex] = useState(null)
  const triggerRef = useRef(null)

  const list = useMemo(() => {
    const safeGroups = Array.isArray(groups) ? groups : []
    if (viewerIndex !== null) return safeGroups

    return safeGroups
      .map((group, index) => ({
        group: {
          ...group,
          seen: Boolean(group?.seen || seenIds.includes(String(group?.userId ?? ''))),
        },
        index,
      }))
      .sort((a, b) => {
        const rank = (group) => (group.isOwn ? 0 : group.seen ? 2 : 1)
        return rank(a.group) - rank(b.group) || a.index - b.index
      })
      .map(({ group }) => group)
  }, [groups, seenIds, viewerIndex])
  const seenOf = (group) => group.seen || seenIds.includes(String(group.userId))

  const handleSeen = (userId) => setSeenIds(markSeen(userId))
  const openStory = (index) => {
    if (onOpenStory) {
      onOpenStory(index)
      return
    }
    setViewerIndex(index)
  }

  const addRing = (
    <button
      type="button"
      onClick={onAddStory}
      data-testid="story-add-ring"
      aria-label={copy.addAria || copy.add}
      className="group flex shrink-0 snap-start flex-col items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2 rounded-full"
    >
      <span className="relative flex h-[64px] w-[64px] items-center justify-center rounded-full">
        <span className="flex h-full w-full items-center justify-center rounded-full bg-slate-100 border-2 border-slate-200">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-600 text-white">
            <Plus className="h-4 w-4" aria-hidden="true" />
          </span>
        </span>
      </span>
      <span className="w-16 truncate text-center text-xs font-medium text-slate-700">
        Your Story
      </span>
    </button>
  )

  let body
  if (loading) {
    body = (
      <div className="flex items-center gap-3 overflow-x-auto pb-1 snap-x snap-mandatory" role="status" aria-label={copy.loading}>
        {addRing}
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex shrink-0 snap-start flex-col items-center gap-1.5">
            <div className="h-16 w-16 animate-pulse rounded-full bg-slate-200" />
            <div className="h-3 w-12 animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>
    )
  } else {
    body = (
      <div className="flex items-center gap-2.5 overflow-x-auto snap-x scrollbar-none pb-2 px-1 py-1">
        {addRing}
        {list.length === 0 ? (
          <p className="flex items-center pl-1 text-sm font-medium text-slate-500">
            {copy.empty}
          </p>
        ) : (
          list.map((group, index) => {
            const seen = seenOf(group)
            const name = group.name || 'Member'
            return (
              <button
                key={group.userId || index}
                type="button"
                data-testid="story-ring"
                data-seen={seen ? 'true' : 'false'}
                onClick={(event) => { triggerRef.current = event.currentTarget; openStory(index) }}
                aria-label={fill(copy.open, { name })}
                className="group flex shrink-0 snap-start flex-col items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2"
              >
                <span
                  className={`relative flex h-[56px] w-[56px] items-center justify-center rounded-full p-[3px] transition ${
                    seen
                      ? 'border-2 border-slate-300 bg-transparent'
                      : 'bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 p-[2px] border-transparent'
                  }`}
                >
                  <span className="flex h-full w-full items-center justify-center rounded-full bg-white p-[2px] ring-1 ring-slate-200">
                    <Avatar
                      name={name}
                      src={resolveMediaUrl(group.avatarUrl)}
                      size={RING_CORE}
                    />
                  </span>
                  {!seen && (
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-white ring-2 ring-white text-[8px] font-bold" aria-hidden="true" />
                  )}
                </span>
                <span className="w-16 truncate text-center text-xs font-medium text-slate-600">
                  {name}
                </span>
              </button>
            )
          })
        )}
      </div>
    )
  }

  return (
    <section aria-label={copy.title} className={sectionClass}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
            {copy.title}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {copy.subtitle}
          </p>
        </div>
        <Link
          to="/moments"
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2"
        >
          {copy.viewAll} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-4">{body}</div>

      {viewerIndex !== null && list.length > 0 && (
        <Suspense fallback={null}>
          <MomentViewer
            groups={list}
            startIndex={viewerIndex}
            onSeen={handleSeen}
            onClose={() => setViewerIndex(null)}
            returnFocusRef={triggerRef}
          />
        </Suspense>
      )}
    </section>
  )
}
