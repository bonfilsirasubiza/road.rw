import { useNavigate, useLocation } from 'react-router-dom'
import { Lock, Sparkles, Check, Phone, FileUp, Video, ShieldCheck, Globe2, LayoutDashboard } from 'lucide-react'
import Modal from './Modal'
import { useAccess } from '../context/AccessContext'
import { getPostAuthRedirect } from '../utils/authRedirect'
import { useReducedMotion } from './motion'

/**
 * The single upgrade prompt.
 *
 * It is opened from two places, and both must show the same thing:
 *  - a click on a control the client already knows is locked (`requireFeature`),
 *  - a 403 `PLAN_REQUIRED` returned by the API for a race the client missed.
 *
* Which plan to advertise is never decided here: it comes from
 * `GET /me/access` -> `required`, which is the same `PlanAccessService` matrix
 * that produced the 403.
 *
 * The keys below are the *wire* names from `PlatformFeature.wire()` (lower-cased
 * enum constants), because that is what both `/me/access` and the `PLAN_REQUIRED`
 * error details carry. Keying this table by the upper-cased enum names made every
 * lookup miss and silently fall back to the generic copy.
 */

const FEATURE_COPY = {
  chat_unlimited: {
    label: 'Unlimited messages',
    icon: Sparkles,
    blurb: 'Send as many messages as you like, without the 10-a-day window.'
  },
  voice_video: {
    label: 'Voice & video calls',
    icon: Video,
    blurb: 'Start calls with your matches instead of only exchanging messages.'
  },
  file_share: {
    label: 'Photos, files & voice notes',
    icon: FileUp,
    blurb: 'Send images, documents and voice notes in your conversations.'
  },
  passport: {
    label: 'Road Passport stamps',
    icon: Globe2,
    blurb: 'Record the trips you take and collect passport stamps and rewards.'
  },
  road_manager: {
    label: 'Road Manager',
    icon: ShieldCheck,
    blurb: 'Appoint someone to manage your profile, and handle requests yourself.'
  },
  content_management: {
    label: 'Content management',
    icon: LayoutDashboard,
    blurb: 'Publish and edit platform content.'
  },
  upgrade: {
    label: 'This feature',
    icon: Lock,
    blurb: 'This part of ROAD.rw is part of a paid plan.'
  }
}

/**
 * Two enums describe gated capabilities and they do not agree on casing:
 * `PlatformFeature.wire()` ships lower-cased (`voice_video`) on `/me/access` and
 * in `PLAN_REQUIRED` details, while `ChatFeature.name()` ships upper-cased
 * (`VOICE_CALL`) on `/chat/entitlements` and in the socket's `upgradeRequired`.
 *
 * Callers therefore hand this modal either `voice_video` or `VOICE_CALL`. Rather
 * than let each call site remember which, every key is resolved through
 * `toLowerCase()` and the chat-level names are folded onto the copy for the
 * commercial feature they are billed under.
 */
const CHAT_FEATURE_ALIAS = {
  text_message: 'chat_unlimited',
  voice_message: 'file_share',
  image_attachment: 'file_share',
  video_attachment: 'file_share',
  audio_attachment: 'file_share',
  document_attachment: 'file_share',
  voice_call: 'voice_video',
  video_call: 'voice_video'
}

function copyFor(feature) {
  const key = String(feature || '').toLowerCase()
  const resolved = CHAT_FEATURE_ALIAS[key] || key
  return FEATURE_COPY[resolved] || FEATURE_COPY.upgrade
}

const PLAN_ORDER = ['free', 'plus', 'gold', 'platinum']

const PLAN_NAME = {
  free: 'Free',
  plus: 'Plus',
  gold: 'Gold',
  platinum: 'Platinum'
}

/** What each plan adds, shown so the upgrade is a choice and not a dead end. */
const PLAN_SUMMARY = {
  plus: 'Unlimited text messages and a bigger, more visible profile.',
  gold: 'Everything in Plus, plus photos, files, voice notes, voice & video calls and Road Passport.',
  platinum: 'Everything in Gold, plus Road Manager and priority support.'
}

function requiredPlanIndex(plan) {
  const index = PLAN_ORDER.indexOf(plan)
  return index < 0 ? 2 : index
}

export default function UpgradeModal() {
  const { upgrade, closeUpgrade, plan } = useAccess()
  const navigate = useNavigate()
  const location = useLocation()
  const reducedMotion = useReducedMotion()

  if (!upgrade) return null

  const copy = copyFor(upgrade.feature)
  const Icon = copy.icon
  const required = upgrade.required || 'gold'
  const targetIndex = requiredPlanIndex(required)
  const showPlans = PLAN_ORDER.slice(targetIndex)

  const goToPlans = () => {
    // Already signed in, so this goes straight to the plans page and, once they
    // come back, the modal target is still remembered.
    closeUpgrade()
    const next = getPostAuthRedirect('/subscription', {
      isAuthenticated: true,
      navigate,
      location
    })
    navigate(next)
  }

  return (
    <Modal
      open={Boolean(upgrade)}
      onClose={closeUpgrade}
      size="md"
      title={`${copy.label} needs ${PLAN_NAME[required] || required}`}
      description={`Your plan is ${PLAN_NAME[plan] || plan}. Upgrade to unlock it.`}
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl bg-brand-50 ring-1 ring-brand-200 p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
            <Icon size={18} />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900">{copy.label}</p>
            <p className="mt-0.5 text-sm text-slate-600">{copy.blurb}</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {showPlans.map((tier) => {
            const isTarget = tier === required
            const highlighted = requiredPlanIndex(tier) === targetIndex
            return (
              <div
                key={tier}
                className={[
                  'rounded-xl p-4 ring-1 transition',
                  highlighted ? 'bg-brand-600 text-white ring-brand-600' : 'bg-surface text-slate-700 ring-line'
                ].join(' ')}
              >
                <p className="text-xs uppercase tracking-wide opacity-80">{PLAN_NAME[tier]}</p>
                <p className={highlighted ? 'mt-1 text-sm font-semibold text-white' : 'mt-1 text-sm font-semibold text-slate-900'}>
                  {isTarget ? 'Unlocks this' : PLAN_SUMMARY[tier]}
                </p>
                {highlighted && (
                  <ul className="mt-3 space-y-1.5 text-xs">
                    <li className="flex items-center gap-1.5">
                      <Check size={13} /> {copy.label}
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Check size={13} /> No waiting
                    </li>
                  </ul>
                )}
              </div>
            )
          })}
        </div>

        {upgrade.reason && (
          <p className="text-xs text-slate-500">{upgrade.reason}</p>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={closeUpgrade}
          className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-ink-600 hover:text-slate-900"
        >
          Not now
        </button>
        <button
          type="button"
          onClick={goToPlans}
          className="btn-primary inline-flex items-center gap-2"
          data-testid="upgrade-modal-cta"
        >
          <Phone size={15} className={reducedMotion ? '' : 'animate-pulse'} />
          See {PLAN_NAME[required] || required} plans
        </button>
      </div>
    </Modal>
  )
}