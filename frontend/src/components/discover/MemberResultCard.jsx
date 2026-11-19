import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, Heart, MapPin, MoreHorizontal, Send } from 'lucide-react'
import { initialsFor, resolveMediaUrl } from '../../config/images'
import { discoverCopy, fill } from '../../content/discoverCopy'
import { matchSentence } from '../../utils/discoverCards'
import HelloModal from './HelloModal'

const BODY_FONT = '"Plus Jakarta Sans", "DM Sans", ui-sans-serif, system-ui, sans-serif'

const focusRing =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2'

const MARK_LABEL = {
  WEALTH: 'Wealth',
  GENEROUS: 'Generous',
  GENTLEMAN: 'Gentleman',
  ROAD_MANAGER: 'Road Manager',
}

function stableAvatar(id) {
  const value = String(id ?? '')
  let hash = 0
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) >>> 0
  return `https://i.pravatar.cc/240?img=${(hash % 70) + 1}`
}

function Marks({ marks = [], roadManager = false }) {
  const rows = [
    ...marks,
    ...(roadManager && !marks.some((mark) => String(mark.type || '').toUpperCase() === 'ROAD_MANAGER')
      ? [{ type: 'ROAD_MANAGER', level: 0 }]
      : []),
  ]
  if (!rows.length) return null
  const shown = rows.slice(0, 3)
  const extra = rows.length - shown.length
  return (
    <span className="flex flex-wrap items-center gap-1">
      {shown.map((mark) => {
        const label = String(mark.type || '').toUpperCase()
        return (
          <span
            key={`${mark.type}-${mark.level}`}
            title={discoverCopy.marks.meaning[label] || MARK_LABEL[label] || mark.type}
            className="inline-flex items-center gap-1 rounded-full bg-[#FFF1F3] px-2 py-0.5 text-[11px] font-semibold text-[#B71C2C]"
          >
            {MARK_LABEL[label] || mark.type}
            {label !== 'WEALTH' && mark.level > 0 ? ` L${mark.level}` : ''}
          </span>
        )
      })}
      {extra > 0 && (
        <span className="text-[11px] font-semibold text-slate-500">
          {fill(discoverCopy.people.more, { count: extra })}
        </span>
      )}
    </span>
  )
}

