import { Link } from 'react-router-dom'
import { CalendarDays, MapPin, Users, Lock, Sparkles, ArrowRight } from 'lucide-react'
import SectionShell, { SectionHeader, GradientText } from './SectionShell'
import { useDark } from './SectionShell'
import useLandingData from './useLandingData'
import SampleBadge from './SampleBadge'
import { SAMPLE_ENABLED, SAMPLE_EVENTS } from './sampleLandingData'

/**
 * Every Road Event, as cards.
 *
 * Real events from `/api/public/landing` are always shown first. When the
 * platform has none yet, the sample set fills the grid so the section
 * demonstrates the layout instead of disappearing -- each sample card is
 * badged and links to registration, never to a booking flow.
 */

/** "in 3 days" / "Tomorrow" for a real timestamp, or null when unusable. */
function untilLabel(iso) {
  if (!iso) return null
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return null
  const days = Math.ceil((then - Date.now()) / 86400000)
  if (days < 0) return 'Past'
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days <= 30) return `in ${days} days`
  const months = Math.round(days / 30)
  return months <= 1 ? 'in a month' : `in ${months} months`
}

function clockLabel(iso) {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

/**
 * Stable hue per city so a hub/event looks the same on every card.
 *
 * Warm red family only â€” crimson, rust, amber and deep brown. The previous set
 * carried blue, teal, green and violet accents, which violated the brand's
 * "no violet/blue accent treatment" rule and read as off-brand against the rose
 * field. Every value here sits in the warm half of the wheel.
 */
const PALETTE = ['#B71C2C', '#9A1522', '#E11D2E', '#B45309', '#C2410C', '#881337', '#A16207']

function hue(name = '') {
  let hash = 0
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  return PALETTE[hash % PALETTE.length]
}

/**
 * Local photo for a city card, seeded by the city name so the same hub always
 * shows the same picture across visits. Uses bundled assets so the card never
 * depends on an external host â€” there is no way to render a broken image.
 */
const CITY_PHOTOS = [
  '/assets/images/1511632765486-a01980e01a18.jpg',
  '/assets/images/1529156069898-49953e39b3ac.jpg',
  '/assets/images/1543269865-cbf427effbad.jpg',
  '/assets/images/1517248135467-4c7edcad34c4.jpg',
  '/assets/images/1504674900247-0877df9cc836.jpg',
  '/assets/images/1544161515-4ab6ce6db874.jpg',
  '/assets/images/1470229722913-7c0e2dbbafd3.jpg',
  '/assets/images/1506157786151-b8491531f063.jpg',
  '/assets/images/1511795409834-ef04bbd61622.jpg',
  '/assets/images/1500534314209-a25ddb2bd429.jpg',
  '/assets/images/1519677100203-a0e668c92439.jpg',
  '/assets/images/1474552226712-ac0f0961a954.jpg',
]

function cityPhoto(name = '') {
  let hash = 0
  const key = `roadnet-${name || 'hub'}`.toLowerCase()
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) >>> 0
  return CITY_PHOTOS[hash % CITY_PHOTOS.length]
}

