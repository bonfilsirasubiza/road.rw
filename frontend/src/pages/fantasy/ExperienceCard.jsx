import { Link } from 'react-router-dom'
import { Bookmark, MapPin, Users } from 'lucide-react'
import { SmartImage, Badge } from '../../components/ui'
import {
  PARTICIPATION_LABELS,
  STATUS_LABELS,
  STATUS_TONES,
  VISIBILITY_LABELS,
  budgetBand,
  coverAlt,
} from './labels'

export default function ExperienceCard({ exp, onSave, saving = false, reasons = null }) {
  const band = budgetBand(exp.budgetMinFrw, exp.budgetMaxFrw)
  const isOwner = exp.isOwner

  return (
    <article className="px-cine-card group flex h-full flex-col" data-px-reveal>
      <Link to={`/fantasy/experience/${exp.id}`} className="px-cine-media relative block">
        <SmartImage
          src={exp.coverImageUrl}
          alt={coverAlt(exp)}
          w={640}
          h={400}
          kind="place"
          name={exp.title}
          className="h-full w-full"
          imgClassName="group-hover:scale-[1.06]"
        />
        {isOwner && (
          <span className="absolute left-3 top-3 z-[2]">
            <Badge tone={STATUS_TONES[exp.status] || 'neutral'}>{STATUS_LABELS[exp.status] || exp.status}</Badge>
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand">{exp.categoryName}</Badge>
          {isOwner && <Badge tone="outline">{VISIBILITY_LABELS[exp.visibility]}</Badge>}
        </div>

        <Link to={`/fantasy/experience/${exp.id}`} className="line-clamp-1 text-base font-bold text-heading hover:underline">
          {exp.title}
        </Link>
        <p className="px-cine-copy line-clamp-2">{exp.intendedOutcome}</p>

        {reasons && reasons.length > 0 && (
          <p className="text-xs font-semibold text-brand-700">{reasons[0]}</p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-3 text-xs text-slate-500">
          {exp.locationCity && (
            <span className="inline-flex items-center gap-1">
              <MapPin size={13} aria-hidden="true" /> {exp.locationCity}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Users size={13} aria-hidden="true" /> {PARTICIPATION_LABELS[exp.participationType]}
          </span>
          {band && <span className="font-semibold">{band} <span className="opacity-70">(est.)</span></span>}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <Link
            to={`/fantasy/experience/${exp.id}`}
            className="px-cine-badge no-underline transition-transform hover:-translate-y-0.5"
          >
            View
          </Link>
          {onSave && (
            <button
              type="button"
              onClick={() => onSave(exp)}
              disabled={saving}
              aria-pressed={!!exp.saved}
              aria-label={exp.saved ? 'Remove from saved' : 'Save this idea'}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full ring-1 ring-inset transition-all duration-300 hover:-translate-y-0.5 disabled:opacity-50 ${
                exp.saved
                  ? 'bg-brand-50 text-brand-600 ring-brand-200 shadow-[0_12px_24px_-16px_rgba(216,15,69,0.85)]'
                  : 'bg-white text-slate-500 ring-line hover:text-heading hover:ring-brand-200 dark:bg-portal-surface-dark'
              }`}
            >
              <Bookmark size={15} fill={exp.saved ? 'currentColor' : 'none'} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
