import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Clock, Tag, CalendarDays, Users, Loader2, Building2, Lock, ArrowRight } from 'lucide-react'
import { autoImageFor } from '../../utils/autoImage'
import { categoryLabel } from '../../lib/format'
import { formatPrice, experiencesApi } from '../../api/experiences'
import { useTheme } from '../../theme/ThemeContext'
import BookingModal from '../booking/BookingModal'
import { availableSlots } from '../../utils/bookingDate'

/* Many listings arrive without an explicit duration, which left an empty "—"
   in the booking summary. Rather than show nothing, estimate a sensible length
   from the category and mark it clearly as an estimate. */
const CATEGORY_DURATION = {
  WELLNESS: 60,
  WELLNESS_RETREAT: 120,
  TOUR: 180,
  CULTURE: 120,
  FOOD: 120,
  FOOD_DRINK: 120,
  ADVENTURE: 240,
  OUTDOOR: 180,
  SOCIAL: 90,
  TRAVEL: 180,
  SPORTS: 120,
  ARTS: 120,
  MUSIC: 120,
  CONCERT: 120,
}

function resolveDuration(exp) {
  const real = Number(exp?.durationMinutes)
  if (Number.isFinite(real) && real > 0) return { minutes: real, estimated: false }
  const guess = CATEGORY_DURATION[String(exp?.category || '').toUpperCase()] || 90
  return { minutes: guess, estimated: true }
}

function fmtDuration(minutes) {
  const m = Number(minutes)
  if (!Number.isFinite(m) || m <= 0) return '—'
  if (m % 60 === 0) return `${m / 60}h`
  if (m > 60) return `${Math.floor(m / 60)}h ${m % 60}m`
  return `${m} min`
}

/**
 * The full story of one experience plus its booking entry.
 *
 * Renders as a two-column split on wider viewports — media and story on the
 * left, booking on the right — so the same component drives both the quick-view
 * drawer (`variant="drawer"`) and the standalone `/experiences/browse/:id` route
 * (`variant="page"`). The booking itself is the shared `BookingModal` (portaled,
 * fixed, no scrolling to find it); guests see a sign-in prompt instead.
 */
