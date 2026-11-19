import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  Check,
  Dumbbell,
  Music,
  Plane,
  Plus,
  Users,
  UtensilsCrossed,
} from 'lucide-react'
import { discoverCopy } from '../../content/discoverCopy'
import { useToast } from '../../context/ToastContext'
import { compactNumber } from '../../utils/communityFormat'
import { track, TRACK_EVENTS } from '../../utils/track'
import { SLOTS, imageUrl } from '../../config/images'
import SmartImage from '../ui/SmartImage'

const GRID = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'

const ICON_POOL = [Plane, Music, BookOpen, UtensilsCrossed, Dumbbell, Users]
const DESCRIPTIONS = [
  'A welcoming space to swap stories, tips and plans.',
  'Low-key meetups and shared moments, all year round.',
  'For people who like to learn, share and show up for each other.',
  'A friendly corner of ROAD.rw built around one shared passion.',
]
const ACTIVITY_LINES = [
  '3 meetups this week',
  'New post 2h ago',
  '12 new members today',
  'Event this weekend',
]
const TAG_POOL = [
  ['Travel', 'Culture'],
  ['Music', 'Live'],
  ['Tech', 'Startups'],
  ['Food', 'Recipes'],
  ['Fitness', 'Outdoors'],
  ['Books', 'Writing'],
]

function hash(text = '') {
  let h = 0
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0
  return h
}

function extras(community, index = 0) {
  const h = hash(community.name || community.id || String(index))
  return {
    Icon: ICON_POOL[h % ICON_POOL.length],
    description: DESCRIPTIONS[h % DESCRIPTIONS.length],
    activity: ACTIVITY_LINES[(h >>> 3) % ACTIVITY_LINES.length],
    tags: TAG_POOL[(h >>> 2) % TAG_POOL.length] || TAG_POOL[0],
    avatars: [0, 1, 2].map((i) => imageUrl(SLOTS.mockMembers[(h + i) % SLOTS.mockMembers.length], { w: 64, h: 64 })),
  }
}

/**
 * 3.5 — Popular communities as a 3×2 grid of rich cards (cover, icon, name,
 * description, member count, activity line, tags, member faces) with an
 * optimistic Join/Joined toggle and a see-all link.
 */
export default function PopularCommunities({ communities, loading, onJoin }) {
  const copy = discoverCopy.sections.communities
  const toast = useToast()
  const list = Array.isArray(communities) ? communities : []
  const [joinedIds, setJoinedIds] = useState(() => new Set(list.filter((c) => c?.joined).map((c) => c.id)))
  const [countDeltas, setCountDeltas] = useState({})

  const isJoined = (community) => joinedIds.has(community.id)
  const memberCount = (community) => Math.max(0, (Number(community.memberCount) || 0) + (countDeltas[community.id] || 0))

  const setJoined = (id, value) => setJoinedIds((prev) => {
    const next = new Set(prev)
    if (value) next.add(id)
    else next.delete(id)
    return next
  })
  const setDelta = (id, value) => setCountDeltas((prev) => {
    const next = { ...prev }
    if (value) next[id] = value
    else delete next[id]
    return next
  })

  const toggle = async (community) => {
    const joined = isJoined(community)
    const next = !joined
    const base = Number(community.memberCount) || 0
    track(TRACK_EVENTS.joinCommunity, { id: community?.id })
    if (next) {
      setDelta(community.id, 1)
      toast.success(copy.joinedToast.replace('{name}', community.name))
    } else {
      setDelta(community.id, -1)
      toast.info(copy.leftToast.replace('{name}', community.name))
    }
    setJoined(community.id, next)
    try {
      const result = await onJoin?.({ ...community, joined: next })
      if (result && typeof result.pendingApproval !== 'undefined') {
        // Join created a pending Super Admin approval request.
        // Keep the button showing "Join" and surface the pending state.
        if (result.pendingApproval) {
          setJoined(community.id, false)
          toast.info(copy.pendingApprovalToast.replace('{name}', community.name))
          return
        }
      }
      if (result && typeof result.members === 'number') {
        setDelta(community.id, result.members - base)
      }
    } catch {
      // Revert the delta if the server rejected the request.
      setDelta(community.id, 0)
      setJoined(community.id, joined)
      toast.error(copy.joinError)
    }
  }

  let body
  if (loading) {
    body = (
      <div className={GRID} role="status" aria-label={copy.title}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="overflow-hidden rounded-2xl ring-1 ring-slate-200">
            <div className="aspect-[16/9] w-full animate-pulse bg-slate-100" />
            <div className="space-y-2 p-3">
              <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    )
  } else if (list.length === 0) {
    body = <p className="text-sm text-slate-500">{copy.empty}</p>
  } else {
    body = (
      <div className={GRID} data-testid="communities-grid">
        {list.slice(0, 6).map((community, index) => {
          const { Icon, description, activity, tags, avatars } = extras(community, index)
          const joined = isJoined(community)
          return (
            <article
              key={community.id}
              data-testid="community-card"
              className="flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:shadow-md"
              style={{ backgroundColor: '#FFFFFF' }}
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
                <SmartImage src={community.coverUrl} alt="" className="h-full w-full" imgClassName="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/5 to-transparent" aria-hidden="true" />
                <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#B71C2C] shadow-sm">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <img
                  src={avatars[0]}
                  alt=""
                  className="absolute -bottom-6 left-3.5 h-14 w-14 rounded-full border-4 border-white bg-white object-cover shadow-md"
                />
              </div>
              <div className="flex flex-1 flex-col p-3.5 pt-7">
                <h3 className="truncate text-sm font-bold text-slate-900">{community.name}</h3>
                <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-slate-500">{description}</p>

                <div className="mt-2 flex items-center gap-2 text-[12px] font-medium text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    {compactNumber(memberCount(community))} {copy.members}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{activity}</span>
                </div>

                <div className="mt-2 flex flex-wrap gap-1">
                  {tags.map((t) => (
                    <span key={t} className="rounded-full bg-[#FDECEE] px-2 py-0.5 text-[11px] font-semibold text-[#B71C2C]">{t}</span>
                  ))}
                </div>

                <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                  <span className="flex -space-x-2" aria-hidden="true">
                    {avatars.map((src, i) => (
                      <img key={i} src={src} alt="" className="h-6 w-6 rounded-full ring-2 ring-white" />
                    ))}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggle(community)}
                    aria-pressed={joined}
                    className={[
                      'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
                      joined
                        ? 'bg-[#FDECEE] text-[#B71C2C] hover:bg-[#FBD5D9] focus-visible:ring-[#E11D2E]'
                        : 'bg-[#E11D2E] text-white shadow-sm hover:bg-[#B71C2C] focus-visible:ring-[#E11D2E]',
                    ].join(' ')}
                  >
                    {joined ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Plus className="h-3.5 w-3.5" aria-hidden="true" />}
                    {joined ? copy.joined : copy.join}
                  </button>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    )
  }

  return (
    <section aria-label={copy.title} className="mx-1 mt-2 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5" style={{ backgroundColor: '#FFFFFF' }}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900">{copy.title}</h2>
          <p className="mt-0.5 text-sm text-slate-500">{copy.subtitle}</p>
        </div>
        <Link
          to="/hubs"
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-[#B71C2C] transition hover:bg-[#FDECEE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2"
        >
          {copy.seeAll} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
      <div className="mt-4">{body}</div>
    </section>
  )
}
