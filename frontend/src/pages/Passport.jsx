import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Plane, MapPin, CalendarDays, Trash2, Crown, ShieldCheck, ArrowRight,
  Search, Compass, Route, Users, ShieldAlert, Tag, Quote, Sparkles,
} from 'lucide-react'
import { ErrorBanner, SuccessBanner, PrimaryButton, Field, inputClass } from '../components/Form'
import { fetchCountries } from '../utils/geoApi'
import { getPassport, savePassport, clearPassport } from '../api/passport'
import api from '../api/client'
import Reveal, { RevealGroup } from '../components/motion/Reveal'
import SearchBox from '../components/ui/SearchBox'
import Drawer from '../components/Drawer'
import ImageStrip from '../components/travel/ImageStrip'
import TravelCard from '../components/travel/TravelCard'
import ItineraryBooking from '../components/travel/ItineraryBooking'
import {
  DESTINATIONS, ITINERARIES, BUDDIES, SAFETY_TIPS, DEALS, TESTIMONIALS,
  TRAVEL_STRIP, BUDGETS, TRAVELERS,
} from '../data/travel'

/* Section 4 — Travel / Passport.
   The existing "I am Coming" passport form is kept and extended into a full
   travel page: a cross-fading photo strip (not a hero card), destination
   search + filters, featured destinations, itineraries, travel buddies,
   safety tips, deals and testimonials — all photo-led, three per row, with the
   shared booking stepper for itinerary reservations. */

const PAGE = 3

const fmtDate = (value) => {
  if (!value) return ''
  const d = new Date(`${value}T00:00:00`)
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
}

