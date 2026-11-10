import { CheckCircle2, Radio, Flame } from 'lucide-react'

const PALETTE = {
  success: { text: 'text-portal-success-700', bg: 'bg-portal-success/10', dot: 'bg-portal-success', border: 'border-portal-success/25' },
  warning: { text: 'text-portal-warning-700', bg: 'bg-portal-warning/10', dot: 'bg-portal-warning', border: 'border-portal-warning/25' },
  danger:  { text: 'text-portal-error-700',   bg: 'bg-portal-error/10',   dot: 'bg-portal-error',   border: 'border-portal-error/25' },
  info:    { text: 'text-portal-accent',      bg: 'bg-portal-accent/10',  dot: 'bg-portal-accent',  border: 'border-portal-accent/25' },
  neutral: { text: 'text-portal-structure-600', bg: 'bg-portal-structure/10', dot: 'bg-portal-structure-400', border: 'border-portal-structure/20' },
  primary: { text: 'text-primary',            bg: 'bg-primary/10',        dot: 'bg-primary',        border: 'border-primary/25' },
  brand:   { text: 'text-red-700',            bg: 'bg-red-50',            dot: 'bg-red-500',        border: 'border-red-200' },
  accent:  { text: 'text-portal-accent-600',  bg: 'bg-portal-accent/10',  dot: 'bg-portal-accent',  border: 'border-portal-accent/25' },
  alert:   { text: 'text-portal-accent-700',  bg: 'bg-portal-accent/10',  dot: 'bg-portal-accent',  border: 'border-portal-accent/25' },
}

const STATUS_MAP = {
  active: 'success', verified: 'success', approved: 'success', paid: 'success',
  completed: 'success', resolved: 'success', accepted: 'success', delivered: 'success',
  online: 'success', open: 'success', published: 'success', enabled: 'success',
  pending: 'warning', processing: 'warning', review: 'warning', maybe_later: 'warning',
  suspended: 'danger', blocked: 'danger', banned: 'danger', declined: 'danger',
  rejected: 'danger', failed: 'danger', refunded: 'warning', cancelled: 'danger',
  closed: 'danger', flagged: 'danger', disabled: 'neutral', offline: 'neutral',
  unverified: 'warning', inactive: 'neutral', seeding: 'warning', draft: 'neutral',
  pending_admin_review: 'warning', pending_review: 'warning', review_required: 'warning',
  // contextual portal states
  matched: 'accent', matching: 'accent', pending_match: 'accent', urgent: 'alert',
}

const PREFIX_ICON = {
  verified: CheckCircle2,
  online: Radio,
  urgent: Flame,
}

/**
 * Contextual status pill.
 * • Verified → filled green check chip
 * • Online   → pulsing emerald dot
 * • Match%   → `percent` prop renders a compact confidence chip
 * Soft background tints complement the 10% accent budget without clutter.
 */
export default function StatusBadge({ status = 'neutral', dot = true, label, percent, tone, className = '' }) {
  const key = String(status).toLowerCase()
  const paletteKey =
    tone ||
    STATUS_MAP[key] ||
    (typeof PALETTE[key] !== 'undefined' ? key : 'neutral')
  const p = PALETTE[paletteKey] || PALETTE.neutral
  const PrefixIcon = PREFIX_ICON[key]

  const text = label || String(status).replace(/_/g, ' ')
  const isVerified = key === 'verified'
  const isOnline = key === 'online'

  if (percent != null) {
    const pct = Number(percent)
    const strong = pct >= 80
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
          strong ? PALETTE.accent.bg + ' ' + PALETTE.accent.text + ' ' + PALETTE.accent.border
                 : PALETTE.neutral.bg + ' ' + PALETTE.neutral.text + ' ' + PALETTE.neutral.border
        } ${className}`}
        title={`Match confidence ${pct}%`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${strong ? PALETTE.accent.dot : PALETTE.neutral.dot}`} />
        {pct}%
      </span>
    )
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${p.bg} ${p.text} ${p.border} ${className}`}
    >
      {PrefixIcon && (
        <PrefixIcon
          size={13}
          className={isOnline ? 'text-portal-success animate-pulse' : 'text-portal-success'}
          aria-hidden="true"
        />
      )}
      {dot && !PrefixIcon && (
        <span className={`h-1.5 w-1.5 rounded-full ${p.dot} ${isOnline ? 'animate-pulse' : ''}`} />
      )}
      {isVerified ? 'Verified' : text}
    </span>
  )
}