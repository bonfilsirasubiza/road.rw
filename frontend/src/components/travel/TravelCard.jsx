import { MapPin, ArrowRight, Users } from 'lucide-react'
import { autoImageFor, momentImage } from '../../utils/autoImage'

/**
 * One warm, photo-led travel card used across the Passport sections
 * (destinations, itineraries, deals). Fixed media aspect + `h-full` flex column
 * keeps every card in a row exactly the same size.
 */
export default function TravelCard({
  id,
  title,
  subtitle,
  badge,
  blurb,
  meta,
  price,
  priceSuffix,
  was,
  actionLabel = 'See more',
  onAction,
  testId = 'travel-card',
  actionTestId,
}) {
  return (
    <div
      data-testid={testId}
      className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-md ring-1 ring-slate-100 transition hover:-translate-y-1 hover:shadow-xl"
    >
      <div data-card-media className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        <img
          src={momentImage({ id, content: title })}
          alt={title}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110"
          onError={(ev) => {
            const fallback = autoImageFor({ id, category: 'TRAVEL', title })
            if (ev.currentTarget.src !== fallback) ev.currentTarget.src = fallback
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-900/25 via-transparent to-transparent" aria-hidden="true" />
        {badge && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-slate-900 shadow-sm ring-1 ring-slate-100 backdrop-blur">
            {badge}
          </span>
        )}
        {price != null && (
          <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-slate-900 shadow-sm ring-1 ring-slate-100 backdrop-blur">
            {price > 0 ? `₣${Number(price).toLocaleString('en-US')}${priceSuffix ? ` ${priceSuffix}` : ''}` : 'Free'}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        {subtitle && (
          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#E11D2E] ring-1 ring-red-100">
            <MapPin className="h-3 w-3" /> {subtitle}
          </span>
        )}
        <h3 className="mt-2 line-clamp-2 min-h-[2.75rem] text-base font-extrabold leading-snug text-slate-900">{title}</h3>
        {blurb && <p className="mt-1 flex-1 text-sm text-slate-600 line-clamp-2">{blurb}</p>}
        {meta && (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
            <Users className="h-3.5 w-3.5 text-slate-400" /> {meta}
          </p>
        )}
        {was != null && (
          <p className="mt-2 text-xs text-slate-400">
            was <span className="line-through">₣{Number(was).toLocaleString('en-US')}</span>
          </p>
        )}
        {onAction && (
          <button
            type="button"
            onClick={onAction}
            data-testid={actionTestId}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E11D2E] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#B71C2C]"
          >
            {actionLabel} <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  )
}
