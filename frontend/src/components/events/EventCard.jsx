import { MapPin, CalendarDays, ArrowRight, Users } from 'lucide-react'
import { autoImageFor } from '../../utils/autoImage'
import { categoryLabel } from '../../lib/format'

const fmtDate = (iso) => {
  if (!iso) return 'Date TBA'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Date TBA'
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
    + ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

const fmtMoney = (v) => Number(v || 0).toLocaleString('en-US')

/** The price the member actually pays after any Road Status discount. */
export const payableFor = (e) =>
  Number(e?.discountedPrice != null ? e.discountedPrice : e?.price || 0)

export default function EventCard({ event, onBook }) {
  const e = event || {}
  const price = payableFor(e)
  const spotsLeft = Math.max(0, Number(e.capacity || 0) - Number(e.bookedCount || 0))
  const fallbackImage = autoImageFor({ id: e.id, category: e.category, title: e.title })
  const eventImage = e.cover || e.image || fallbackImage

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onBook && onBook(e)}
      onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onBook && onBook(e) } }}
      aria-label={`View and book ${e.title || 'this event'}`}
      data-testid="event-card"
      className="px-cine-card group flex h-full cursor-pointer flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2"
    >
      <div data-card-media className="px-cine-media">
        <img
          src={eventImage}
          alt={e.title || 'Event'}
          className="absolute inset-0"
          loading="lazy"
          onError={(ev) => {
            if (ev.currentTarget.getAttribute('src') !== fallbackImage) ev.currentTarget.src = fallbackImage
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-900/25 via-transparent to-transparent" aria-hidden="true" />
        <span className="px-cine-badge absolute left-3 top-3 shadow-sm backdrop-blur">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /> {fmtDate(e.startsAt)}
        </span>
        <span className="px-cine-badge absolute right-3 top-3 shadow-sm backdrop-blur">
          {price > 0 ? `₣${fmtMoney(price)}` : 'Free'}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <span className="px-cine-badge">
          {categoryLabel(e.category)}
        </span>
        <h3 className="mt-2 line-clamp-2 min-h-[2.75rem] text-base font-extrabold leading-snug text-slate-900">{e.title}</h3>
        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5 text-slate-400" /> {[e.venue, e.city].filter(Boolean).join(' · ') || 'Location on ticket'}
        </p>
        <p className="mt-2 flex-1 text-sm line-clamp-2 text-slate-600">{e.description}</p>

        <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 ring-1 ring-emerald-200">
            <Users className="h-3 w-3" /> {spotsLeft} spot{spotsLeft === 1 ? '' : 's'} left
          </span>
        </div>

        <button
          type="button"
          onClick={(ev) => { ev.stopPropagation(); onBook && onBook(e) }}
          data-testid="event-book"
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E0123F] to-[#B8002F] py-2.5 text-sm font-bold text-white shadow-sm transition hover:from-[#D61C38] hover:to-[#9E0027] active:scale-95"
        >
          Reserve your spot <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
