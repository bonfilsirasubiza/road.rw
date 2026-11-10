import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  Camera,
  ChevronRight,
  Gift,
  Landmark,
  MapPin,
  MessageCircle,
  SlidersHorizontal,
  UserRound,
  Users,
  Wallet,
  Zap,
} from 'lucide-react'
import api from '../../../api/client'
import { joinHub, leaveHub } from '../../../api/hubs'
import { COMMUNITY_JOIN_ENABLED } from '../../../config'
import { PROMO_IMAGE, coverFor } from '../../../config/images'
import { discoverCopy, fill } from '../../../content/discoverCopy'
import { useToast } from '../../../context/ToastContext'
import {
  getActivities,
  getCommunities,
  getOnlineFriends,
  getProfileSummary,
  getRewards,
} from '../../../services/discoverApi'
import { compactNumber, dateBadge } from '../../../utils/communityFormat'
import relativeTime from '../../../utils/relativeTime'
import Avatar from '../../ui/Avatar'
import InfoTip from '../InfoTip'
import SectionBoundary, { ErrorState } from '../SectionBoundary'

const PROMO_KEY = 'portal.promo.dismissedUntil'
const FOURTEEN_DAYS = 14 * 24 * 60 * 60 * 1000

// --- data -------------------------------------------------------------------

const fetchConversations = () =>
  Promise.all([api.get('/connection'), api.get('/chat/summary')]).then(([conn, sum]) => ({
    connections: Array.isArray(conn.data?.connections) ? conn.data.connections : [],
    summaries: Array.isArray(sum.data?.summaries) ? sum.data.summaries : [],
  }))

function useAsyncResource(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: false })
  const [nonce, setNonce] = useState(0)
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher
  useEffect(() => {
    let active = true
    setState((s) => ({ ...s, loading: true, error: false }))
    fetcherRef.current()
      .then((data) => { if (active) setState({ data, loading: false, error: false }) })
      .catch(() => { if (active) setState({ data: null, loading: false, error: true }) })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce, ...deps])
  const reload = useCallback(() => setNonce((n) => n + 1), [])
  return { ...state, reload }
}

/**
 * Friends list with a 30s poll that pauses whenever the tab is hidden, so a
 * member with the tab in the background never racks up needless requests.
 */
export function useOnlineFriends(intervalMs = 30000) {
  const [state, setState] = useState({ friends: [], loading: true, error: false })

  const load = useCallback(() => {
    return getOnlineFriends()
      .then((friends) => setState({ friends: Array.isArray(friends) ? friends : [], loading: false, error: false }))
      .catch(() => setState({ friends: [], loading: false, error: true }))
  }, [])

  useEffect(() => {
    load()
    const tick = () => {
      if (typeof document !== 'undefined' && document.hidden) return
      load()
    }
    const id = setInterval(tick, intervalMs)
    const onVisible = () => { if (typeof document === 'undefined' || !document.hidden) load() }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible)
    }
  }, [load, intervalMs])

  return { ...state, reload: load }
}

// --- primitives -------------------------------------------------------------

function useInViewOnce() {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const node = ref.current
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return undefined
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { setInView(true); io.disconnect() } }),
      { threshold: 0.2 },
    )
    io.observe(node)
    return () => io.disconnect()
  }, [])
  return [ref, inView]
}

function RailCard({ children, className = '' }) {
  return (
    <div
      className={`rounded-2xl bg-portal-surface p-4 shadow-portal-sm ring-1 ring-portal-line dark:bg-portal-surface-dark dark:ring-portal-line-dark ${className}`}
    >
      {children}
    </div>
  )
}

function RailHeading({ Icon, children }) {
  return (
    <p className="mb-3 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-portal-structure-400 dark:text-portal-structure-300">
      {Icon && <Icon className="h-3.5 w-3.5 text-portal-accent" aria-hidden="true" />}
      {children}
    </p>
  )
}

const rowClass =
  'group flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition hover:bg-portal-surface-muted dark:hover:bg-portal-surface-muted-dark'
const linkMore = 'mt-3 inline-flex items-center gap-1 text-xs font-bold text-portal-accent transition hover:underline'

