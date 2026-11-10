import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  CalendarHeart,
  Camera,
  ChevronDown,
  Compass,
  Crown,
  Gift,
  Landmark,
  Mail,
  MapPin,
  MessageSquare,
  MessageSquareHeart,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  UserPlus,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react'
import api from '../api/client'
import { autoImageFor } from '../utils/autoImage'
import Avatar from './Avatar'
import VerificationTick from './VerificationTick'

const PORTAL_QUICK_ACTIONS = [
  { to: '/rewards/cards', label: 'Send gift', hint: 'Gift cards & tokens', Icon: Gift },
  { to: '/experiences', label: 'Plan a date', hint: 'Book an experience', Icon: CalendarHeart },
  { to: '/preferences', label: 'Match prefs', hint: 'Tune your matches', Icon: SlidersHorizontal },
  { to: '/connection', label: 'Messages', hint: 'Your conversations', Icon: MessageSquare },
]

const DISCOVER_QUICK_ACTIONS = [
  { to: '/profile', label: 'Complete profile', hint: 'Add photos & details', Icon: UserRound },
  { to: '/preferences', label: 'Match preferences', hint: 'Tune your matches', Icon: SlidersHorizontal },
  { to: '/moments', label: 'Create a story', hint: 'Share a moment', Icon: Camera },
  { to: '/hubs', label: 'Communities', hint: 'Find your people', Icon: Landmark },
]

const CONTEXT_QUICK_ACTIONS = {
  discover: DISCOVER_QUICK_ACTIONS,
  chats: [
    { to: '/discover', label: 'Find people', hint: 'Discover members', Icon: Compass },
    { to: '/connection?addFriends=1', label: 'Add friends', hint: 'Grow your circle', Icon: UserPlus },
    { to: '/preferences', label: 'Match prefs', hint: 'Tune your matches', Icon: SlidersHorizontal },
    { to: '/rewards', label: 'Rewards', hint: 'Points & gifts', Icon: Gift },
  ],
  matches: [
    { to: '/preferences', label: 'Match prefs', hint: 'Tune your matches', Icon: SlidersHorizontal },
    { to: '/profile', label: 'Complete profile', hint: 'Add photos & details', Icon: UserRound },
    { to: '/discover', label: 'Discover', hint: 'Browse members', Icon: Compass },
    { to: '/hubs', label: 'Communities', hint: 'Find your people', Icon: Landmark },
  ],
  stories: [
    { to: '/moments', label: 'Create a story', hint: 'Share a moment', Icon: Camera },
    { to: '/discover', label: 'Find people', hint: 'Discover members', Icon: Compass },
    { to: '/hubs', label: 'Communities', hint: 'Find your people', Icon: Landmark },
    { to: '/rewards', label: 'Rewards', hint: 'Points & gifts', Icon: Gift },
  ],
  communities: [
    { to: '/discover', label: 'Find people', hint: 'Discover members', Icon: Compass },
    { to: '/moments', label: 'Create a story', hint: 'Share a moment', Icon: Camera },
    { to: '/experiences', label: 'Experiences', hint: 'Book a meetup', Icon: CalendarHeart },
    { to: '/rewards', label: 'Rewards', hint: 'Points & gifts', Icon: Gift },
  ],
  activities: [
    { to: '/experiences', label: 'Plan a date', hint: 'Book an experience', Icon: CalendarHeart },
    { to: '/discover', label: 'Find people', hint: 'Discover members', Icon: Compass },
    { to: '/hubs', label: 'Communities', hint: 'Find your people', Icon: Landmark },
    { to: '/rewards', label: 'Rewards', hint: 'Points & gifts', Icon: Gift },
  ],
  rewards: [
    { to: '/rewards', label: 'Redeem points', hint: 'Spend your balance', Icon: Gift },
    { to: '/rewards/events', label: 'Road events', hint: 'Exclusive meetups', Icon: CalendarHeart },
    { to: '/experiences', label: 'Plan a date', hint: 'Book an experience', Icon: CalendarHeart },
    { to: '/discover', label: 'Find people', hint: 'Discover members', Icon: Compass },
  ],
  profile: [
    { to: '/preferences', label: 'Match prefs', hint: 'Tune your matches', Icon: SlidersHorizontal },
    { to: '/settings', label: 'Privacy & safety', hint: 'Manage your account', Icon: ShieldCheck },
    { to: '/moments', label: 'Share a moment', hint: 'Post a story', Icon: Camera },
    { to: '/discover', label: 'Discover', hint: 'Browse members', Icon: Compass },
  ],
  preferences: [
    { to: '/profile', label: 'Complete profile', hint: 'Add photos & details', Icon: UserRound },
    { to: '/discover', label: 'Discover', hint: 'Browse members', Icon: Compass },
    { to: '/connection', label: 'Messages', hint: 'Your conversations', Icon: MessageSquare },
    { to: '/hubs', label: 'Communities', hint: 'Find your people', Icon: Landmark },
  ],
}