export default function MemberResultCard({
  card,
  liked = false,
  liking = false,
  onSayHello,
  onLike,
  onDetail,
  onBlock,
  onReport,
  onHide,
}) {
  const copy = discoverCopy.people
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [imgStep, setImgStep] = useState(0)
  const [helloTarget, setHelloTarget] = useState(null)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!menuOpen) return undefined
    const onDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [menuOpen])

  useEffect(() => { setImgStep(0) }, [card.id, card.photoUrl])

  const sources = card.photoUrl
    ? [resolveMediaUrl(card.photoUrl), stableAvatar(card.id)]
    : [stableAvatar(card.id)]
  const imgSrc = sources[imgStep]
  const initials = initialsFor(card.name)
  const location = [card.city, card.country].filter(Boolean).join(', ')
  const subline = [card.age ? `${card.age}` : '', location].filter(Boolean).join(' · ')
  const sentence = matchSentence(card, copy, fill)
  const chips = (card.sharedInterests || []).slice(0, 3)
  const sent = card.hello === 'sent' || card.hello === 'connected'
  const connected = card.hello === 'connected' || card.connected === true
  const showScore = card.score != null

  return (
    <article
      data-testid="member-card"
      data-px-reveal
      className="px-cine-card group/card flex h-[420px] flex-col overflow-hidden p-3"
      style={{ fontFamily: BODY_FONT }}
    >
      <div className="px-cine-media relative h-[45%] w-full shrink-0">
        <button
          type="button"
          onClick={() => navigate(`/member/${card.id}`)}
          aria-label={card.hasStory ? fill(discoverCopy.sections.stories.open, { name: card.name }) : card.name}
          className={`block h-full w-full overflow-hidden rounded-2xl ${focusRing}`}
        >
          <span className="relative block h-full w-full">
            {imgSrc ? (
              <img
                src={imgSrc}
                alt=""
                loading="lazy"
                onError={() => setImgStep((step) => step + 1)}
                className="h-full w-full object-cover transition-transform duration-300 group-hover/card:scale-[1.04]"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#FFF1F3] to-slate-100 text-5xl font-extrabold text-[#B71C2C]">
                {initials}
              </span>
            )}
          </span>
        </button>

        {showScore && (
          <button
            type="button"
            onClick={() => onDetail?.(card)}
            aria-label={fill(copy.seeWhy, { name: card.name })}
            title={copy.whyLabel}
            className={`px-cine-badge absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold text-[#D3173F] shadow-sm backdrop-blur ${focusRing}`}
          >
            {card.score}%<span className="font-semibold text-slate-500"> match</span>
          </button>
        )}

        {card.hasStory && (
          <span className="px-cine-badge absolute right-3 top-3 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
            {discoverCopy.sections.stories.story}
          </span>
        )}

        <div className="absolute bottom-3 right-3 flex items-center gap-2">
          <button
            type="button"
            aria-pressed={liked}
            aria-label={fill(liked ? copy.liked : copy.like, { name: card.name })}
            title={fill(liked ? copy.liked : copy.like, { name: card.name })}
            disabled={liked || liking}
            onClick={() => onLike?.(card)}
            className={`flex h-10 w-10 items-center justify-center rounded-full shadow-sm backdrop-blur transition active:scale-90 disabled:cursor-default ${liked ? 'bg-[#D3173F] text-white' : 'bg-white/90 text-[#D3173F] hover:bg-white'} ${focusRing}`}
          >
            {liking ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <Heart className={`h-4 w-4 ${liked ? 'fill-white' : ''}`} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <div className="flex h-[55%] min-h-0 flex-col pt-2.5">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="rd-person-name truncate text-lg font-bold tracking-tight text-slate-900">
              <Link to={`/member/${card.id}`} className={`rounded hover:text-[#D3173F] hover:underline ${focusRing}`}>
                {card.name}
              </Link>
            </h3>
            {subline && (
              <p className="mt-0.5 flex min-w-0 items-center gap-1 text-[13px] font-medium text-slate-500">
                <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{subline}</span>
              </p>
            )}
          </div>

          <div ref={menuRef} className="relative shrink-0">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={copy.menu}
              onClick={() => setMenuOpen((open) => !open)}
              className={`flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 ${focusRing}`}
            >
              <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
            </button>
            {menuOpen && (
              <div role="menu" className="absolute right-0 z-30 mt-1 w-40 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onBlock?.(card) }} className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
                  {copy.block}
                </button>
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onReport?.(card) }} className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
                  {copy.report}
                </button>
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onHide?.(card) }} className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
                  {copy.hide}
                </button>
              </div>
            )}
          </div>
        </div>

        <span className="mt-1 inline-flex w-fit items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600">
          {connected ? 'Connected' : sent ? 'Hello sent' : 'Not connected yet'}
        </span>

        <div className="mt-1 flex flex-wrap items-center gap-2">
          {card.verified && (
            <span aria-label={copy.verified} title={copy.verified} className="inline-flex items-center rounded-full bg-[#EAF8F1] px-2 py-0.5 text-[11px] font-semibold text-[#146B4A]">
              Verified
            </span>
          )}
          <Marks marks={card.marks} roadManager={card.roadManager} />
        </div>

        {sentence && <p className="mt-1.5 line-clamp-1 text-[13px] text-slate-600">{sentence}</p>}

        {card.intention && (
          <p className="mt-1 line-clamp-1 text-[11px] font-semibold text-[#B71C2C]">Looking for {card.intention}</p>
        )}

        {chips.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {chips.map((interest) => (
              <span key={interest} className="inline-flex items-center rounded-full bg-[#FFF1F3] px-2.5 py-1 text-[11px] font-semibold text-[#B71C2C]">
                {interest}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto pt-2.5">
          <button
            type="button"
            disabled={sent || card.hello === 'connected'}
            onClick={() => setHelloTarget(card)}
            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold text-white transition disabled:opacity-90 ${sent ? 'bg-[#146B4A]' : 'bg-[#D3173F] hover:bg-[#B2133A]'} ${focusRing}`}
          >
            {sent ? <Check className="h-4 w-4" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
            {sent ? copy.helloSent : copy.sayHello}
          </button>
        </div>
      </div>

      {helloTarget && (
        <HelloModal
          candidate={helloTarget}
          onClose={() => setHelloTarget(null)}
          onPaid={() => onSayHello?.(helloTarget)}
        />
      )}
    </article>
  )
}
