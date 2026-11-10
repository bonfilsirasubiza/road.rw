import { MapPin, CalendarDays, ArrowRight, Users } from 'lucide-react'
import { autoImageFor, momentImage } from '../../utils/autoImage'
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

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onBook && onBook(e)}
      onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onBook && onBook(e) } }}
      aria-label={`View and book ${e.title || 'this event'}`}
      data-testid="event-card"
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2"
    >
      <div data-card-media className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <img
          src={momentImage({ id: e.id, content: e.title })}
          alt={e.title || 'Event'}
          className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110"
          loading="lazy"
          onError={(ev) => {
            const fallback = autoImageFor({ id: e.id, category: e.category, title: e.title })
            if (ev.currentTarget.src !== fallback) ev.currentTarget.src = fallback
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-900/25 via-transparent to-transparent" aria-hidden="true" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-slate-900 shadow-sm ring-1 ring-slate-100 backdrop-blur">
          <CalendarDays className="h-3.5 w-3.5 text-[#E11D2E]" /> {fmtDate(e.startsAt)}
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-slate-900 shadow-sm ring-1 ring-slate-100 backdrop-blur">
          {price > 0 ? `₣${fmtMoney(price)}` : 'Free'}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <span className="inline-flex w-fit rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#E11D2E] ring-1 ring-red-100">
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
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E11D2E] py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#B71C2C]"
        >
          Reserve your spot <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
