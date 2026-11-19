import { useState } from 'react'
import { Check, Heart, MapPin, MessageCircle, Share2, UserRound, ShieldCheck, Leaf, Flame, Trophy } from 'lucide-react'
import { resolveMediaUrl } from '../../config/images'
import { fill, matchesCopy } from '../../content/matchesCopy'
import { CONNECT } from '../../utils/connectState'
import SmartImage from '../ui/SmartImage'

const BODY_FONT = '"Plus Jakarta Sans", "DM Sans", ui-sans-serif, system-ui, sans-serif'

const R = 24
const CIRC = 2 * Math.PI * R

function stableAvatar(id) {
  const value = String(id ?? '')
  let hash = 0
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) >>> 0
  return `https://i.pravatar.cc/240?img=${(hash % 70) + 1}`
}

function CompatibilityRing({ value }) {
  const pct = Math.max(0, Math.min(100, Number(value || 0)))
  return (
    <div
      data-testid="match-compatibility"
      data-value={pct}
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/95 shadow-md ring-1 ring-black/5"
    >
      <svg viewBox="0 0 56 56" className="h-14 w-14 -rotate-90" aria-hidden="true">
        <circle cx="28" cy="28" r={R} fill="none" stroke="var(--px-line)" strokeWidth="5" />
        <circle
          cx="28"
          cy="28"
          r={R}
          fill="none"
            stroke="var(--px-red)"

          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={CIRC}
          strokeDashoffset={CIRC * (1 - pct / 100)}
        />
      </svg>
      <span className="absolute text-[12px] font-extrabold text-[#B71C2C]">{pct}%</span>
    </div>
  )
}

/**
 * Section 7 — Matches card.
 *
 * Displays photo, name, age, location, bio, shared interests, tick badges
 * (Road Manager blue, Wealth leaf, Generous yellow, Gentleman green) and social
 * actions (Like, Comment, Share, Follow, Subscribe) with counters.
 *
 * Replaces the old "Connect" label with "Follow" everywhere.
 */
