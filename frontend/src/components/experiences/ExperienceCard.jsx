import { MapPin, ArrowRight, ShieldCheck } from 'lucide-react'
import { useTheme } from '../../theme/ThemeContext'
import { autoImageFor } from '../../utils/autoImage'
import { formatPrice } from '../../api/experiences'
import { categoryLabel } from '../../lib/format'

export default function ExperienceCard({ experience, onLearnMore, onBook }) {
  const { theme } = useTheme()
  const d = theme === 'dark'
  const { id, title, description, category, price, currency, locationName, provider, slots, virtual } = experience || {}
  const available = Array.isArray(slots) ? slots.filter((s) => !s.locked).length : 0

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onLearnMore && onLearnMore(experience)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onLearnMore && onLearnMore(experience) } }}
      aria-label={`View details for ${title || 'this experience'}`}
      className={`group flex cursor-pointer flex-col overflow-hidden rounded-2xl transition-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
        d ? 'bg-night-800 shadow-sm ring-1 ring-white/5 hover:shadow-md hover:ring-white/15' : 'border border-slate-100 bg-white shadow-sm hover:shadow-md'
      }`}
    >
      <div data-card-media className={`relative aspect-[4/3] w-full overflow-hidden ${d ? 'bg-night-700' : 'bg-slate-100'}`}>
        <img
          src={autoImageFor({ id, category, title })}
          alt={title || 'Experience'}
          className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110"
          loading="lazy"
          onError={(e) => { e.currentTarget.style.display = 'none' }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-900/25 via-transparent to-transparent" aria-hidden="true" />
        <span
          className="absolute left-3 top-3 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wide backdrop-blur"
          style={{ background: 'rgba(0,0,0,0.55)' }}
        >
          <span className="font-bold text-white">{(virtual ? 'Online · ' : '') + categoryLabel(category)}</span>
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-slate-900 shadow-sm ring-1 ring-slate-100 backdrop-blur">
          {formatPrice(price, currency)}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2">
          {provider?.businessName && (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-rose-100 to-rose-50 text-[10px] font-extrabold text-rose-700 ring-1 ring-rose-200">
              {provider.businessName.slice(0, 2).toUpperCase()}
            </span>
          )}
          <p className={`flex min-w-0 items-center gap-1 text-xs font-medium ${d ? 'text-slate-400' : 'text-slate-500'}`}>
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
            <span className="truncate">{provider?.businessName || 'Verified provider'}</span>
          </p>
        </div>
        <h3 className={`mt-2 line-clamp-2 min-h-[2.75rem] text-base font-extrabold leading-snug ${d ? 'text-white' : 'text-slate-900'}`}>{title}</h3>
        <p className={`mt-0.5 flex items-center gap-1 text-xs ${d ? 'text-slate-400' : 'text-slate-500'}`}>
          <MapPin className={`h-3.5 w-3.5 ${d ? 'text-slate-500' : 'text-slate-400'}`} /> {locationName || 'Location on confirmation'}
        </p>
        <p className={`mt-2 flex-1 text-sm line-clamp-2 ${d ? 'text-slate-300' : 'text-slate-600'}`}>{description}</p>

        <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
          {available > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 ring-1 ring-emerald-200">
              {available} slot{available === 1 ? '' : 's'} open
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-700 ring-1 ring-amber-200">
              No open slots
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); (onBook || onLearnMore)?.(experience) }}
          data-testid="experience-book"
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E11D2E] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#C21727] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
          disabled={available === 0}
        >
          Book experience <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}