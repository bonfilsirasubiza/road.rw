import { useEffect, useState } from 'react'
import { BadgeCheck, Clock, ShieldCheck, Globe, Phone, Mail, UserCheck, Users } from 'lucide-react'
import { StatusBadge, ErrorBar, useProviderTheme } from './ProviderUI'
import { useAuth } from '../../context/AuthContext'
import OtpChallengeModal from '../auth/OtpChallengeModal'

const TIERS = [
  { key: 'phone', label: 'Phone', Icon: Phone },
  { key: 'email', label: 'Email', Icon: Mail },
  { key: 'identity', label: 'Identity', Icon: UserCheck },
  { key: 'community', label: 'Community trusted', Icon: Users },
]

/**
 * Full tier breakdown — shown ONLY to the provider/org (own dashboard) and admins.
 * Public-facing surfaces must never render this; they use a single "Verified" pill.
 * loadStatus: () => Promise<{ data: { verificationLevel, phoneVerified, emailVerified, identityVerified,
 *   communityTrusted, identitySubmissionStatus, profileStatus, ... } }>
 * mark: { phone, email } — optional async fns to record those tiers.
 */
export default function VerificationTierPanel({ loadStatus, mark }) {
  const t = useProviderTheme()
  const { user } = useAuth()
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [challenge, setChallenge] = useState(null)

  const refresh = () => {
    setLoading(true)
    setError(null)
    loadStatus()
      .then(({ data }) => setStatus(data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load verification status'))
      .finally(() => setLoading(false))
  }

  useEffect(refresh, []) // eslint-disable-next-line react-hooks/exhaustive-deps

  const flag = (key) =>
    ({ phone: status?.phoneVerified, email: status?.emailVerified, identity: status?.identityVerified, community: status?.communityTrusted })[key]
  const identityPending = status?.verificationLevel === 'IDENTITY_VERIFIED' || status?.identitySubmissionStatus === 'PENDING'

  return (
    <section className={`rounded-2xl p-5 ${t.card}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className={`flex items-center gap-2 font-semibold ${t.text}`}>
          <ShieldCheck className="h-4 w-4 text-primary-light" /> Verification tiers
        </h2>
        {status?.profileStatus && <StatusBadge tone={status.profileStatus === 'ACTIVE' ? 'green' : 'amber'}>{status.profileStatus}</StatusBadge>}
      </div>

      <ErrorBar message={error} />

      {loading ? (
        <p className={t.sub}>Loading verification status…</p>
      ) : (
        <ul className="space-y-2">
          {TIERS.map(({ key, label, Icon }) => {
            const done = flag(key)
            const pending = key === 'identity' && identityPending && !done
            return (
              <li key={key} className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm ${t.border} ${t.d ? 'bg-white/[0.03]' : 'bg-slate-50'}`}>
                <span className={`flex items-center gap-2 font-medium ${t.text}`}>
                  <Icon className="h-4 w-4 text-slate-400" /> {label}
                </span>
                <span className="flex items-center gap-2">
                  {done ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600">
                      <BadgeCheck className="h-3 w-3" /> Verified
                    </span>
                  ) : pending ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600">
                      <Clock className="h-3 w-3" /> Under review
                    </span>
                  ) : (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                        · Not yet
                      </span>
                      {mark && mark[key] && key !== 'identity' && (
                        <button
                          onClick={() => setChallenge(key)}
                          disabled={challenge != null}
                          className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition hover:bg-white/10 disabled:opacity-50"
                        >
                          Verify {label}
                        </button>
                      )}
                    </>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      <p className={`mt-3 text-xs ${t.sub}`}>
        Tiers are cumulative. “Community trusted” is reserved for the future community-reputation program.
      </p>

      <OtpChallengeModal
        open={challenge != null}
        channel={challenge || 'email'}
        email={user?.email}
        phone={user?.phoneNumber}
        onMark={mark}
        onComplete={refresh}
        onClose={() => setChallenge(null)}
      />
    </section>
  )
}

export function PublicVerifiedPill({ verified }) {
  if (!verified) return null
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600">
      <BadgeCheck className="h-3 w-3" /> Verified
    </span>
  )
}