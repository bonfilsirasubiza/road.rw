import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BadgeCheck, Check, Heart, MapPin, MoreHorizontal, Send } from 'lucide-react'
import { USE_MOCKS } from '../../config'
import { resolveMediaUrl } from '../../config/images'
import { imageFor, memberAvatars } from '../../utils/imageLibrary'
import { discoverCopy, fill } from '../../content/discoverCopy'
import { matchSentence } from '../../utils/discoverCards'

const focusRing =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-info-500 focus-visible:ring-offset-2'

const MARK_LABEL = { WEALTH: 'Wealth', GENEROUS: 'Generous', GENTLEMAN: 'Gentleman' }

/** Real photo when the member has one; a stable Unsplash avatar otherwise so a
 * card never renders as a bare initials block. Stock only in mocks. */
function photoFor(card) {
  if (card.photoUrl) return resolveMediaUrl(card.photoUrl)
  if (USE_MOCKS) return memberPhoto({ id: card.id, name: card.name })
  return imageFor(memberAvatars[card.name ? card.name.length % memberAvatars.length : 0], { w: 500, h: 560 }).src
}

/** Online fallback portrait shown if the primary photo fails to load. */
function fallbackPhotoFor(card) {
  return imageFor(memberAvatars[(card.name || card.id || '').length % memberAvatars.length], { w: 500, h: 560 }).src
}

function Marks({ marks }) {
  if (!marks.length) return null
  const shown = marks.slice(0, 2)
  const extra = marks.length - shown.length
  return (
    <span className="flex flex-wrap items-center gap-1">
      {shown.map((m) => (
        <span
          key={`${m.type}-${m.level}`}
          title={discoverCopy.marks.meaning[m.type] || m.type}
          className="inline-flex items-center gap-1 rounded-full bg-warning-100 px-2 py-0.5 text-[11px] font-semibold text-warning-500 dark:bg-warning-100/10"
        >
          {MARK_LABEL[m.type] || m.type}
          {m.type !== 'WEALTH' && m.level > 0 ? ` L${m.level}` : ''}
        </span>
      ))}
      {extra > 0 && (
        <span className="text-[11px] font-semibold text-portal-structure-400 dark:text-portal-structure-300">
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
  const menuRef = useRef(null)

  useEffect(() => {
    if (!menuOpen) return undefined
    const onDown = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false) }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [menuOpen])

  const sources = [photoFor(card), fallbackPhotoFor(card)].filter(Boolean)
  const imgSrc = sources[imgStep]
  const initials = initialsFor(card.name)
  const location = [card.city, card.country].filter(Boolean).join(', ')
  const subline = [card.age ? `${card.age}` : '', location].filter(Boolean).join(' · ')
  const sentence = matchSentence(card, copy, fill)
  const chips = card.sharedInterests.slice(0, 3)
  const sent = card.hello === 'sent' || card.hello === 'connected'
  const showScore = card.score != null

  return (
    <article
      data-testid="member-card"
      className="group/card flex h-[420px] flex-col overflow-hidden rounded-[20px] border border-portal-line bg-portal-surface p-3 shadow-portal-md transition duration-200 hover:-translate-y-1 hover:shadow-portal-lg dark:border-portal-line-dark dark:bg-portal-surface-dark"
    >
      <div className="relative h-[45%] w-full shrink-0">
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
                onError={() => setImgStep((s) => s + 1)}
                className="h-full w-full object-cover transition-transform duration-300 group-hover/card:scale-[1.04]"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-portal-accent/15 to-info-500/15 text-5xl font-extrabold text-portal-accent">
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
            className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-extrabold text-[#D3173F] shadow-sm backdrop-blur transition hover:bg-white ${focusRing}`}
          >
            {card.score}%<span className="font-semibold text-slate-500"> match</span>
          </button>
        )}

        {card.hasStory && (
          <span className="absolute right-3 top-3 rounded-full bg-info-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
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
            <h3 className="rd-person-name truncate text-lg font-bold tracking-tight text-portal-structure dark:text-slate-100">
              <Link to={`/member/${card.id}`} className={`rounded hover:text-[#D3173F] hover:underline ${focusRing}`}>
                {card.name}
              </Link>
            </h3>
            {subline && (
              <p className="mt-0.5 flex min-w-0 items-center gap-1 text-[13px] font-medium text-portal-structure-500 dark:text-portal-structure-300">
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
              onClick={() => setMenuOpen((v) => !v)}
              className={`flex h-9 w-9 items-center justify-center rounded-full text-portal-structure-500 transition hover:bg-portal-surface-muted dark:text-portal-structure-300 dark:hover:bg-portal-surface-muted-dark ${focusRing}`}
            >
              <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
            </button>
            {menuOpen && (
              <div role="menu" className="absolute right-0 z-30 mt-1 w-40 overflow-hidden rounded-xl border border-portal-line bg-portal-surface py-1 shadow-portal-lg dark:border-portal-line-dark dark:bg-portal-surface-dark">
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onBlock?.(card) }} className="block w-full px-3 py-2 text-left text-sm text-portal-structure hover:bg-portal-surface-muted dark:text-slate-200 dark:hover:bg-portal-surface-muted-dark">
                  {copy.block}
                </button>
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onReport?.(card) }} className="block w-full px-3 py-2 text-left text-sm text-portal-structure hover:bg-portal-surface-muted dark:text-slate-200 dark:hover:bg-portal-surface-muted-dark">
                  {copy.report}
                </button>
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onHide?.(card) }} className="block w-full px-3 py-2 text-left text-sm text-portal-structure hover:bg-portal-surface-muted dark:text-slate-200 dark:hover:bg-portal-surface-muted-dark">
                  {copy.hide}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-2">
          {card.verified && (
            <span aria-label={copy.verified} title={copy.verified} className="inline-flex items-center">
              <BadgeCheck className="h-4 w-4 text-info-500" strokeWidth={2.5} />
            </span>
          )}
          <Marks marks={card.marks} />
        </div>

        {sentence && <p className="mt-1.5 line-clamp-1 text-[13px] text-portal-structure-600 dark:text-slate-300">{sentence}</p>}

        {chips.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {chips.map((t) => (
              <span key={t} className="inline-flex items-center rounded-full bg-info-500/10 px-2.5 py-1 text-[11px] font-semibold text-info-500">
                {t}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto pt-2.5">
          <button
            type="button"
            disabled={sent || card.hello === 'connected'}
            onClick={() => onSayHello?.(card)}
            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold text-white transition disabled:opacity-90 ${sent ? 'bg-success-500' : 'bg-[#D3173F] hover:bg-[#B2133A]'} ${focusRing}`}
          >
            {sent ? <Check className="h-4 w-4" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
            {sent ? copy.helloSent : copy.sayHello}
          </button>
        </div>
      </div>
    </article>
  )
}
