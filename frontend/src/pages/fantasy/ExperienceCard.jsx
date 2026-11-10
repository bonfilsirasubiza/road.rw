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

/**
 * One experience idea. Equal height in a responsive 1/2/3-column grid.
 * Budget (when present) is always labelled an estimate — this is never a price.
 */
export default function ExperienceCard({ exp, onSave, saving = false, reasons = null }) {
  const band = budgetBand(exp.budgetMinFrw, exp.budgetMaxFrw)
  const isOwner = exp.isOwner

  return (
    <article className="group flex flex-col overflow-hidden rounded-portal-card bg-white ring-1 ring-line transition-shadow hover:shadow-md dark:bg-portal-surface-dark dark:ring-portal-line-dark">
      <Link to={`/fantasy/experience/${exp.id}`} className="relative block aspect-[16/10] overflow-hidden">
        <SmartImage
          src={exp.coverImageUrl}
          alt={coverAlt(exp)}
          w={640}
          h={400}
          kind="place"
          name={exp.title}
          className="h-full w-full"
          imgClassName="group-hover:scale-[1.03]"
        />
        {isOwner && (
          <span className="absolute left-2 top-2">
            <Badge tone={STATUS_TONES[exp.status] || 'neutral'}>{STATUS_LABELS[exp.status] || exp.status}</Badge>
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <Badge tone="brand">{exp.categoryName}</Badge>
          {isOwner && <Badge tone="outline">{VISIBILITY_LABELS[exp.visibility]}</Badge>}
        </div>

        <Link to={`/fantasy/experience/${exp.id}`} className="line-clamp-1 font-bold text-heading hover:underline">
          {exp.title}
        </Link>
        <p className="line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{exp.intendedOutcome}</p>

        {reasons && reasons.length > 0 && (
          <p className="text-xs font-medium text-brand-600">{reasons[0]}</p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs text-slate-500 dark:text-slate-400">
          {exp.locationCity && (
            <span className="inline-flex items-center gap-1">
              <MapPin size={13} aria-hidden="true" /> {exp.locationCity}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Users size={13} aria-hidden="true" /> {PARTICIPATION_LABELS[exp.participationType]}
          </span>
          {band && <span className="font-medium">{band} <span className="opacity-70">(est.)</span></span>}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <Link
            to={`/fantasy/experience/${exp.id}`}
            className="inline-flex h-8 items-center rounded-full bg-[#0A0A0A] px-3 text-xs font-semibold text-white hover:opacity-90"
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
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full ring-1 ring-inset transition-colors disabled:opacity-50 ${
                exp.saved
                  ? 'bg-brand-50 text-brand-600 ring-brand-200'
                  : 'bg-white text-slate-500 ring-line hover:text-heading dark:bg-portal-surface-dark'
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