export default function ExperienceDetail({ experience, mode = 'member', variant = 'drawer', onBook }) {
  const { theme } = useTheme()
  const d = theme === 'dark'
  const isGuest = mode === 'guest'

  const [exp, setExp] = useState(experience)
  const [loading, setLoading] = useState(false)
  const [bookingOpen, setBookingOpen] = useState(false)

  useEffect(() => {
    if (!experience?.id) return
    let active = true
    setLoading(true)
    setBookingOpen(false)

    async function refresh() {
      try {
        const { data } = await experiencesApi.detail(experience.id)
        if (active && !data?.error) setExp(data)
      } catch { /* keep catalog copy */ }
      finally { if (active) setLoading(false) }
    }
    refresh()
    return () => { active = false }
  }, [experience?.id])

  const slots = availableSlots(exp?.slots || [])
  const duration = resolveDuration(exp)

  const bookingItem = {
    id: exp?.id,
    title: exp?.title,
    provider: exp?.provider,
    venue: exp?.locationName,
    city: exp?.provider?.city,
    price: exp?.price,
    currency: exp?.currency,
    durationMinutes: exp?.durationMinutes,
    slots: exp?.slots,
  }

  const startBooking = () => {
    if (onBook) onBook(bookingItem)
    else setBookingOpen(true)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start">
      {/* Left column — the story of the experience */}
      <div className="min-w-0">
        <div data-card-media className={`relative h-44 overflow-hidden rounded-2xl sm:h-56 ${d ? 'bg-night-700' : 'bg-slate-100'}`}>
          <img
            src={autoImageFor({ id: exp?.id, category: exp?.category, title: exp?.title })}
            alt={exp?.title || 'Experience'}
            className="h-full w-full object-cover"
            onError={(e) => { e.currentTarget.style.display = 'none' }}
          />
          <span className="absolute left-3 top-3 rounded-full px-3 py-1 text-[11px] font-semibold capitalize text-white" style={{ background: 'rgba(0,0,0,0.55)' }}>
            {(exp?.virtual ? 'Online · ' : '') + categoryLabel(exp?.category)}
          </span>
          <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-sm font-bold text-slate-900 shadow-sm ring-1 ring-slate-100 backdrop-blur">
            {formatPrice(exp?.price, exp?.currency)}
          </span>
        </div>

        <div className="mt-4 flex items-start justify-between gap-3">
          <div>
            <h3 className={`text-lg font-extrabold ${d ? 'text-white' : 'text-slate-900'}`}>{exp?.title}</h3>
            <p className={`mt-0.5 flex items-center gap-1 text-sm ${d ? 'text-slate-400' : 'text-slate-500'}`}>
              <Building2 className={`h-3.5 w-3.5 ${d ? 'text-slate-500' : 'text-slate-400'}`} /> {exp?.provider?.businessName || 'Verified provider'}
              <span className={d ? 'text-slate-600' : 'text-slate-300'}>·</span>
              {exp?.provider?.city || 'ROAD.rw'}
            </p>
          </div>
        </div>

        <p className={`mt-3 text-sm leading-relaxed ${d ? 'text-slate-300' : 'text-slate-600'}`}>{exp?.description}</p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {(exp?.tags || []).map((t) => (
            <span key={t} className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ${d ? 'bg-white/5 text-slate-300 ring-white/10' : 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
              <Tag className="mr-1 inline h-3 w-3" />{t}
            </span>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className={`rounded-2xl p-3 ring-1 ${d ? 'bg-white/[0.04] ring-white/10' : 'bg-slate-50 ring-slate-100'}`}>
            <Clock className="mx-auto h-4 w-4 text-slate-400" />
            <p className="mt-1 text-[11px] text-slate-400">Duration{duration.estimated ? ' (est.)' : ''}</p>
            <p className={`text-xs font-semibold ${d ? 'text-white' : 'text-slate-800'}`}>{duration.estimated ? `~${fmtDuration(duration.minutes)}` : fmtDuration(duration.minutes)}</p>
          </div>
          <div className={`rounded-2xl p-3 ring-1 ${d ? 'bg-white/[0.04] ring-white/10' : 'bg-slate-50 ring-slate-100'}`}>
            <Users className="mx-auto h-4 w-4 text-slate-400" />
            <p className="mt-1 text-[11px] text-slate-400">Guests</p>
            <p className={`text-xs font-semibold ${d ? 'text-white' : 'text-slate-800'}`}>{slots.length} open</p>
          </div>
          <div className={`rounded-2xl p-3 ring-1 ${d ? 'bg-white/[0.04] ring-white/10' : 'bg-slate-50 ring-slate-100'}`}>
            <MapPin className="mx-auto h-4 w-4 text-slate-400" />
            <p className="mt-1 text-[11px] text-slate-400">Location</p>
            <p className={`truncate px-1 text-[11px] font-semibold ${d ? 'text-white' : 'text-slate-800'}`}>{exp?.locationName || 'TBD'}</p>
          </div>
        </div>
      </div>

      {/* Right column — the booking entry. */}
      <div
        className={`min-w-0 lg:sticky lg:top-24 lg:rounded-3xl lg:p-5 ${
          d ? 'lg:border lg:border-white/10 lg:bg-white/[0.03]' : 'lg:border lg:border-slate-200 lg:bg-white lg:shadow-sm'
        }`}
      >
        {variant !== 'page' && exp?.id && (
          <Link
            to={`/experiences/browse/${encodeURIComponent(exp.id)}`}
            className={`mb-4 inline-flex items-center gap-1.5 text-sm font-semibold transition hover:gap-2.5 ${d ? 'text-slate-300 hover:text-white' : 'text-[#E11D2E]'}`}
          >
            Open full page <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}

        {isGuest && (
          <div className={`mt-6 rounded-2xl border p-6 text-center ${d ? 'border-white/10 bg-white/[0.04]' : 'border-slate-200 bg-slate-50'}`}>
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-slate-700 shadow-md">
              <Lock className="h-5 w-5" />
            </span>
            <p className={`mt-4 text-base font-extrabold ${d ? 'text-white' : 'text-slate-900'}`}>
              Ready to book this experience?
            </p>
            <p className={`mx-auto mt-1.5 max-w-sm text-sm ${d ? 'text-slate-400' : 'text-slate-500'}`}>
              Booking {exp?.title ? `“${exp.title}”` : 'this experience'} requires a ROAD.rw account. Sign in and book an open time slot in a few taps.
            </p>
            <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
              <Link to="/login" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#E11D2E] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#C21727]">
                Log in to book
              </Link>
              <Link to="/register" className={`inline-flex items-center justify-center rounded-xl border px-5 py-2.5 text-sm font-semibold transition ${d ? 'border-white/15 text-white hover:bg-white/5' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
                Create an account
              </Link>
            </div>
          </div>
        )}

        {!isGuest && (
          <div className={`rounded-2xl border p-5 ${d ? 'border-white/10' : 'border-slate-200'}`} data-testid="experience-book-panel">
            <p className={`text-sm font-bold ${d ? 'text-white' : 'text-slate-900'}`}>{formatPrice(exp?.price, exp?.currency)}</p>
            <p className={`mt-0.5 text-xs ${d ? 'text-slate-400' : 'text-slate-500'}`}>
              {slots.length > 0 ? `${slots.length} open time${slots.length === 1 ? '' : 's'} this month` : 'Times load when you open the calendar'}
            </p>
            <button
              type="button"
              onClick={startBooking}
              disabled={loading}
              data-testid="experience-open-booking"
              className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#E11D2E] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#C21727] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarDays className="h-4 w-4" />}
              Book experience
            </button>
            <p className={`mt-3 text-center text-[11px] ${d ? 'text-slate-500' : 'text-slate-400'}`}>
              The calendar opens in place — no scrolling needed.
            </p>
          </div>
        )}

        {!isGuest && !onBook && (
          <BookingModal
            open={bookingOpen}
            kind="activity"
            item={bookingItem}
            onClose={() => setBookingOpen(false)}
          />
        )}
      </div>
    </div>
  )
}