const CONTEXT_NEEDS = {
  discover: ['score', 'discover', 'hubs', 'listings', 'rewards', 'connections'],
  chats: ['connections', 'discover'],
  matches: ['score', 'discover', 'connections'],
  stories: ['moments', 'connections'],
  communities: ['hubs'],
  activities: ['listings'],
  rewards: ['rewards'],
  profile: ['score', 'connections'],
  preferences: ['score'],
  default: [],
}

const FETCHERS = {
  score: () => api.get('/discover/profile-score'),
  discover: () => api.get('/discover', { params: { page: 0, size: 6, minCompatibility: 70 } }),
  hubs: () => api.get('/cities/hubs'),
  listings: () => api.get('/listings'),
  rewards: () => api.get('/rewards'),
  connections: () => api.get('/connection'),
  moments: () => api.get('/moments'),
}

function contextFor(pathname) {
  if (pathname.startsWith('/discover')) return 'discover'
  if (pathname.startsWith('/connection')) return 'chats'
  if (pathname.startsWith('/introduction')) return 'matches'
  if (pathname.startsWith('/moments')) return 'stories'
  if (pathname.startsWith('/hubs')) return 'communities'
  if (
    pathname.startsWith('/experiences') ||
    pathname.startsWith('/marketplace') ||
    pathname.startsWith('/road-manager') ||
    pathname.startsWith('/passport')
  ) {
    return 'activities'
  }
  if (pathname.startsWith('/rewards')) return 'rewards'
  if (pathname.startsWith('/profile')) return 'profile'
  if (pathname.startsWith('/preferences')) return 'preferences'
  return 'default'
}

const tierLabel = (tier) => {
  const t = String(tier || 'FREE').toUpperCase()
  if (t === 'PREMIUM' || t === 'PLATINUM') return 'Platinum'
  if (t === 'GOLD') return 'Gold'
  return 'Free'
}

const monthLabel = (iso) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, { month: 'short' })
}

const dayLabel = (iso) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : String(d.getDate())
}

/** Earliest future slot, else the most recent past slot — always a real date. */
function nextSlotIso(slots) {
  const now = Date.now()
  const times = (slots || [])
    .map((s) => new Date(s.startTime).getTime())
    .filter((t) => !Number.isNaN(t))
  if (!times.length) return null
  const future = times.filter((t) => t >= now).sort((a, b) => a - b)
  if (future.length) return new Date(future[0]).toISOString()
  return new Date([...times].sort((a, b) => b - a)[0]).toISOString()
}

function ScoreRing({ value }) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(value) || 0)))
  const r = 22
  const c = 2 * Math.PI * r
  const offset = c - (pct / 100) * c
  return (
    <div className="relative h-16 w-16 shrink-0" role="img" aria-label={`${pct}% match compatibility`}>
      <svg viewBox="0 0 56 56" className="h-16 w-16 -rotate-90">
        <circle cx="28" cy="28" r={r} fill="none" strokeWidth="5" className="stroke-slate-100" />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          className="stroke-rose-600 transition-[stroke-dashoffset] duration-700"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-extrabold text-slate-900">
        {pct}%
      </span>
    </div>
  )
}

