import { Link, useParams } from 'react-router-dom'
import { MapPin, Clock, Users, Gauge, CalendarDays, ArrowLeft, ArrowRight } from 'lucide-react'
import Navbar from '../components/Navbar'
import SiteFooter from '../components/Footer'
import { useDark } from '../components/landing/SectionShell'
import { SAMPLE_DESTINATIONS } from '../components/landing/sampleLandingData'

/**
 * Destination detail page (`/places/:slug`).
 *
 * Renders a Nyungwe sample destination in full. The content is clearly labelled
 * demo data (see `sampleLandingData.js`) and every action routes to a real
 * surface: the experiences catalogue, registration, or another destination.
 */
export default function PlaceDetail() {
  const d = useDark()
  const { slug } = useParams()
  const destination = SAMPLE_DESTINATIONS.find((dest) => dest.slug === slug)
  const related = SAMPLE_DESTINATIONS.filter((dest) => dest.slug !== slug).slice(0, 2)

  const shell = d ? 'bg-[#120B0E]' : 'bg-[#FDF7F5]'

  if (!destination) {
    return (
      <div className={`flex min-h-screen flex-col ${shell}`}>
        <Navbar />
        <main className="flex flex-1 items-center justify-center px-5 py-24">
          <div className="max-w-md text-center">
            <h1 className={`text-2xl font-bold ${d ? 'text-white' : 'text-heading'}`}>
              Destination not found
            </h1>
            <p className={`mt-3 text-sm leading-relaxed ${d ? 'text-[#9CA3AF]' : 'text-mauve'}`}>
              We could not find that destination. It may have been removed, or the address may be wrong.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent-gradient px-6 py-3 text-sm font-semibold text-white"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to home
            </Link>
          </div>
        </main>
        <SiteFooter />
      </div>
    )
  }

  const trip = destination.trip || {}

  return (
    <div className={`flex min-h-screen flex-col ${shell}`}>
      <Navbar />

      <main className="flex-1">
        <section className="relative">
          <div className="relative h-[48vh] min-h-[320px] max-h-[520px] w-full overflow-hidden">
            <img
              src={destination.image}
              alt=""
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120B0E]/80 via-transparent to-transparent" />
            <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-300 ring-1 ring-amber-400/40 backdrop-blur">
              Demo
            </span>
            <div className="absolute inset-x-0 bottom-0 px-5 pb-8 sm:px-8">
              <div className="mx-auto max-w-5xl">
                <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/25 backdrop-blur">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {destination.place} · {destination.country}
                </div>
                <h1 className="font-serif text-3xl font-normal leading-tight text-white sm:text-5xl">
                  {destination.name}
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
                  {destination.tagline}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
          <div className={`grid gap-8 lg:grid-cols-[1fr_320px] lg:gap-12`}>
            <div>
              <Link
                to="/"
                className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${d ? 'text-[#9CA3AF] hover:text-white' : 'text-mauve hover:text-heading'}`}
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to ROAD.rw home
              </Link>

              <h2 className={`mt-6 text-xl font-bold sm:text-2xl ${d ? 'text-white' : 'text-heading'}`}>
                About this destination
              </h2>
              <p className={`mt-3 text-sm leading-relaxed sm:text-base ${d ? 'text-[#D1D5DB]' : 'text-mauve'}`}>
                {destination.description}
              </p>

              {destination.highlights?.length > 0 && (
                <div className="mt-6">
                  <h3 className={`text-sm font-bold uppercase tracking-wider ${d ? 'text-[#9CA3AF]' : 'text-mauve'}`}>
                    Highlights
                  </h3>
                  <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    {destination.highlights.map((h) => (
                      <li
                        key={h}
                        className={`flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm ${
                          d ? 'bg-white/5 text-[#D1D5DB] ring-1 ring-white/10' : 'bg-white text-mauve shadow-card ring-1 ring-line/60'
                        }`}
                      >
                        <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${d ? 'bg-rose-300' : 'bg-rose-600'}`} aria-hidden="true" />
                        {h}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {destination.trip && (
                <div className="mt-8">
                  <h3 className={`text-sm font-bold uppercase tracking-wider ${d ? 'text-[#9CA3AF]' : 'text-mauve'}`}>
                    Trip details
                  </h3>
                  <dl className={`mt-3 grid gap-3 sm:grid-cols-2`}>
                    <div className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${d ? 'bg-white/5 ring-1 ring-white/10' : 'bg-white shadow-card ring-1 ring-line/60'}`}>
                      <Clock className={`h-4 w-4 ${d ? 'text-rose-300' : 'text-rose-700'}`} aria-hidden="true" />
                      <div>
                        <dt className={`text-[10px] font-bold uppercase tracking-wider ${d ? 'text-[#9CA3AF]' : 'text-mauve'}`}>Duration</dt>
                        <dd className={`text-sm font-semibold ${d ? 'text-white' : 'text-heading'}`}>{trip.duration}</dd>
                      </div>
                    </div>
                    <div className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${d ? 'bg-white/5 ring-1 ring-white/10' : 'bg-white shadow-card ring-1 ring-line/60'}`}>
                      <Users className={`h-4 w-4 ${d ? 'text-rose-300' : 'text-rose-700'}`} aria-hidden="true" />
                      <div>
                        <dt className={`text-[10px] font-bold uppercase tracking-wider ${d ? 'text-[#9CA3AF]' : 'text-mauve'}`}>Group size</dt>
                        <dd className={`text-sm font-semibold ${d ? 'text-white' : 'text-heading'}`}>{trip.group}</dd>
                      </div>
                    </div>
                    <div className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${d ? 'bg-white/5 ring-1 ring-white/10' : 'bg-white shadow-card ring-1 ring-line/60'}`}>
                      <Gauge className={`h-4 w-4 ${d ? 'text-rose-300' : 'text-rose-700'}`} aria-hidden="true" />
                      <div>
                        <dt className={`text-[10px] font-bold uppercase tracking-wider ${d ? 'text-[#9CA3AF]' : 'text-mauve'}`}>Difficulty</dt>
                        <dd className={`text-sm font-semibold ${d ? 'text-white' : 'text-heading'}`}>{trip.difficulty}</dd>
                      </div>
                    </div>
                    <div className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${d ? 'bg-white/5 ring-1 ring-white/10' : 'bg-white shadow-card ring-1 ring-line/60'}`}>
                      <CalendarDays className={`h-4 w-4 ${d ? 'text-rose-300' : 'text-rose-700'}`} aria-hidden="true" />
                      <div>
                        <dt className={`text-[10px] font-bold uppercase tracking-wider ${d ? 'text-[#9CA3AF]' : 'text-mauve'}`}>Best time</dt>
                        <dd className={`text-sm font-semibold ${d ? 'text-white' : 'text-heading'}`}>{trip.best}</dd>
                      </div>
                    </div>
                  </dl>
                </div>
              )}
            </div>

            <aside className="lg:sticky lg:top-24 lg:self-start">
              <div
                className={`rounded-3xl p-6 ${
                  d ? 'border border-white/10 bg-night-800' : 'glass-card'
                }`}
              >
                <p className={`text-xs font-semibold uppercase tracking-[0.16em] ${d ? 'text-[#9CA3AF]' : 'text-mauve'}`}>
                  Plan your trip
                </p>
                <p className={`mt-2 text-sm leading-relaxed ${d ? 'text-[#D1D5DB]' : 'text-mauve'}`}>
                  This is a sample destination showing how Travel experiences appear on ROAD.rw. Live experiences, once published by hubs, are booked from the experiences catalogue.
                </p>
                <div className="mt-5 space-y-3">
                  <Link
                    to="/experiences/browse"
                    className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent-gradient px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-primary/25 transition hover:shadow-primary/40"
                  >
                    Explore experiences
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/register"
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-full border px-6 py-3 text-sm font-semibold transition ${
                      d
                        ? 'border-white/15 text-white hover:bg-white/5'
                        : 'border-slate-300 text-heading hover:bg-white'
                    }`}
                  >
                    Create a free account
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {related.length > 0 && (
          <section className="mx-auto max-w-5xl px-5 pb-14 sm:px-8">
            <h2 className={`text-lg font-bold sm:text-xl ${d ? 'text-white' : 'text-heading'}`}>
              More destinations nearby
            </h2>
            <div className="mt-5 grid gap-6 sm:grid-cols-2">
              {related.map((r) => (
                <Link
                  key={r.id}
                  to={`/places/${r.slug}`}
                  className={`group overflow-hidden rounded-3xl transition duration-300 hover:-translate-y-0.5 ${
                    d ? 'border border-white/5 bg-night-800' : 'glass-card'
                  }`}
                >
                  <div className="relative h-40 overflow-hidden">
                    <img
                      src={r.image}
                      alt=""
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                      loading="lazy"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/45 px-3 py-1 text-xs text-white backdrop-blur">
                      <MapPin className="h-3 w-3" aria-hidden="true" /> {r.place}
                    </span>
                  </div>
                  <div className="p-5">
                    <h3 className={`text-base font-bold ${d ? 'text-white' : 'text-heading'}`}>{r.name}</h3>
                    <p className={`mt-1 text-sm text-mauve ${d ? 'text-[#9CA3AF]' : ''}`}>{r.tagline}</p>
                    <span className={`mt-3 inline-flex items-center gap-1.5 text-sm font-semibold ${d ? 'text-rose-300' : 'text-rose-700'}`}>
                      Explore <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  )
}