/** 70px conic-gradient ring that fills once when first scrolled into view. */
export function CompatibilityRing({ score }) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(score) || 0)))
  const [ref, inView] = useInViewOnce()
  return (
    <div
      ref={ref}
      role="img"
      aria-label={fill(discoverCopy.rail.profile.compatibilityAria, { score: pct })}
      style={{ '--rd-ring-target': pct, '--rd-ring-color': '#E11D2E' }}
      className={`rd-rail-ring relative flex h-[70px] w-[70px] shrink-0 items-center justify-center rounded-full ${inView ? 'is-in' : ''}`}
    >
      <span className="flex h-[58px] w-[58px] items-center justify-center rounded-full bg-portal-surface text-sm font-extrabold text-portal-structure dark:bg-portal-surface-dark dark:text-slate-100">
        {pct}%
      </span>
    </div>
  )
}

/** Thin, animated progress bar (used at 6px for profile, 8px for rewards). */
export function RailBar({ value, height = 6 }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0))
  const [ref, inView] = useInViewOnce()
  return (
    <div
      ref={ref}
      className="overflow-hidden rounded-full bg-portal-surface-muted dark:bg-portal-surface-muted-dark"
      style={{ height }}
    >
      <div
        className={`rd-rail-bar h-full w-full rounded-full bg-portal-accent ${inView ? 'is-in' : ''}`}
        style={{ '--rd-rail-scale': pct / 100 }}
      />
    </div>
  )
}

// --- cards ------------------------------------------------------------------

export function ProfileRailCard({ user, score, completion }) {
  const copy = discoverCopy.rail.profile
  const name = user?.displayName || user?.username || 'Member'
  const activeNow = user?.isOnline !== false
  const complete = Math.max(0, Math.min(100, Math.round(Number(completion) || 0)))
  return (
    <RailCard>
      <div className="flex items-center gap-3">
        <Avatar name={name} src={user?.profileImage} size={54} />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-portal-structure dark:text-slate-100">{name}</p>
          {activeNow && (
            <span className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              {copy.activeNow}
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <CompatibilityRing score={score} />
        <div className="min-w-0">
          <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-portal-structure-400 dark:text-portal-structure-300">
            {copy.compatibilityLabel}
            <InfoTip
              text={discoverCopy.infoTips.compatibility}
              label={copy.compatibilityLabel}
            />
          </p>
          <p className="text-sm font-bold text-portal-structure dark:text-slate-100">
            {copy.compatibilityGreat}
          </p>
        </div>
      </div>

      <Link
        to="/introduction"
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-info-500 py-2 text-xs font-bold text-white transition hover:bg-info-500/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-info-500 focus-visible:ring-offset-2"
      >
        {copy.viewMatches}
      </Link>

      {complete < 100 && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] font-semibold text-portal-structure-500 dark:text-portal-structure-300">
            <span>{copy.completeProfile}</span>
            <span className="text-portal-structure dark:text-slate-100">{complete}%</span>
          </div>
          <div className="mt-1">
            <RailBar value={complete} />
          </div>
          <Link to="/profile" className="mt-1.5 inline-block text-xs font-bold text-portal-accent hover:underline">
            {copy.completeProfile}
          </Link>
        </div>
      )}
    </RailCard>
  )
}

