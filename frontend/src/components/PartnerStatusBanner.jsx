import { useEffect, useState } from 'react'
import StatusBanner from './StatusBanner'

export default function PartnerStatusBanner({ fetcher, portalLabel }) {
  const [profileStatus, setProfileStatus] = useState(null)
  const [rejectionReason, setRejectionReason] = useState(null)

  useEffect(() => {
    fetcher()
      .then(({ data }) => {
        setProfileStatus(data.profileStatus)
        setRejectionReason(data.rejectionReason)
      })
      .catch(() => {})
  }, [fetcher])

  if (!profileStatus || profileStatus === 'ACTIVE') return null

  const rejected = profileStatus === 'REJECTED'

  return (
    <div className="mx-3 mt-2 sm:mx-4">
      <div
        className={`flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-sm ${
          rejected
            ? 'border-red-200 bg-red-50 text-red-800'
            : 'border-amber-200 bg-amber-50 text-amber-800'
        } dark:border-white/10 dark:bg-white/5 dark:text-amber-200`}
      >
        <StatusBanner status={profileStatus} />
        {rejected ? (
          <span>
            Your {portalLabel} application was not approved.
            {rejectionReason ? (
              <> Reason: <span className="font-medium">{rejectionReason}</span>.</>
            ) : null}{' '}
            You can update your details and re-apply.
          </span>
        ) : (
          <span>
            Your {portalLabel} application is under review. You can start filling out your profile, but
            your account becomes fully active once an administrator approves it.
          </span>
        )}
      </div>
    </div>
  )
}