export default function RoadEventsShowcase({ onJoin }) {
  const d = useDark()
  const { events, loading, hidden } = useLandingData()

  const real = (events || []).filter((e) => e.title)
  const sample = SAMPLE_ENABLED && real.length === 0 ? SAMPLE_EVENTS : []
  // Real events sort by soonest; sample order is already deliberate.
  const cards = [...real, ...sample].slice(0, 6)

  if (hidden('layout.showEventsSection')) return null

  if (!cards.length) {
    return (
      <SectionShell className="rnet-container py-20">
        <SectionHeader
          eyebrow="Road Events"
          title={<>Where Members <GradientText>Actually Meet</GradientText></>}
          subtitle="Road Events are small, hosted gatherings in each hub. They are where an online hello becomes a real conversation."
        />
        <div
          className="glass-card mt-12 rounded-3xl px-6 py-14 text-center sm:px-12"
        >
          <CalendarDays className={`mx-auto h-9 w-9 ${d ? 'text-slate-600' : 'text-slate-300'}`} />
          <p className={`mt-4 text-base font-bold ${d ? 'text-white' : 'text-heading'}`}>
            No events scheduled yet
          </p>
          <p className={`mx-auto mt-2 max-w-md text-sm ${d ? 'text-slate-400' : 'text-slate-500'}`}>
            {loading
              ? 'Loading eventsâ€¦'
              : 'Events appear here as soon as a host schedules one. Members are notified first.'}
          </p>
          <Link
            to="/register"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent-gradient px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-primary/25 transition hover:shadow-primary/40"
          >
            Host the first one <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </SectionShell>
    )
  }

  return (
    <SectionShell className="rnet-container py-20">
      <SectionHeader
        eyebrow="Road Events"
        title={<>Every Event Starts With a <GradientText>Hello</GradientText></>}
        subtitle="Small hosted gatherings in every ROAD hub â€” the moment an introduction stops being a screen and becomes a person in the room."
      />

      <div data-animate-stagger data-stagger-step="100" className="mx-auto mt-14 grid max-w-6xl gap-6 sm:gap-8 sm:grid-cols-2">
        {cards.map((e) => {
          const base = hue(e.city || e.title || '')
          const when = untilLabel(e.startsAt)
          const time = clockLabel(e.startsAt)
          const seats = Number(e.capacity) || 0

          return (
            <article
              key={e.id}
              className="glass-card glass-card-hover group relative flex flex-col overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1 sm:rounded-3xl sm:p-6"
            >
              {/* Online city photo across the top of the card, tinted with the
                  city's own hue so the picture and the accent read as one. */}
              <div className="relative -mx-5 -mt-5 mb-4 h-48 overflow-hidden sm:-mx-6 sm:-mt-6 sm:mb-5 sm:h-60" aria-hidden="true">
                <img
                  src={cityPhoto(e.city || e.title)}
                  alt=""
                  loading="lazy"
                  onError={(ev) => {
                    ev.currentTarget.parentElement?.style.setProperty('display', 'none')
                  }}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                />
                <div
                  className="absolute inset-0"
                  style={{ background: `linear-gradient(135deg, ${base}B3 0%, ${base}4D 55%, rgba(0,0,0,0.28) 100%)` }}
                />
                <span className="absolute bottom-2.5 left-3 inline-flex max-w-[85%] items-center gap-1 truncate rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {[e.city, e.venue].filter(Boolean).join(' Â· ') || 'ROAD hub'}
                </span>
              </div>

              {/* Colour keyed to the city, so the same hub always reads the same */}
              <div
                className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full blur-3xl transition duration-300"
                style={{ background: base, opacity: d ? 0.14 : 0.12 }}
              />

              <div className="relative flex items-start justify-between gap-3">
                <span
                  className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg transition duration-300 group-hover:scale-105"
                  style={{ background: base }}
                >
                  <CalendarDays className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
                </span>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  {e.sample && <SampleBadge />}
                  {e.premium && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-light">
                      <Lock className="h-2.5 w-2.5" /> Premium
                    </span>
                  )}
                  {e.exclusive && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-light">
                      <Sparkles className="h-2.5 w-2.5" /> Exclusive
                    </span>
                  )}
                </div>
              </div>

              <h3 className={`relative mt-4 text-lg font-extrabold leading-snug tracking-tight ${d ? 'text-white' : 'text-heading'}`}>
                {e.title}
              </h3>

              <div className={`relative mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs ${d ? 'text-[#9CA3AF]' : 'text-mauve'}`}>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {[e.city, e.venue].filter(Boolean).join(' Â· ')}
                </span>
                {when && (
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <CalendarDays className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {when}
                    {time ? ` Â· ${time}` : ''}
                  </span>
                )}
                {seats > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {seats} seats
                  </span>
                )}
              </div>

              {e.description && (
                <p className={`relative mt-3 line-clamp-2 text-sm leading-relaxed ${d ? 'text-slate-300' : 'text-slate-600'}`}>
                  {e.description}
                </p>
              )}

              {e.hostName && (
                <p className={`relative mt-3 text-xs ${d ? 'text-slate-500' : 'text-mauve'}`}>
                  Hosted by {e.hostName}
                </p>
              )}

              <div
                className="relative mt-5 flex items-center justify-between border-t pt-4"
                style={{ borderColor: d ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}
              >
                <span className={`text-sm font-bold ${d ? 'text-white' : 'text-heading'}`}>
                  {Number(e.price) > 0 ? `$${Number(e.price)}` : 'Free'}
                </span>
                <button
                  type="button"
                  onClick={onJoin}
                  className="group/btn inline-flex items-center gap-1.5 text-sm font-semibold text-primary-light transition hover:gap-2.5 hover:text-white"
                >
                  {e.sample ? 'Join to attend' : 'Reserve a place'}
                  <ArrowRight className="h-4 w-4 transition group-hover/btn:translate-x-0.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          )
        })}
      </div>

      <div data-animate="fade-up" className="mt-12 flex flex-col items-center gap-4 text-center">
        <p className={`text-sm ${d ? 'text-slate-400' : 'text-slate-500'}`}>
          {real.length > 0
            ? `${real.length} upcoming ${real.length === 1 ? 'event' : 'events'} across the hubs.`
            : 'Showing sample events. Sign in to see what is live near you.'}
        </p>
        <Link
          to="/register"
          className="group inline-flex items-center gap-2 rounded-full bg-accent-gradient px-7 py-3 text-sm font-semibold text-white shadow-xl shadow-primary/25 transition hover:shadow-primary/40 hover:scale-[1.02]"
        >
          Start With a Hello <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </Link>
      </div>
    </SectionShell>
  )
}