export function RailQuickActions() {
  const copy = discoverCopy.rail.quickActions
  const items = [
    { to: '/profile', ...copy.completeProfile, Icon: UserRound },
    { to: '/preferences', ...copy.updatePreferences, Icon: SlidersHorizontal },
    { to: '/moments', ...copy.createStory, Icon: Camera },
    { to: '/hubs', ...copy.exploreCommunities, Icon: Landmark },
  ]
  return (
    <RailCard>
      <RailHeading Icon={Zap}>{copy.title}</RailHeading>
      <ul className="divide-y divide-portal-line dark:divide-portal-line-dark">
        {items.map(({ to, title, hint, Icon }) => (
          <li key={to}>
            <Link to={to} className="group flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-portal-accent/10 text-portal-accent">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-portal-structure dark:text-slate-100">{title}</span>
                <span className="block truncate text-[11px] text-portal-structure-400 dark:text-portal-structure-300">{hint}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-portal-structure-300 transition group-hover:translate-x-0.5 group-hover:text-portal-accent" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </RailCard>
  )
}

function promoHidden() {
  try {
    const until = Number(localStorage.getItem(PROMO_KEY))
    return Number.isFinite(until) && until > Date.now()
  } catch {
    return false
  }
}

/** Premium upsell. Hidden for paid members and for 14 days after "Not now". */
export function PromoCard({ isPaid }) {
  const copy = discoverCopy.rail.promo
  const [hidden, setHidden] = useState(promoHidden)
  if (isPaid || hidden) return null

  const dismiss = () => {
    try { localStorage.setItem(PROMO_KEY, String(Date.now() + FOURTEEN_DAYS)) } catch { /* storage disabled */ }
    setHidden(true)
  }

  return (
    <RailCard className="relative overflow-hidden p-0">
      <img src={PROMO_IMAGE} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      <span className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-transparent" aria-hidden="true" />
      <div className="relative p-4">
        <p className="text-base font-extrabold leading-snug text-white">{copy.title}</p>
        <p className="mt-1 text-xs text-white/80">{copy.body}</p>
        <div className="mt-3 flex items-center gap-3">
          <Link
            to="/subscription"
            className="rounded-full bg-info-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-info-500/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-info-500 focus-visible:ring-offset-2"
          >
            {copy.cta}
          </Link>
          <button
            type="button"
            onClick={dismiss}
            className="text-xs font-semibold text-white/80 transition hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {copy.notNow}
          </button>
        </div>
      </div>
    </RailCard>
  )
}

export function OnlineFriendsCard({ friends, loading, error, onRetry }) {
  const copy = discoverCopy.rail.onlineFriends
  const rows = (Array.isArray(friends) ? friends : []).filter((f) => f.online).slice(0, 4)

  let body
  if (loading) {
    body = (
      <div className="space-y-1.5" role="status" aria-label={copy.title}>
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-2.5 px-2 py-1.5">
            <div className="h-[34px] w-[34px] animate-pulse rounded-full bg-portal-surface-muted-dark" />
            <div className="h-3 flex-1 animate-pulse rounded bg-portal-surface-muted-dark" />
          </div>
        ))}
      </div>
    )
  } else if (error) {
    body = <ErrorState onRetry={onRetry} />
  } else if (rows.length === 0) {
    body = (
      <div className="rounded-xl bg-portal-surface-muted px-3 py-4 text-center dark:bg-portal-surface-muted-dark">
        <p className="text-xs text-portal-structure-500 dark:text-portal-structure-300">{copy.empty}</p>
        <Link to="/discover" className={linkMore}>
          {copy.findPeople} <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    )
  } else {
    body = (
      <div className="space-y-1">
        {rows.map((f) => {
          const name = f.displayName || f.name || 'Friend'
          const href = f.connectionId
            ? `/connection?connection=${encodeURIComponent(f.connectionId)}`
            : '/connection'
          return (
            <div key={f.id ?? f.userId ?? name} className={rowClass}>
              <span className="relative">
                <Avatar name={name} src={f.profileImage || f.avatarUrl} size={34} />
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-portal-surface bg-emerald-500 dark:border-portal-surface-dark" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-portal-structure dark:text-slate-100">{name}</span>
                <span className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" /> Online
                </span>
              </span>
              <Link
                to={href}
                className="shrink-0 rounded-full border border-portal-line px-3 py-1 text-xs font-bold text-portal-structure transition hover:border-portal-accent hover:text-portal-accent dark:border-portal-line-dark dark:text-slate-200"
              >
                {copy.chat}
              </Link>
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <RailCard>
      <RailHeading Icon={MessageCircle}>{copy.title}</RailHeading>
      {body}
    </RailCard>
  )
}

export function RecentConnectionsCard({ conversations, loading, error, onRetry }) {
  const copy = discoverCopy.rail.connections
  const rows = (Array.isArray(conversations) ? conversations : []).slice(0, 2)

  let body
  if (loading) {
    body = (
      <div className="space-y-1.5" role="status" aria-label={copy.title}>
        {[0, 1].map((i) => (
          <div key={i} className="flex items-center gap-2.5 px-2 py-1.5">
            <div className="h-8 w-8 animate-pulse rounded-full bg-portal-surface-muted-dark" />
            <div className="h-3 flex-1 animate-pulse rounded bg-portal-surface-muted-dark" />
          </div>
        ))}
      </div>
    )
  } else if (error) {
    body = <ErrorState onRetry={onRetry} />
  } else if (rows.length === 0) {
    body = (
      <div className="rounded-xl bg-portal-surface-muted px-3 py-4 text-center dark:bg-portal-surface-muted-dark">
        <p className="text-xs text-portal-structure-500 dark:text-portal-structure-300">{copy.empty}</p>
        <Link to="/discover" className={linkMore}>
          {copy.findPeople} <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    )
  } else {
    body = (
      <div className="space-y-1">
        {rows.map((c) => (
          <Link
            key={c.connectionId}
            to={`/connection?connection=${encodeURIComponent(c.connectionId)}`}
            className={rowClass}
          >
            <Avatar name={c.name} src={c.avatarUrl} size={36} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate text-sm font-semibold text-portal-structure dark:text-slate-100">{c.name}</span>
                {c.time && <span className="shrink-0 text-[10px] text-portal-structure-400 dark:text-portal-structure-300">{c.time}</span>}
              </span>
              <span className="block truncate text-[11px] text-portal-structure-400 dark:text-portal-structure-300">
                {c.lastMessage || copy.openChat}
              </span>
            </span>
          </Link>
        ))}
      </div>
    )
  }

  return (
    <RailCard>
      <RailHeading Icon={MessageCircle}>{copy.title}</RailHeading>
      {body}
      <Link to="/connection" className={linkMore}>
        {copy.title} <ChevronRight className="h-3.5 w-3.5" />
      </Link>
    </RailCard>
  )
}

export function RewardsSummaryCard({ rewards, loading, error, onRetry }) {
  const copy = discoverCopy.rail.rewards

  let body
  if (loading) {
    body = (
      <div className="space-y-2" role="status" aria-label={copy.title}>
        <div className="h-6 w-24 animate-pulse rounded bg-portal-surface-muted-dark" />
        <div className="h-2 w-full animate-pulse rounded-full bg-portal-surface-muted-dark" />
      </div>
    )
  } else if (error) {
    body = <ErrorState onRetry={onRetry} />
  } else if (!rewards) {
    body = <p className="text-xs text-portal-structure-500 dark:text-portal-structure-300">{copy.pointsLabel}: 0</p>
  } else {
    body = (
      <>
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-2xl font-extrabold leading-none text-portal-structure dark:text-slate-100">
              {compactNumber(rewards.points)}
            </p>
            <p className="mt-1 text-[11px] text-portal-structure-400 dark:text-portal-structure-300">{copy.pointsLabel}</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-portal-accent/10 px-2 py-0.5 text-[10px] font-bold text-portal-accent">
            {fill(copy.levelLabel, { level: rewards.level })}
            <InfoTip text={discoverCopy.infoTips.rewardsLevel} />
          </span>
        </div>
        <p className="mt-3 text-[11px] font-medium text-portal-structure-500 dark:text-portal-structure-300">
          {fill(copy.levelLabel, { level: rewards.level })} • {fill(copy.toNextLevel, { percent: rewards.percentToNext })}
        </p>
        <div className="mt-1.5">
          <RailBar value={rewards.percentToNext} height={8} />
        </div>
        <div className="mt-3 flex items-center justify-between rounded-xl bg-portal-surface-muted px-3 py-2 dark:bg-portal-surface-muted-dark">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-portal-structure-500 dark:text-portal-structure-300">
            <Wallet className="h-3.5 w-3.5" aria-hidden="true" /> {copy.walletLabel}
          </span>
          <span className="text-sm font-bold text-portal-structure dark:text-slate-100">
            {compactNumber(rewards.walletBalance)}
          </span>
        </div>
      </>
    )
  }

  return (
    <RailCard>
      <RailHeading Icon={Gift}>{copy.title}</RailHeading>
      {body}
      <Link to="/rewards" className={linkMore}>
        {copy.viewRewards} <ChevronRight className="h-3.5 w-3.5" />
      </Link>
    </RailCard>
  )
}

function RailCollapsible({ Icon, title, children }) {
  const [open, setOpen] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true
    return window.matchMedia('(min-width: 1100px)').matches
  })
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between text-[10px] font-bold uppercase tracking-[0.16em] text-portal-structure-400 dark:text-portal-structure-300"
      >
        <span className="flex items-center gap-1.5">
          {Icon && <Icon className="h-3.5 w-3.5 text-portal-accent" aria-hidden="true" />}
          {title}
        </span>
        <ChevronRight className={`h-4 w-4 transition ${open ? 'rotate-90' : ''}`} aria-hidden="true" />
      </button>
      {open && <div className="mt-2">{children}</div>}
    </div>
  )
}

export function RailSuggestions({ communities, activities, loading, error, onRetry, onJoin }) {
  const copy = discoverCopy.rail.suggestions
  const communityCopy = discoverCopy.sections.communities
  const toast = useToast()
  const list = Array.isArray(communities) ? communities : []
  const [joinedIds, setJoinedIds] = useState(() => new Set(list.filter((c) => c?.joined).map((c) => c.id ?? c.name)))
  const [countDeltas, setCountDeltas] = useState({})
  const [pendingId, setPendingId] = useState(null)

  const handleJoin = async (hub) => {
    if (!COMMUNITY_JOIN_ENABLED) {
      toast.info(discoverCopy.toasts.joiningSoon)
      return
    }
    const id = hub.id ?? hub.name
    const wasJoined = joinedIds.has(id)
    const next = !wasJoined
    const base = Number(hub.memberCount ?? hub.people) || 0

    setJoinedIds((prev) => {
      const s = new Set(prev)
      if (next) s.add(id)
      else s.delete(id)
      return s
    })
    setCountDeltas((prev) => ({ ...prev, [id]: next ? 1 : -1 }))
    setPendingId(id)
    try {
      // Optimistic flip above; the server's authoritative total reconciles the
      // count. On rejection both the toggle and the count roll back.
      const result = onJoin
        ? await onJoin({ ...hub, joined: next })
        : next
          ? await joinHub(hub.name)
          : await leaveHub(hub.name)
      if (result && typeof result.members === 'number') {
        setCountDeltas((prev) => ({ ...prev, [id]: result.members - base }))
      }
      if (next) toast.success(communityCopy.joinedToast.replace('{name}', hub.name))
      else toast.info(communityCopy.leftToast.replace('{name}', hub.name))
    } catch {
      setJoinedIds((prev) => {
        const s = new Set(prev)
        if (next) s.delete(id)
        else s.add(id)
        return s
      })
      setCountDeltas((prev) => {
        const n = { ...prev }
        delete n[id]
        return n
      })
      toast.error(communityCopy.joinError)
    } finally {
      setPendingId(null)
    }
  }

  const hubs = (Array.isArray(communities) ? communities : []).slice(0, 2)
  const activityRows = (Array.isArray(activities) ? activities : []).slice(0, 2)

  if (loading) {
    return (
      <RailCard>
        <RailHeading Icon={Users}>{copy.communitiesTitle}</RailHeading>
        <div className="space-y-1.5" role="status" aria-label={copy.communitiesTitle}>
          {[0, 1].map((i) => (
            <div key={i} className="h-9 animate-pulse rounded-xl bg-portal-surface-muted-dark" />
          ))}
        </div>
      </RailCard>
    )
  }
  if (error) {
    return (
      <RailCard>
        <ErrorState onRetry={onRetry} />
      </RailCard>
    )
  }

  return (
    <RailCard className="space-y-4">
      <RailCollapsible Icon={Users} title={copy.communitiesTitle}>
        {hubs.length === 0 ? (
          <p className="text-xs text-portal-structure-500 dark:text-portal-structure-300">
            {discoverCopy.sections.communities.empty}
          </p>
        ) : (
          <div className="space-y-1">
            {hubs.map((hub) => {
              const id = hub.id ?? hub.name
              const joined = joinedIds.has(id)
              const count = Math.max(0, (Number(hub.memberCount ?? hub.people) || 0) + (countDeltas[id] || 0))
              return (
                <div key={id} className={rowClass}>
                  <img
                    src={hub.coverUrl || coverFor(hub.name)}
                    alt=""
                    loading="lazy"
                    className="h-9 w-9 shrink-0 rounded-lg object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-portal-structure dark:text-slate-100">{hub.name}</span>
                    <span className="text-[11px] text-portal-structure-400 dark:text-portal-structure-300">
                      {compactNumber(count)} {copy.members}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleJoin(hub)}
                    disabled={pendingId === id}
                    aria-pressed={joined}
                    className={[
                      'shrink-0 rounded-full px-3 py-1 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60',
                      joined
                        ? 'bg-[#FDECEE] text-[#B71C2C] hover:bg-[#FBD5D9]'
                        : 'border border-[#D92638] text-[#B71C2C] hover:bg-[#D92638] hover:text-white',
                    ].join(' ')}
                  >
                    {joined ? communityCopy.joined : copy.join}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </RailCollapsible>

      <RailCollapsible Icon={CalendarDays} title={copy.activitiesTitle}>
        {activityRows.length === 0 ? (
          <p className="text-xs text-portal-structure-500 dark:text-portal-structure-300">
            {discoverCopy.sections.activities.empty}
          </p>
        ) : (
          <div className="space-y-1">
            {activityRows.map((a) => {
              const { month, day } = dateBadge(a.startsAt)
              return (
                <Link key={a.id} to={`/experiences/browse/${a.id}`} className={rowClass}>
                  <span className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg bg-portal-accent text-white">
                    <span className="text-[8px] font-bold uppercase leading-none">{month}</span>
                    <span className="text-xs font-extrabold leading-tight">{day}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-portal-structure dark:text-slate-100">{a.title}</span>
                    <span className="mt-0.5 flex items-center gap-1 text-[11px] text-portal-structure-400 dark:text-portal-structure-300">
                      <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{a.locationName || 'Online'}</span>
                    </span>
                  </span>
                </Link>
              )
            })}
          </div>
        )}
      </RailCollapsible>
    </RailCard>
  )
}

// --- container --------------------------------------------------------------

export default function DiscoverRightRail({ user }) {
  const profileRes = useAsyncResource(() => getProfileSummary(user), [user])
  const { friends, loading: friendsLoading, error: friendsError, reload: reloadFriends } = useOnlineFriends()
  const conversationsRes = useAsyncResource(fetchConversations)
  const rewardsRes = useAsyncResource(getRewards)
  const hubsRes = useAsyncResource(getCommunities)
  const listingsRes = useAsyncResource(getActivities)

  const isPaid = String(user?.subscriptionTier || 'FREE').toUpperCase() !== 'FREE'
  const completion = Math.max(0, Math.min(100, Number(profileRes.data?.profileCompletion) || 0))
  const score = Math.max(0, Math.min(100, Number(profileRes.data?.overallCompatibility) || 0))

  const conversations = (() => {
    const { connections = [], summaries = [] } = conversationsRes.data || {}
    const byId = new Map(summaries.map((s) => [s.connectionId, s]))
    return connections
      .map((c) => {
        const sum = byId.get(c.connectionId)
        const last = sum?.lastMessage
        return {
          connectionId: c.connectionId,
          name: c.otherUser?.displayName || c.otherUser?.name || 'Member',
          avatarUrl: c.otherUser?.profileImage || c.otherUser?.avatarUrl,
          lastMessage: last?.content || '',
          time: last?.createdAt ? relativeTime(last.createdAt) : '',
          sortKey: last?.createdAt ? new Date(last.createdAt).getTime() : 0,
        }
      })
      .sort((a, b) => b.sortKey - a.sortKey)
  })()

  const rewards = rewardsRes.data
    ? {
        points: rewardsRes.data.points,
        level: rewardsRes.data.level,
        percentToNext: rewardsRes.data.nextLevelProgress,
        walletBalance: rewardsRes.data.walletBalance,
      }
    : null

  const communities = (Array.isArray(hubsRes.data) ? hubsRes.data : [])
    .slice()
    .sort((a, b) => b.memberCount - a.memberCount)

  const activities = (Array.isArray(listingsRes.data) ? listingsRes.data : [])
    .filter((a) => a.title && a.startsAt)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())

  return (
    <aside className="admin-scroll flex w-full shrink-0 flex-col gap-4 rail:max-h-full rail:w-80 rail:overflow-y-auto">
      <SectionBoundary>
        <ProfileRailCard user={user} score={score} completion={completion} />
      </SectionBoundary>
      <SectionBoundary>
        <RailQuickActions />
      </SectionBoundary>
      <SectionBoundary>
        <PromoCard isPaid={isPaid} />
      </SectionBoundary>
      <SectionBoundary>
        <OnlineFriendsCard
          friends={friends}
          loading={friendsLoading}
          error={friendsError}
          onRetry={reloadFriends}
        />
      </SectionBoundary>
      <SectionBoundary>
        <RecentConnectionsCard
          conversations={conversations}
          loading={conversationsRes.loading}
          error={conversationsRes.error}
          onRetry={conversationsRes.reload}
        />
      </SectionBoundary>
      <SectionBoundary>
        <RewardsSummaryCard
          rewards={rewards}
          loading={rewardsRes.loading}
          error={rewardsRes.error}
          onRetry={rewardsRes.reload}
        />
      </SectionBoundary>
      <SectionBoundary>
        <RailSuggestions
          communities={communities}
          activities={activities}
          loading={hubsRes.loading || listingsRes.loading}
          error={hubsRes.error || listingsRes.error}
          onRetry={() => { hubsRes.reload(); listingsRes.reload() }}
        />
      </SectionBoundary>
    </aside>
  )
}
