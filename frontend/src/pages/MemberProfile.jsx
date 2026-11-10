import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft, MapPin, Briefcase, Plane, CalendarDays, UserRound,
  Loader2, ShieldAlert, MessageCircle, Ban,
} from 'lucide-react'
import api from '../api/client'
import TrustBadge from '../components/TrustBadge'
import { CaptureGuardProvider, SecurityShield, SecurityWatermark } from '../components/ProtectedContent'
import { timeAgo } from '../lib/format'

function initials(name) {
  if (!name) return '?'
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')
}

function Avatar({ member, size = 'h-24 w-24' }) {
  if (member?.profileImage) {
    return (
      <img
        src={member.profileImage}
        alt={member.displayName || 'Member'}
        draggable={false}
        className={`${size} rounded-full object-cover ring-4 ring-white shadow-lg`}
        onError={(e) => { e.currentTarget.style.display = 'none' }}
      />
    )
  }
  return (
    <span className={`${size} flex items-center justify-center rounded-full bg-slate-100 text-2xl font-bold text-slate-400 ring-4 ring-white shadow-lg`}>
      {initials(member?.displayName)}
    </span>
  )
}

/**
 * Another member's public profile. This is where passport-update and like
 * notifications land, so it shows real published data: who they are, where they
 * are, and their community trust standing.
 */
export default function MemberProfile() {
  return (
    <CaptureGuardProvider>
      <MemberProfileInner />
    </CaptureGuardProvider>
  )
}

function MemberProfileInner() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [member, setMember] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    api.get(`/members/${id}`)
      .then((res) => { if (!cancelled) setMember(res.data) })
      .catch((err) => {
        if (cancelled) return
        setError(err.response?.data?.message || 'This profile is not available.')
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [id])

  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
        <p className="text-sm text-slate-400">Loading profile...</p>
      </div>
    )
  }

  if (error || !member) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-6 py-20 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-50 text-slate-400 ring-1 ring-slate-200">
          <ShieldAlert className="h-8 w-8" />
        </span>
        <h1 className="mt-5 text-lg font-extrabold text-slate-900">Profile unavailable</h1>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
        <button
          onClick={() => navigate(-1)}
          className="mt-6 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90"
        >
          Go back
        </button>
      </div>
    )
  }

  const location = [member.city, member.country].filter(Boolean).join(', ')
  const passport = member.passport
  const passportPlace = passport
    ? [passport.destinationCity, passport.destinationCountry].filter(Boolean).join(', ')
    : null

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <SecurityShield />
      <button
        onClick={() => navigate(-1)}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="relative select-none overflow-hidden rounded-[2rem] bg-white shadow-xl ring-1 ring-slate-100" data-secure>
        <SecurityWatermark />
        {member.backgroundImage && (
          <div className="h-36 w-full overflow-hidden sm:h-44">
            <img src={member.backgroundImage} alt="" draggable={false} className="h-full w-full object-cover" />
          </div>
        )}

        <div className="grid gap-8 px-6 pb-6 pt-6 sm:px-8 md:grid-cols-[300px_1fr]">
          <div className="md:border-r md:border-slate-100 md:pr-8">
            <Avatar member={member} size="h-28 w-28" />

            <h1 className="mt-4 flex flex-wrap items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
              {member.displayName || 'ROAD.rw member'}
              {member.verified && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                  Verified
                </span>
              )}
            </h1>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
              {member.profession && (
                <span className="inline-flex items-center gap-1.5"><Briefcase className="h-4 w-4" />{member.profession}</span>
              )}
              {location && (
                <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" />{location}</span>
              )}
              {member.nationality && <span className="inline-flex items-center gap-1.5"><UserRound className="h-4 w-4" />{member.nationality}</span>}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Link
                to="/connection"
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent-gradient px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition hover:shadow-primary/40"
              >
                <MessageCircle className="h-4 w-4" /> Message
              </Link>
              <Link
                to={`/safety?type=user&id=${member.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                title="Report this member"
              >
                <Ban className="h-4 w-4" /> Report
              </Link>
            </div>

            <p className="mt-6 text-xs text-slate-400">
              {timeAgo(member.createdAt ? new Date(member.createdAt).toISOString() : new Date().toISOString())} · Only
              information this member has chosen to publish is shown.
            </p>
          </div>

          <div className="min-w-0">
            {member.bio && <p className="text-sm leading-relaxed text-slate-600">{member.bio}</p>}

            <div className="mt-5 rounded-2xl bg-slate-50 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Community Trust</p>
              <div className="mt-2.5">
                <TrustBadge trust={member.trust} size="lg" />
              </div>
            </div>

            {passport && passportPlace && (
              <div className="mt-4 rounded-2xl border border-primary/15 bg-primary/5 p-4">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-primary">
                  <Plane className="h-3.5 w-3.5" />
                  {passport.currentlyTraveling ? 'Travelling now' : passport.upcoming ? 'Upcoming trip' : 'Passport'}
                </p>
                <p className="mt-1.5 text-sm font-bold text-slate-900">Heading to {passportPlace}</p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Arrives {new Date(passport.arrivalDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                  {passport.departureDate
                    ? ` · Leaves ${new Date(passport.departureDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`
                    : ''}
                </p>
                {passport.note && <p className="mt-2 text-sm text-slate-600">{passport.note}</p>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
