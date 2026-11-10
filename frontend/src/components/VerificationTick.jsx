import { BadgeCheck, Check } from 'lucide-react'

/**
 * The one verification indicator used by every member surface — profile, chat
 * list, chat header, message attribution and person cards.
 *
 * It renders strictly from server state and never from a prop the caller
 * hard-codes, so a member cannot be shown a tick they have not earned:
 *
 *   blueTick    the Road Manager entitlement (Platinum + an active paid
 *               subscription), computed server-side by AccessFormulaService.
 *               Rendered as the blue tick.
 *   verified     identity verification (email/phone OTP or an approved
 *               identity submission). Rendered as a plain green check, and
 *               suppressed when the blue tick is already shown so a Road
 *               Manager never gets two ticks stacked on the same name.
 *
 * Anything else — including `undefined` on a payload that predates the field —
 * renders nothing at all.
 */
export default function VerificationTick({ user, size = 'sm', className = '' }) {
  if (!user) return null

  const isBlueTick = user.blueTick === true
  const isVerified = user.verified === true
  if (!isBlueTick && !isVerified) return null

  const dims = size === 'lg' ? 'h-5 w-5' : size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5'
  const Icon = isBlueTick ? BadgeCheck : Check
  const tone = isBlueTick ? 'text-blue-500' : 'text-emerald-500'
  const label = isBlueTick ? 'Road Manager' : 'Verified'

  return (
    <span
      className={`inline-flex shrink-0 items-center ${tone} ${className}`}
      title={label}
      aria-label={label}
    >
      <Icon className={dims} aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  )
}