function CollapsibleCard({ className = '', children }) {
  return (
    <details className={`group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>
      {children}
    </details>
  )
}

function CardHeading({ Icon, children }) {
  return (
    <summary className="mb-3 flex list-none cursor-pointer items-center justify-between gap-2 rounded text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
      <span className="flex items-center gap-1.5">
        {Icon && <Icon className="h-3.5 w-3.5 text-portal-accent" aria-hidden="true" />} {children}
      </span>
      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-300 transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
    </summary>
  )
}

const linkMore =
  'mt-3 inline-flex items-center gap-1 text-xs font-bold text-portal-accent transition hover:underline'

const rowClass = 'group flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition hover:bg-slate-50'

function ProfileCard({ user, displayName, isPaid, readiness }) {
  return (
    <CollapsibleCard>
      <span
        className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-portal-accent/10 blur-2xl"
        aria-hidden="true"
      />
      <summary className="relative flex list-none cursor-pointer items-center gap-3 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
        <Avatar name={displayName} src={user?.profileImage} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 text-sm font-bold text-slate-900">
            <span className="truncate">{displayName}</span>
            <VerificationTick user={user} />
          </p>
          <span
            className={`mt-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
              isPaid ? 'bg-portal-accent/10 text-portal-accent' : 'bg-slate-100 text-slate-500'
            }`}
          >
            <Crown className="h-3 w-3" />
            {tierLabel(user?.subscriptionTier)}
          </span>
        </div>
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-300 transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
      </summary>

      {readiness > 0 && (
        <div className="relative mt-3">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Profile strength</span>
            <span className="text-slate-900">{readiness}%</span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-portal-accent transition-all duration-700" style={{ width: `${readiness}%` }} />
          </div>
        </div>
      )}

      <Link
        to="/profile"
        className="relative mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
      >
        <UserRound className="h-3.5 w-3.5" /> View profile
      </Link>
    </CollapsibleCard>
  )
}

function QuickActionsCard({ actions }) {
  return (
    <CollapsibleCard>
      <CardHeading Icon={Sparkles}>Quick actions</CardHeading>
      <div className="grid grid-cols-2 gap-2">
        {actions.map(({ to, label, hint, Icon }) => (
          <Link
            key={to}
            to={to}
            className="group flex flex-col items-center gap-1.5 rounded-xl border border-slate-100 bg-slate-50/60 px-2 py-3 text-center transition hover:border-portal-accent/40 hover:bg-white hover:shadow-sm"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-portal-accent/10 text-portal-accent transition group-hover:bg-portal-accent group-hover:text-white">
              <Icon className="h-4 w-4" strokeWidth={2} />
            </span>
            <span className="text-[11px] font-semibold text-slate-700">{label}</span>
            <span className="text-[9px] leading-tight text-slate-400">{hint}</span>
          </Link>
        ))}
      </div>
    </CollapsibleCard>
  )
}

function TopMatchCard({ bestMatch, bestPct, matchCount }) {
  return (
    <CollapsibleCard>
      <summary className="relative flex list-none cursor-pointer items-center gap-3 rounded-xl bg-rose-50/60 p-3 ring-1 ring-rose-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
        <ScoreRing value={bestPct} />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-rose-500">Top match</p>
          <p className="truncate text-sm font-bold text-slate-900">{bestMatch?.displayName || 'No matches yet'}</p>
          <p className="truncate text-[11px] text-slate-500">
            {bestPct}% compatibility
            {matchCount > 0 ? ` · ${matchCount} match${matchCount === 1 ? '' : 'es'}` : ''}
          </p>
        </div>
        <ChevronDown className="h-4 w-4 shrink-0 text-rose-400 transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
      </summary>
      <a href="#discover-results" className={`relative mt-3 ${linkMore}`}>
        View matches <ArrowRight className="h-3.5 w-3.5" />
      </a>
    </CollapsibleCard>
  )
}

function PeopleCard({ title, people, moreLabel, moreTo }) {
  if (!people.length) return null
  return (
    <CollapsibleCard>
      <CardHeading Icon={Users}>{title}</CardHeading>
      <div className="space-y-1">
        {people.map((p) => (
          <Link key={p.id} to={`/member/${p.id}`} className={rowClass}>
            <Avatar name={p.displayName} src={p.profileImage} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1">
                <span className="truncate text-sm font-semibold text-slate-800">{p.displayName || 'Member'}</span>
                <VerificationTick user={p} />
              </span>
              <span className="text-[11px] text-slate-400">
                {Number.isFinite(p.compatibilityPercentage) ? `${p.compatibilityPercentage}% compatibility` : 'View profile'}
              </span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-portal-accent" />
          </Link>
        ))}
      </div>
      {moreTo && (
        <Link to={moreTo} className={linkMore}>
          {moreLabel} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </CollapsibleCard>
  )
}

function ConnectionsCard({ connections }) {
  return (
    <CollapsibleCard>
      <CardHeading Icon={MessageSquare}>Your connections</CardHeading>
      {connections.length === 0 ? (
        <div className="rounded-xl bg-slate-50 px-3 py-4 text-center">
          <p className="text-xs text-slate-500">No conversations yet.</p>
          <Link to="/discover" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-portal-accent hover:underline">
            Find people <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-1">
          {connections.map((c) => {
            const other = c.otherUser || {}
            return (
              <Link
                key={c.connectionId}
                to={`/connection?connection=${encodeURIComponent(c.connectionId)}`}
                className={rowClass}
              >
                <Avatar name={other.displayName} src={other.profileImage} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1">
                    <span className="truncate text-sm font-semibold text-slate-800">{other.displayName || 'Member'}</span>
                    <VerificationTick user={other} />
                  </span>
                  <span className="text-[11px] text-slate-400">Open chat</span>
                </span>
                <MessageSquare className="h-3.5 w-3.5 shrink-0 text-slate-300 transition group-hover:text-portal-accent" />
              </Link>
            )
          })}
        </div>
      )}
      <Link to="/connection" className={linkMore}>
        Open Chats <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </CollapsibleCard>
  )
}

function CommunitiesCard({ hubs }) {
  if (!hubs.length) return null
  return (
    <CollapsibleCard>
      <CardHeading Icon={TrendingUp}>Suggested communities</CardHeading>
      <div className="space-y-1">
        {hubs.map((hub) => (
          <Link key={hub.name} to={`/hubs?city=${encodeURIComponent(hub.name)}&tab=people`} className={rowClass}>
            <img
              src={autoImageFor({ id: hub.name, title: hub.name })}
              alt=""
              loading="lazy"
              className="h-9 w-9 shrink-0 rounded-lg object-cover"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-slate-800">{hub.name}</span>
              <span className="text-[11px] text-slate-400">{Number(hub.people || 0).toLocaleString()} members</span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-portal-accent" />
          </Link>
        ))}
      </div>
      <Link to="/hubs" className={linkMore}>
        View all communities <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </CollapsibleCard>
  )
}

function ActivitiesCard({ activities, hasFuture }) {
  if (!activities.length) return null
  return (
    <CollapsibleCard>
      <CardHeading Icon={CalendarDays}>{hasFuture ? 'Upcoming activities' : 'Activities to explore'}</CardHeading>
      <div className="space-y-1">
        {activities.map((a) => (
          <Link key={a.id} to={`/experiences/browse/${a.id}`} className={rowClass}>
            <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg">
              <img
                src={autoImageFor({ id: a.id, category: a.category, title: a.title })}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <span className="absolute inset-x-0 bottom-0 bg-black/55 text-center text-[8px] font-bold uppercase leading-4 text-white">
                {monthLabel(a.slotIso)} {dayLabel(a.slotIso)}
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-slate-800">{a.title}</span>
              <span className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">{a.locationName || 'Online everywhere'}</span>
              </span>
            </span>
          </Link>
        ))}
      </div>
      <Link to="/experiences" className={linkMore}>
        View all activities <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </CollapsibleCard>
  )
}

function CreatorsCard({ creators }) {
  if (!creators.length) return null
  return (
    <CollapsibleCard>
      <CardHeading Icon={Camera}>Top story creators</CardHeading>
      <div className="space-y-1">
        {creators.map((c) => (
          <Link key={c.id} to={`/member/${c.id}`} className={rowClass}>
            <Avatar name={c.displayName} src={c.profileImage} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1">
                <span className="truncate text-sm font-semibold text-slate-800">{c.displayName || 'Member'}</span>
                <VerificationTick user={c} />
              </span>
              <span className="text-[11px] text-slate-400">View profile</span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-portal-accent" />
          </Link>
        ))}
      </div>
      <Link to="/moments" className={linkMore}>
        View all moments <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </CollapsibleCard>
  )
}

function RewardsCard({ rewards }) {
  if (!rewards) return null
  const road = rewards.roadStatus
  const points = Number(rewards.pointsBalance) || 0
  const nextThreshold = Number(road?.nextThreshold) || 0
  const pointsPct = nextThreshold > 0 ? Math.min(100, Math.round((points / nextThreshold) * 100)) : 0
  return (
    <CollapsibleCard>
      <CardHeading Icon={Gift}>Rewards summary</CardHeading>
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="text-2xl font-extrabold leading-none text-slate-900">{points.toLocaleString()}</p>
          <p className="mt-1 text-[11px] text-slate-400">Reward points</p>
        </div>
        {road?.label && (
          <span className="rounded-full bg-portal-accent/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-portal-accent">
            {road.label}
          </span>
        )}
      </div>
      {nextThreshold > 0 && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>Next: {road.nextLabel}</span>
            <span>{Number(road.toNext || 0).toLocaleString()} pts to go</span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-portal-accent transition-all duration-700" style={{ width: `${pointsPct}%` }} />
          </div>
        </div>
      )}
      <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
          <Wallet className="h-3.5 w-3.5" /> Wallet
        </span>
        <span className="text-sm font-bold text-slate-900">
          ₣{Number(rewards.walletBalance || 0).toLocaleString()}
        </span>
      </div>
      <Link to="/rewards" className={linkMore}>
        View rewards <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </CollapsibleCard>
  )
}

function SafetyCard() {
  return (
    <CollapsibleCard>
      <CardHeading Icon={ShieldCheck}>Stay safe &amp; supported</CardHeading>
      <div className="space-y-1">
        <Link to="/safety" className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm text-slate-600 transition hover:bg-slate-50 hover:text-slate-900">
          <ShieldCheck className="h-4 w-4 text-portal-accent" />
          Safety centre
        </Link>
        <Link to="/settings" className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm text-slate-600 transition hover:bg-slate-50 hover:text-slate-900">
          <MessageSquareHeart className="h-4 w-4 text-portal-accent" />
          Preferences &amp; help
        </Link>
        <a href="mailto:support@road.rw" className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm text-slate-600 transition hover:bg-slate-50 hover:text-slate-900">
          <Mail className="h-4 w-4 text-portal-accent" />
          Contact support
        </a>
      </div>
    </CollapsibleCard>
  )
}

/**
 * Contextual right rail for the member portal. The trailing column on wide
 * screens mirrors the current destination: Discover shows matches, communities,
 * activities and rewards; Chats/Matches show real connections and suggested
 * people; Stories, Communities, Activities and Rewards each show their own
 * shortcuts. Every card is driven by a live API response or a member-owned
 * action — nothing is invented.
 */
export default function PortalRightRail({ user }) {
  const { pathname } = useLocation()
  const context = contextFor(pathname)
  const isPaid = String(user?.subscriptionTier || 'FREE').toUpperCase() !== 'FREE'
  const displayName = user?.displayName || user?.username || 'Member'

  const [data, setData] = useState({})

  useEffect(() => {
    const needs = CONTEXT_NEEDS[context] || []
    if (!needs.length) {
      setData({})
      return undefined
    }
    let active = true
    Promise.allSettled(needs.map((key) => FETCHERS[key]())).then((results) => {
      if (!active) return
      const next = {}
      needs.forEach((key, i) => {
        if (results[i].status === 'fulfilled') next[key] = results[i].value.data
      })
      setData(next)
    })
    return () => { active = false }
  }, [context])

  const view = useMemo(() => {
    const readiness = Math.max(0, Math.min(100, Number(data.score?.maximumAchievable) || 0))

    const payload = data.discover || {}
    const candidates = Array.isArray(payload.candidates) ? payload.candidates : []
    const ranked = candidates
      .filter((c) => Number.isFinite(c.compatibilityPercentage))
      .sort((a, b) => b.compatibilityPercentage - a.compatibilityPercentage)
    const bestMatch = ranked[0] || null
    const bestPct = Number(bestMatch?.compatibilityPercentage) || 0
    const matchCount = Number(payload.totalElements) || candidates.length
    const suggested = ranked.slice(0, 3)

    const hubs = Array.isArray(data.hubs) ? data.hubs : []
    const topHubs = [...hubs].sort((a, b) => (b.people || 0) - (a.people || 0)).slice(0, 4)

    const listings = Array.isArray(data.listings) ? data.listings : []
    const withSlots = listings
      .map((l) => ({ ...l, slotIso: nextSlotIso(l.slots) }))
      .filter((l) => l.slotIso)
    const hasFuture = withSlots.some((l) => new Date(l.slotIso).getTime() >= Date.now())
    const activities = [...withSlots]
      .sort((a, b) =>
        hasFuture
          ? new Date(a.slotIso).getTime() - new Date(b.slotIso).getTime()
          : new Date(b.slotIso).getTime() - new Date(a.slotIso).getTime(),
      )
      .slice(0, 3)

    const connections = Array.isArray(data.connections) ? data.connections.slice(0, 5) : []

    const moments = Array.isArray(data.moments) ? data.moments : []
    const creators = []
    const seen = new Set()
    for (const m of moments) {
      const a = m?.author
      if (a?.id && !seen.has(a.id)) {
        seen.add(a.id)
        creators.push(a)
      }
      if (creators.length >= 4) break
    }

    return {
      readiness,
      bestMatch,
      bestPct,
      matchCount,
      suggested,
      topHubs,
      activities,
      hasFuture,
      rewards: data.rewards || null,
      connections,
      creators,
    }
  }, [data])

  const quickActions = CONTEXT_QUICK_ACTIONS[context] || PORTAL_QUICK_ACTIONS

  return (
    <aside className="admin-scroll flex w-full shrink-0 flex-col gap-3 pb-1 rail:max-h-full rail:w-80 rail:overflow-y-auto">
      <ProfileCard user={user} displayName={displayName} isPaid={isPaid} readiness={view.readiness} />

      {context === 'discover' && (
        <>
          {view.bestMatch && (
            <TopMatchCard bestMatch={view.bestMatch} bestPct={view.bestPct} matchCount={view.matchCount} />
          )}
          <QuickActionsCard actions={quickActions} />
          <ConnectionsCard connections={view.connections} />
          <CommunitiesCard hubs={view.topHubs} />
          <ActivitiesCard activities={view.activities} hasFuture={view.hasFuture} />
          <RewardsCard rewards={view.rewards} />
        </>
      )}

      {context === 'chats' && (
        <>
          <ConnectionsCard connections={view.connections} />
          <PeopleCard title="People you may know" people={view.suggested} moreLabel="Browse everyone" moreTo="/discover" />
          <QuickActionsCard actions={quickActions} />
        </>
      )}

      {context === 'matches' && (
        <>
          {view.bestMatch && (
            <TopMatchCard bestMatch={view.bestMatch} bestPct={view.bestPct} matchCount={view.matchCount} />
          )}
          <PeopleCard title="Compatibility picks" people={view.suggested} moreLabel="Browse everyone" moreTo="/discover" />
          <ConnectionsCard connections={view.connections} />
          <QuickActionsCard actions={quickActions} />
        </>
      )}

      {context === 'stories' && (
        <>
          <QuickActionsCard actions={quickActions} />
          <CreatorsCard creators={view.creators} />
          <ConnectionsCard connections={view.connections} />
        </>
      )}

      {context === 'communities' && (
        <>
          <CommunitiesCard hubs={view.topHubs} />
          <QuickActionsCard actions={quickActions} />
        </>
      )}

      {context === 'activities' && (
        <>
          <ActivitiesCard activities={view.activities} hasFuture={view.hasFuture} />
          <QuickActionsCard actions={quickActions} />
        </>
      )}

      {context === 'rewards' && (
        <>
          <RewardsCard rewards={view.rewards} />
          <QuickActionsCard actions={quickActions} />
        </>
      )}

      {context === 'profile' && (
        <>
          <QuickActionsCard actions={quickActions} />
          <ConnectionsCard connections={view.connections} />
        </>
      )}

      {context === 'preferences' && <QuickActionsCard actions={quickActions} />}

      {context === 'default' && (
        <>
          <QuickActionsCard actions={quickActions} />
          <SafetyCard />
        </>
      )}
    </aside>
  )
}
