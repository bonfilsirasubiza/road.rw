import { MapPin } from 'lucide-react'
import { autoImageFor } from '../../utils/autoImage'
import { formatPrice } from '../../api/experiences'
import { categoryLabel } from '../../lib/format'

/**
 * Compact, presentation-only experience card for the public browse grid.
 *
 * Fixed geometry (image on top at a locked aspect ratio, then the title, one
 * short line of copy, then a single row carrying category / location / price)
 * so a 3-up grid reads as an even, identical set of tiles rather than a ragged
 * wall of uneven cards. Light theme only — the browse page is a white surface.
 */
export default function ExperienceTile({ experience, onOpen }) {
  const { id, title, description, category, price, currency, locationName, virtual } = experience || {}

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onOpen?.(experience)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen?.(experience)
        }
      }}
      aria-label={`Open ${title || 'this experience'}`}
      data-experience-card
      className="group flex h-[340px] w-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-slate-300 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2"
    >
      <div className="relative h-[180px] w-full shrink-0 overflow-hidden bg-slate-100">
        <img
          src={autoImageFor({ id, category, title })}
          alt={title || 'Experience'}
          className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.display = 'none'
          }}
        />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#E11D2E] shadow-sm ring-1 ring-slate-100">
          {virtual ? 'Online · ' : ''}
          {categoryLabel(category)}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 text-base font-bold leading-snug text-slate-900">{title}</h3>
        <p className="mt-1 line-clamp-1 text-sm text-slate-500">{description}</p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <span className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
            <span className="shrink-0 font-semibold text-[#E11D2E]">{categoryLabel(category)}</span>
            <span className="shrink-0 text-slate-300">·</span>
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="truncate">{locationName || 'Location on confirmation'}</span>
          </span>
          <span className="shrink-0 text-sm font-bold text-slate-900">{formatPrice(price, currency)}</span>
        </div>
      </div>
    </article>
  )
}