export default function MatchCard({ match, liked = false, connectState = CONNECT.NONE, busy = false, onLike, onShare, onView, onConnect }) {
  const copy = matchesCopy.grid
  const [commentOpen, setCommentOpen] = useState(false)
  const [commentDraft, setCommentDraft] = useState('')
  const [commentCount, setCommentCount] = useState(match.commentCount || 0)
  const photo = match.photoUrl ? resolveMediaUrl(match.photoUrl) : stableAvatar(match.id)
  const location = [match.city, match.country].filter(Boolean).join(', ')
  const shared = match.sharedInterests.length > 0
    ? fill(copy.shared, { list: match.sharedInterests.slice(0, 3).join(', ') })
    : copy.noShared
  const following = connectState === CONNECT.REQUESTED || connectState === CONNECT.CONNECTED
  const likeTotal = (match.likeCount || 0) + (liked ? 1 : 0)
  const followTotal = (match.followCount || 0) + (following ? 1 : 0)

  const submitComment = (event) => {
    event.preventDefault()
    if (!commentDraft.trim()) return
    setCommentCount((count) => count + 1)
    setCommentDraft('')
    setCommentOpen(false)
  }

  const badges = match.badges || []
  const blueTick = badges.some((b) => b.code === 'road_manager') || match.blueTick
  const leafTick = badges.some((b) => b.code === 'wealth')
  const yellowTick = badges.some((b) => b.code === 'generous')
  const greenTick = badges.some((b) => b.code === 'gentleman')

  return (
    <article
      data-testid="match-card"
      data-px-reveal
      className="px-cine-card group flex flex-col overflow-hidden"
      style={{ fontFamily: BODY_FONT }}
    >
      <div className="px-cine-media relative h-56 w-full">
        <SmartImage
          src={photo}
          kind="person"
          name={match.name}
          alt={match.name}
          w={640}
          h={560}
          className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent" aria-hidden="true" />

        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <span
            className={`px-cine-badge inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm ${
              match.isOnline ? 'text-[#B71C2C]' : 'text-slate-600'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${match.isOnline ? 'bg-[#E11D2E]' : 'bg-slate-400'}`}
              aria-hidden="true"
            />
            {match.isOnline ? copy.online : copy.offline}
          </span>
          <CompatibilityRing value={match.compatibility} />
        </div>

        <div className="absolute inset-x-0 bottom-0 space-y-1 p-3 pt-8">
          <div className="flex min-w-0 items-center gap-1.5">
            <h3 className="truncate text-lg font-semibold leading-tight text-white drop-shadow-sm">
              {match.name}{match.age ? `, ${match.age}` : ''}
            </h3>
            {match.verified && (
              <ShieldCheck className="h-4 w-4 shrink-0 text-white drop-shadow-sm" aria-label={copy.verified} />
            )}
          </div>
          {location && (
            <p className="flex items-center gap-1 truncate text-[12px] text-white/85">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {location}
            </p>
          )}
          {(blueTick || leafTick || yellowTick || greenTick) && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {blueTick && (
                <BadgePill icon={<ShieldCheck className="h-3 w-3" />} label="Road Manager" color="text-blue-600" bg="bg-blue-50" />
              )}
              {leafTick && (
                <BadgePill icon={<Leaf className="h-3 w-3" />} label="Wealth" color="text-emerald-600" bg="bg-emerald-50" />
              )}
              {yellowTick && (
                <BadgePill icon={<Flame className="h-3 w-3" />} label="Generous" color="text-amber-600" bg="bg-amber-50" />
              )}
              {greenTick && (
                <BadgePill icon={<Trophy className="h-3 w-3" />} label="Gentleman" color="text-green-600" bg="bg-green-50" />
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <p className="line-clamp-1 text-[12px] font-medium text-slate-500">{shared}</p>
        {match.bio && (
          <p className="mt-1 line-clamp-2 text-[11px] text-slate-600">{match.bio}</p>
        )}
        {match.interests.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {match.interests.slice(0, 3).map((tag) => (
              <span key={tag} className="px-cine-badge rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-[#B71C2C]">
                {tag}
              </span>
            ))}
          </div>
        )}

        <div
          data-testid="match-stats"
          className="mt-2 grid grid-cols-4 gap-1 text-[10px] text-slate-500 font-medium pt-2 border-t border-slate-200/60 bg-slate-50/50"
        >
          <div className="flex flex-col items-center">
            <span className="font-bold text-slate-700 block">{likeTotal}</span>
            <span>likes</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="font-bold text-slate-700 block">{commentCount}</span>
            <span>comments</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="font-bold text-slate-700 block">{match.subscribeCount || 0}</span>
            <span>subscribers</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="font-bold text-slate-700 block">{followTotal}</span>
            <span>follows</span>
          </div>
        </div>

        {commentOpen && (
          <form onSubmit={submitComment} className="mt-2 flex items-center gap-1.5">
            <label htmlFor={`match-comment-${match.id}`} className="sr-only">
              {copy.commentPlaceholder}
            </label>
            <input
              id={`match-comment-${match.id}`}
              data-testid="match-comment-input"
              value={commentDraft}
              onChange={(event) => setCommentDraft(event.target.value)}
              placeholder={copy.commentPlaceholder}
              className="min-w-0 flex-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[12px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#E11D2E]"
            />
            <button
              type="submit"
              data-testid="match-comment-post"
              disabled={!commentDraft.trim()}
              className="inline-flex h-8 shrink-0 items-center justify-center rounded-full bg-[#E11D2E] px-3 text-[11px] font-bold text-white transition hover:bg-[#B71C2C] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {copy.commentPost}
            </button>
          </form>
        )}

        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="match-like"
              aria-pressed={liked}
              aria-label={liked ? copy.liked : copy.like}
              onClick={() => onLike?.(match)}
              className={`inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-full px-2.5 text-[12px] font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2 ${
                liked ? 'bg-[#E11D2E] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} aria-hidden="true" />
              <span className="text-[10px]">{likeTotal}</span>
            </button>
            <button
              type="button"
              data-testid="match-comment"
              aria-label={copy.commentPlaceholder}
              aria-expanded={commentOpen}
              onClick={() => setCommentOpen((open) => !open)}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2 ${
                commentOpen ? 'bg-[#FDECEE] text-[#B71C2C]' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="match-share"
              aria-label="Share"
              onClick={() => onShare?.(match)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            data-testid="match-view"
            onClick={() => onView?.(match)}
            className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12px] font-bold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2"
          >
            <UserRound className="h-4 w-4" aria-hidden="true" />
            {copy.viewProfile}
          </button>
        </div>

        <button
          type="button"
          data-testid="match-follow"
          data-state={connectState}
          aria-pressed={following}
          disabled={busy}
          onClick={() => onConnect?.(match)}
          className={`mt-2 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full text-[13px] font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 ${
            following
              ? 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
              : 'bg-[#E11D2E] text-white hover:bg-[#B71C2C]'
          }`}
        >
          {following && <Check className="h-4 w-4" aria-hidden="true" />}
          {following ? copy.following : copy.follow}
        </button>
      </div>
    </article>
  )
}

function BadgePill({ icon, label, color, bg }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-black/5 ${color} ${bg}`}
    >
      <span className={`h-2 w-2 shrink-0 ${color}`}>{icon}</span>
      {label}
    </span>
  )
}
