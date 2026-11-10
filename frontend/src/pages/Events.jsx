import { useEffect, useMemo, useState, useCallback } from 'react'
import { Sparkles, Loader2, CalendarDays, ArrowRight } from 'lucide-react'
import { listEvents } from '../api/rewards'
import EventCard, { payableFor } from '../components/events/EventCard'
import BookingModal from '../components/booking/BookingModal'
import SearchBox from '../components/ui/SearchBox'
import { categoryLabel } from '../lib/format'
import { SAMPLE_EVENTS } from '../data/sampleEvents'

/* Section 2 — the Events catalogue. Same shape as Activities: shared search,
   filters, three cards first behind a "See more events" control, and a booking
   flow that reuses the shared BookingStepper. */
const PAGE = 3

const PRICE_BANDS = [
  { key: 'all', label: 'Any price' },
  { key: 'free', label: 'Free' },
  { key: 'paid', label: 'Paid' },
]

const TRENDING = ['Music', 'Food', 'Networking', 'Wellness', 'Culture']

function priceBandKey(price) {
  return Number(price) > 0 ? 'paid' : 'free'
}

export default function Events() {
  const [items, setItems] = useState([])
  const [query, setQuery] = useState('')
  const [resetSignal, setResetSignal] = useState(0)
  const [cat, setCat] = useState('all')
  const [priceBand, setPriceBand] = useState('all')
  const [location, setLocation] = useState('all')
  const [visible, setVisible] = useState(PAGE)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await listEvents()
      setItems(Array.isArray(data) ? data : [])
    } catch {
      /* live feed unreachable — the sample catalogue keeps the grid full */
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const catalog = items.length > 0 ? items : SAMPLE_EVENTS

  const categories = useMemo(
    () => [...new Set(catalog.map((i) => i.category).filter(Boolean))],
    [catalog],
  )
  const locations = useMemo(
    () => [...new Set(catalog.map((i) => i.city).filter(Boolean))],
    [catalog],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return catalog.filter((x) => {
      const haystack = [x.title, x.description, x.venue, x.city, categoryLabel(x.category), x.sponsor?.businessName]
        .filter(Boolean).map((s) => String(s).toLowerCase())
      const qMatch = !q || haystack.some((s) => s.includes(q))
      const cMatch = cat === 'all' || x.category === cat
      const pMatch = priceBand === 'all' || priceBandKey(payableFor(x)) === priceBand
      const lMatch = location === 'all' || x.city === location
      return qMatch && cMatch && pMatch && lMatch
    })
  }, [catalog, query, cat, priceBand, location])

  useEffect(() => { setVisible(PAGE) }, [query, cat, priceBand, location])

  const shown = filtered.slice(0, visible)
  const hasMore = filtered.length > visible

  const chip = (on) =>
    `shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
      on ? 'bg-[#E11D2E] text-white shadow-sm' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
    }`

  const resetAll = () => {
    setQuery(''); setCat('all'); setPriceBand('all'); setLocation('all')
    setResetSignal((s) => s + 1)
  }

  const activeFilters = query || cat !== 'all' || priceBand !== 'all' || location !== 'all'

  return (
    <div className="mx-auto w-full max-w-5xl p-5 sm:p-7" data-testid="events-page">
      <div className="flex flex-col gap-1">
        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-[11px] font-semibold text-[#E11D2E] ring-1 ring-red-100">
          <CalendarDays className="h-3.5 w-3.5" /> Events
        </span>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">Events worth showing up for</h1>
        <p className="text-sm text-slate-500">Meetups, nights out, tours and gatherings near you. Search, filter and reserve your spot.</p>
      </div>

      <div className="mt-5 max-w-xl">
        <SearchBox
          placeholder="Search events, venues, cities…"
          trending={TRENDING}
          onQueryChange={setQuery}
          resetSignal={resetSignal}
          onSubmit={setQuery}
        />
      </div>

      {/* Filters */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setCat('all')} className={chip(cat === 'all')}>All</button>
        {categories.map((c) => (
          <button key={c} type="button" onClick={() => setCat(c)} className={chip(cat === c)}>{categoryLabel(c)}</button>
        ))}
        <span className="mx-1 hidden h-5 w-px bg-slate-200 sm:block" aria-hidden="true" />
        {PRICE_BANDS.map((b) => (
          <button key={b.key} type="button" onClick={() => setPriceBand(b.key)} className={chip(priceBand === b.key)}>{b.label}</button>
        ))}
        <select
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          aria-label="Filter by city"
          className="rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E11D2E]"
        >
          <option value="all">All cities</option>
          {locations.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        {activeFilters && (
          <button type="button" onClick={resetAll} className="text-sm font-semibold text-slate-500 underline-offset-2 hover:underline">Reset</button>
        )}
      </div>

      <p className="mt-3 text-xs font-semibold text-slate-400" data-testid="events-count" aria-live="polite">
        {filtered.length} event{filtered.length === 1 ? '' : 's'}
      </p>

      {/* Grid — three cards first, the rest behind See more */}
      <div className="mt-4" data-testid="events-grid">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-[#E11D2E]" /></div>
        ) : shown.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center">
            <Sparkles className="mx-auto h-7 w-7 text-[#E11D2E]" />
            <h3 className="mt-4 text-lg font-extrabold text-slate-900">No events match</h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">Try a different search, price or city.</p>
            <button type="button" onClick={resetAll} className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#E11D2E] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#B71C2C]">
              Reset search <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3" data-testid="events-cards">
              {shown.map((x) => (
                <EventCard key={x.id} event={x} onBook={setSelected} />
              ))}
            </div>
            {hasMore && (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisible((v) => v + PAGE)}
                  data-testid="events-see-more"
                  className="inline-flex items-center gap-2 rounded-full border border-[#E11D2E]/25 bg-white px-6 py-3 text-sm font-semibold text-[#E11D2E] transition hover:bg-rose-50"
                >
                  See more events <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <BookingModal
        open={!!selected}
        kind="event"
        item={selected ? {
          id: selected.id,
          title: selected.title,
          venue: selected.venue,
          city: selected.city,
          priceRwf: payableFor(selected),
          startsAt: selected.startsAt,
          capacity: selected.capacity,
          bookedCount: selected.bookedCount,
          pointsAward: selected.pointsAward,
        } : {}}
        onClose={() => setSelected(null)}
      />
    </div>
  )
}
