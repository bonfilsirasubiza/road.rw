import { FlaskConical } from 'lucide-react'

/**
 * Marks a card as demo content.
 *
 * Sample cards carry real-looking numbers and real-looking photos, so without
 * an explicit marker a visitor could believe a fictional member exists or that
 * they can book a fictional event. Every card that reads SAMPLE_* data renders
 * this badge, and the sample join action routes to registration instead of a
 * booking flow -- so nothing here is actionable as if it were real.
 */
export default function SampleBadge({ className = '', label = 'Sample' }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 ${className}`}
      title="Demo content for layout preview — not a real member or booking"
    >
      <FlaskConical className="h-2.5 w-2.5" aria-hidden="true" />
      {label}
    </span>
  )
}