function tripLabel(trip) {
  const where = trip.destinationCity
    ? `${trip.destinationCity}, ${trip.destinationCountry || ''}`
    : trip.destinationCountry
  if (trip.currentlyTraveling) return `Currently in ${where}`
  if (trip.upcoming) {
    const d = trip.daysUntilArrival
    const when = d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`
    return `Coming to ${where} ${when}`
  }
  return `Trip to ${where}`
}

const chipCls = (on) =>
  `shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
    on ? 'bg-[#E11D2E] text-white shadow-sm' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
  }`

function SectionHead({ icon: Icon, eyebrow, title, sub }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="inline-flex w-fit items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-[11px] font-semibold text-[#E11D2E] ring-1 ring-red-100">
        <Icon className="h-3.5 w-3.5" /> {eyebrow}
      </span>
      <h2 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">{title}</h2>
      {sub && <p className="text-sm text-slate-500">{sub}</p>}
    </div>
  )
}

export default function Passport() {
  const [available, setAvailable] = useState(true)
  const [trip, setTrip] = useState(null)
  const [countries, setCountries] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [me, setMe] = useState(null)
  const [form, setForm] = useState({
    destinationCountryId: '',
    destinationCity: '',
    arrivalDate: '',
    departureDate: '',
    note: '',
  })

  // Travel catalogue filters
  const [query, setQuery] = useState('')
  const [resetSignal, setResetSignal] = useState(0)
  const [budget, setBudget] = useState('all')
  const [travelers, setTravelers] = useState('all')
  const [arrival, setArrival] = useState('')
  const [departure, setDeparture] = useState('')
  const [destVisible, setDestVisible] = useState(PAGE)
  const [itinVisible, setItinVisible] = useState(PAGE)
  const [selectedItinerary, setSelectedItinerary] = useState(null)

  const applyTrip = (value) => {
    setTrip(value)
    if (value) {
      setForm({
        destinationCountryId: value.destinationCountryId ? String(value.destinationCountryId) : '',
        destinationCity: value.destinationCity || '',
        arrivalDate: value.arrivalDate || '',
        departureDate: value.departureDate || '',
        note: value.note || '',
      })
    }
  }

  useEffect(() => {
    Promise.all([getPassport(), fetchCountries(), api.get('/me')])
      .then(([passport, list, meRes]) => {
        setAvailable(passport.available !== false)
        applyTrip(passport.trip)
        setCountries(list || [])
        setMe(meRes.data || null)
      })
      .catch(() => setError('Failed to load Passport.'))
      .finally(() => setLoading(false))
  }, [])

  const save = async (e) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    if (!form.destinationCountryId) {
      setError('Choose a destination country.')
      return
    }
    if (!form.arrivalDate) {
      setError('Choose an arrival date.')
      return
    }
    if (form.departureDate && form.departureDate < form.arrivalDate) {
      setError('The return date cannot be before you arrive.')
      return
    }
    setSaving(true)
    try {
      const saved = await savePassport({
        destinationCountryId: Number(form.destinationCountryId),
        destinationCity: form.destinationCity || null,
        arrivalDate: form.arrivalDate,
        departureDate: form.departureDate || null,
        note: form.note || null,
      })
      applyTrip(saved)
      setSuccess('Passport updated. You will be matched with people at your destination.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save your trip.')
    } finally {
      setSaving(false)
    }
  }

  const clear = async () => {
    setError(null)
    setSuccess(null)
    setClearing(true)
    try {
      await clearPassport()
      setTrip(null)
      setForm({ destinationCountryId: '', destinationCity: '', arrivalDate: '', departureDate: '', note: '' })
      setSuccess('Passport cleared. You are back to your home location.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to clear your trip.')
    } finally {
      setClearing(false)
    }
  }

  const budgetMax = useMemo(
    () => (BUDGETS.find((b) => b.key === budget)?.max ?? Infinity),
    [budget],
  )

  const destFiltered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return DESTINATIONS.filter((x) => {
      const haystack = [x.name, x.country, x.tag, x.blurb].filter(Boolean).map((s) => String(s).toLowerCase())
      const qMatch = !q || haystack.some((s) => s.includes(q))
      const bMatch = x.budget <= budgetMax
      const tMatch = travelers === 'all' || x.travelers === travelers
      return qMatch && bMatch && tMatch
    })
  }, [query, budgetMax, travelers])

  const itinFiltered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const month = arrival ? new Date(`${arrival}T00:00:00`).getMonth() : null
    return ITINERARIES.filter((x) => {
      const dest = DESTINATIONS.find((d) => d.id === x.destinationId)
      const haystack = [x.title, x.blurb, x.pace, dest?.name, dest?.country].filter(Boolean).map((s) => String(s).toLowerCase())
      const qMatch = !q || haystack.some((s) => s.includes(q))
      const tMatch = travelers === 'all' || x.travelers === travelers
      const mMatch = month == null || x.bestMonths.includes(month)
      return qMatch && tMatch && mMatch
    })
  }, [query, travelers, arrival])

  useEffect(() => { setDestVisible(PAGE); setItinVisible(PAGE) }, [query, budget, travelers, arrival, departure])

  const destShown = destFiltered.slice(0, destVisible)
  const itinShown = itinFiltered.slice(0, itinVisible)
  const activeFilters = query || budget !== 'all' || travelers !== 'all' || arrival || departure

  const resetAll = () => {
    setQuery(''); setBudget('all'); setTravelers('all'); setArrival(''); setDeparture('')
    setResetSignal((s) => s + 1)
  }

  if (loading) {
    return <div className="mx-auto max-w-6xl px-6 py-10 text-center text-slate-400">Loading travel…</div>
  }

  const isRoadManager = me?.roadManager || me?.roadManagerEligible || me?.role === 'ROAD_MANAGER'

  return (
    <div className="mx-auto w-full max-w-6xl p-5 sm:p-7" data-testid="travel-page">
      <div className="flex flex-col gap-1">
        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-[11px] font-semibold text-[#E11D2E] ring-1 ring-red-100">
          <Plane className="h-3.5 w-3.5" /> Travel &amp; Passport
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Go somewhere. Know someone first.</h1>
        <p className="max-w-2xl text-sm text-slate-500">
          Announce where you are heading, match with people there before you arrive, and plan the whole trip in one place.
        </p>
      </div>

      <div className="mt-5">
        <ImageStrip items={TRAVEL_STRIP} />
      </div>

      <ErrorBanner message={error} />
      <SuccessBanner message={success} />

      {/* ---- Passport: I am coming ---- */}
      <section className="mt-8" data-testid="travel-passport">
        <SectionHead
          icon={Plane}
          eyebrow="Passport — I am coming"
          title="Tell us where you are going"
          sub="We match you with members at your destination before you land."
        />

        {trip && (
          <div className="mt-4 rounded-2xl border border-red-100 bg-red-50/60 p-4">
            <div className="flex items-center gap-2 text-[#E11D2E]">
              <MapPin className="h-4 w-4" />
              <span className="font-semibold">{tripLabel(trip)}</span>
            </div>
            <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
              <CalendarDays className="h-4 w-4" />
              {fmtDate(trip.arrivalDate)}
              {trip.departureDate ? ` → ${fmtDate(trip.departureDate)}` : ''}
            </p>
            {trip.note && <p className="mt-2 text-sm text-slate-600">{trip.note}</p>}
          </div>
        )}

        {!available ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#E11D2E]">
              {isRoadManager ? <ShieldCheck className="h-6 w-6" /> : <Crown className="h-6 w-6" />}
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              {isRoadManager ? 'Road Manager needs an active subscription for Passport' : 'Passport is a Plus+ feature'}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              Announce your travel plans and meet people before you arrive. Upgrade to Road Plus or above to unlock travel mode.
            </p>
            <Link
              to="/subscription"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#E11D2E] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#B71C2C]"
            >
              <Crown className="h-4 w-4" /> View subscription plans
            </Link>
          </div>
        ) : (
          <form onSubmit={save} className="mt-4 space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Destination country">
                <select
                  value={form.destinationCountryId}
                  onChange={(e) => setForm({ ...form, destinationCountryId: e.target.value })}
                  className={inputClass()}
                >
                  <option value="">Select a country</option>
                  {countries.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.flag ? `${c.flag}  ` : ''}{c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="City / area (optional)">
                <input
                  value={form.destinationCity}
                  onChange={(e) => setForm({ ...form, destinationCity: e.target.value })}
                  placeholder="e.g. Kigali"
                  className={inputClass()}
                />
              </Field>
              <Field label="Arriving">
                <input
                  type="date"
                  value={form.arrivalDate}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setForm({ ...form, arrivalDate: e.target.value })}
                  className={inputClass()}
                />
              </Field>
              <Field label="Leaving (optional)">
                <input
                  type="date"
                  value={form.departureDate}
                  min={form.arrivalDate || new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setForm({ ...form, departureDate: e.target.value })}
                  className={inputClass()}
                />
              </Field>
            </div>
            <Field label="Note (optional)">
              <textarea
                value={form.note}
                maxLength={280}
                rows={3}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                placeholder="What are you in town for? What would you like to do?"
                className={inputClass()}
              />
            </Field>
            <div className="flex flex-col gap-3 sm:flex-row">
              <PrimaryButton type="submit" loading={saving}>
                {trip ? 'Update trip' : 'Activate Passport'}
              </PrimaryButton>
              {trip && (
                <button
                  type="button"
                  onClick={clear}
                  disabled={clearing}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  <Trash2 className="h-4 w-4" />
                  {clearing ? 'Clearing…' : 'Clear Passport'}
                </button>
              )}
            </div>
          </form>
        )}
      </section>

      {/* ---- Search + filters ---- */}
      <section className="mt-10" data-testid="travel-search">
        <SectionHead icon={Search} eyebrow="Find your next trip" title="Search destinations" sub="Filter by dates, budget and who you are travelling with." />
        <div className="mt-4 max-w-xl">
          <SearchBox
            placeholder="Search destinations, countries, vibes…"
            trending={['Beach', 'Adventure', 'City break', 'Culture', 'Safari']}
            onQueryChange={setQuery}
            resetSignal={resetSignal}
            onSubmit={setQuery}
          />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500">
            Arriving
            <input type="date" value={arrival} onChange={(e) => setArrival(e.target.value)} className={inputClass()} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500">
            Leaving
            <input type="date" value={departure} min={arrival || undefined} onChange={(e) => setDeparture(e.target.value)} className={inputClass()} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500">
            Budget
            <select value={budget} onChange={(e) => setBudget(e.target.value)} className={inputClass()} aria-label="Filter by budget">
              {BUDGETS.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-500">
            Travellers
            <select value={travelers} onChange={(e) => setTravelers(e.target.value)} className={inputClass()} aria-label="Filter by travellers">
              {TRAVELERS.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
            </select>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setTravelers('all')} className={chipCls(travelers === 'all')}>Anyone</button>
          {TRAVELERS.filter((t) => t.key !== 'all').map((t) => (
            <button key={t.key} type="button" onClick={() => setTravelers(t.key)} className={chipCls(travelers === t.key)}>{t.label}</button>
          ))}
          {activeFilters && (
            <button type="button" onClick={resetAll} className="text-sm font-semibold text-slate-500 underline-offset-2 hover:underline">Reset</button>
          )}
        </div>
        <p className="mt-3 text-xs font-semibold text-slate-400" data-testid="travel-count" aria-live="polite">
          {destFiltered.length} destination{destFiltered.length === 1 ? '' : 's'}
        </p>
      </section>

      {/* ---- Featured destinations ---- */}
      <section className="mt-8" data-testid="travel-destinations">
        <SectionHead icon={Compass} eyebrow="Featured" title="Destinations worth the detour" sub="Hand-picked places our members keep going back to." />
        {destShown.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white py-14 text-center ring-1 ring-slate-100">
            <Sparkles className="mx-auto h-7 w-7 text-[#E11D2E]" />
            <h3 className="mt-4 text-lg font-extrabold text-slate-900">No destinations match</h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">Try another search, budget or traveller type.</p>
            <button type="button" onClick={resetAll} className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#E11D2E] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#B71C2C]">
              Reset search <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            <RevealGroup className="mt-4 grid gap-6 sm:grid-cols-2 xl:grid-cols-3" data-testid="travel-destination-cards">
              {destShown.map((d) => (
                <Reveal key={d.id}>
                  <TravelCard
                    id={d.id}
                    title={d.name}
                    subtitle={d.country}
                    badge={d.tag}
                    blurb={d.blurb}
                    meta={`From ₣${d.budget}/day · ${d.travelers}`}
                    actionLabel="Explore"
                    actionTestId="travel-destination-see"
                    onAction={() => setQuery(d.name)}
                  />
                </Reveal>
              ))}
            </RevealGroup>
            {destFiltered.length > destVisible && (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => setDestVisible((v) => v + PAGE)}
                  data-testid="travel-destinations-see-more"
                  className="inline-flex items-center gap-2 rounded-full border border-[#E11D2E]/25 bg-white px-6 py-3 text-sm font-semibold text-[#E11D2E] transition hover:bg-rose-50"
                >
                  See more destinations <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* ---- Itineraries ---- */}
      <section className="mt-10" data-testid="travel-itineraries">
        <SectionHead icon={Route} eyebrow="Itineraries" title="Ready-made trips" sub="Day-by-day plans you can reserve and tweak." />
        {itinShown.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-slate-200 bg-white py-10 text-center text-sm text-slate-500">
            No itineraries for those dates — try a different month or traveller type.
          </p>
        ) : (
          <>
            <RevealGroup className="mt-4 grid gap-6 sm:grid-cols-2 xl:grid-cols-3" data-testid="travel-itinerary-cards">
              {itinShown.map((t) => (
                <Reveal key={t.id}>
                  <TravelCard
                    id={t.id}
                    title={t.title}
                    subtitle={`${t.days} days · ${t.pace}`}
                    price={t.budget}
                    blurb={t.blurb}
                    meta={`Best for ${t.travelers}`}
                    actionLabel="Book itinerary"
                    actionTestId="travel-itinerary-book"
                    onAction={() => setSelectedItinerary(t)}
                  />
                </Reveal>
              ))}
            </RevealGroup>
            {itinFiltered.length > itinVisible && (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => setItinVisible((v) => v + PAGE)}
                  data-testid="travel-itineraries-see-more"
                  className="inline-flex items-center gap-2 rounded-full border border-[#E11D2E]/25 bg-white px-6 py-3 text-sm font-semibold text-[#E11D2E] transition hover:bg-rose-50"
                >
                  See more itineraries <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* ---- Travel buddies / groups ---- */}
      <section className="mt-10" data-testid="travel-buddies">
        <SectionHead icon={Users} eyebrow="Travel buddies" title="Find your people before you go" sub="Groups forming around the things you already love doing." />
        <RevealGroup className="mt-4 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {BUDDIES.map((b) => (
            <Reveal key={b.id}>
              <TravelCard
                id={b.id}
                title={b.group}
                badge={`${b.members} members`}
                blurb={b.next}
                meta={b.interests.join(' · ')}
                actionLabel="Join group"
                actionTestId="travel-buddy-join"
                onAction={() => setQuery('')}
              />
            </Reveal>
          ))}
        </RevealGroup>
      </section>

      {/* ---- Safety tips ---- */}
      <section className="mt-10" data-testid="travel-safety">
        <SectionHead icon={ShieldAlert} eyebrow="Stay sharp" title="Travel safety, without the lecture" sub="Small habits that keep a good trip good." />
        <RevealGroup className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SAFETY_TIPS.map((tip) => (
            <Reveal key={tip.id}>
              <div className="h-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" data-testid="travel-tip">
                <h3 className="text-sm font-bold text-slate-900">{tip.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{tip.body}</p>
              </div>
            </Reveal>
          ))}
        </RevealGroup>
      </section>

      {/* ---- Deals ---- */}
      <section className="mt-10" data-testid="travel-deals">
        <SectionHead icon={Tag} eyebrow="Deals" title="Member rates on the good stuff" sub="Book through your Passport to unlock partner pricing." />
        <RevealGroup className="mt-4 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {DEALS.map((deal) => (
            <Reveal key={deal.id}>
              <TravelCard
                id={deal.id}
                title={deal.title}
                subtitle={deal.partner}
                price={deal.price}
                was={deal.was}
                blurb={deal.blurb}
                actionLabel="Grab deal"
                actionTestId="travel-deal-grab"
                onAction={() => setQuery('')}
              />
            </Reveal>
          ))}
        </RevealGroup>
      </section>

      {/* ---- Testimonials ---- */}
      <section className="mt-10 pb-4" data-testid="travel-testimonials">
        <SectionHead icon={Quote} eyebrow="Members" title="Trips that started here" />
        <RevealGroup className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <Reveal key={t.id}>
              <figure className="h-full rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100" data-testid="travel-testimonial">
                <Quote className="h-5 w-5 text-[#E11D2E]" />
                <blockquote className="mt-2 text-sm text-slate-700">{t.quote}</blockquote>
                <figcaption className="mt-3 text-xs font-semibold text-slate-900">
                  {t.name} <span className="font-normal text-slate-400">· {t.role}</span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </RevealGroup>
      </section>

      <Drawer open={!!selectedItinerary} onClose={() => setSelectedItinerary(null)} title="Book itinerary" width="2xl">
        {selectedItinerary && <ItineraryBooking key={selectedItinerary.id} itinerary={selectedItinerary} />}
      </Drawer>
    </div>
  )
}
