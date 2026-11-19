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

  const catalogueStats = useMemo(() => ({
    total: catalog.length,
    free: catalog.filter((x) => payableFor(x) <= 0).length,
    cities: locations.length,
  }), [catalog, locations])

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

  const resetAll = () => {
    setQuery(''); setCat('all'); setPriceBand('all'); setLocation('all')
    setResetSignal((s) => s + 1)
  }

  const activeFilters = query || cat !== 'all' || priceBand !== 'all' || location !== 'all'

  return (
    <div className="px-cine-page" data-testid="events-page">
      <section className="px-cine-section px-cine-card px-cine-card--pad" data-px-reveal>
        <div className="px-cine-head">
          <div>
            <span className="px-cine-badge inline-flex items-center gap-2">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /> Live catalogue
            </span>
            <h2 className="px-cine-title mt-3">Pick a moment, reserve your place</h2>
            <p className="px-cine-copy">
              Meetups, nights out, tours and gatherings near you. Search, filter and reserve your spot.
            </p>
          </div>
          <p className="px-cine-badge" data-testid="events-count" aria-live="polite">
            {filtered.length} event{filtered.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="px-cine-stat-strip mt-6">
          <div className="px-cine-stat">
            <strong>{catalogueStats.total}</strong>
            <span>Catalogue events</span>
          </div>
          <div className="px-cine-stat">
            <strong>{catalogueStats.free}</strong>
            <span>Free to attend</span>
          </div>
          <div className="px-cine-stat">
            <strong>{catalogueStats.cities}</strong>
            <span>Cities</span>
          </div>
        </div>

        <div className="px-cine-form mt-6">
          <SearchBox
            placeholder="Search events, venues, cities…"
            trending={TRENDING}
            onQueryChange={setQuery}
            resetSignal={resetSignal}
            onSubmit={setQuery}
          />
        </div>

        <div className="px-cine-tabs mt-5">
          <button type="button" onClick={() => setCat('all')} aria-pressed={cat === 'all'}>All</button>
          {categories.map((c) => (
            <button key={c} type="button" onClick={() => setCat(c)} aria-pressed={cat === c}>{categoryLabel(c)}</button>
          ))}
          <span className="mx-1 hidden h-5 w-px bg-slate-200 sm:block" aria-hidden="true" />
          {PRICE_BANDS.map((b) => (
            <button key={b.key} type="button" onClick={() => setPriceBand(b.key)} aria-pressed={priceBand === b.key}>{b.label}</button>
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
            <button type="button" onClick={resetAll} className="underline underline-offset-2">Reset</button>
          )}
        </div>
      </section>

      <section className="px-cine-section" data-testid="events-grid" data-px-reveal>
        {loading ? (
          <div className="px-cine-card px-cine-card--pad flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-[#E11D2E]" /></div>
        ) : shown.length === 0 ? (
          <div className="px-cine-empty">
            <Sparkles className="h-7 w-7 text-[#E11D2E]" aria-hidden="true" />
            <h3>No events match</h3>
            <p>Try a different search, price or city.</p>
            <button type="button" onClick={resetAll} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#E0123F] to-[#B8002F] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-[#D61C38] hover:to-[#9E0027] active:scale-95">
              Reset search <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <>
            <div className="px-cine-grid px-cine-grid--wide" data-testid="events-cards">
              {shown.map((x) => (
                <EventCard key={x.id} event={x} onBook={setSelected} />
              ))}
            </div>
            {hasMore && (
              <div className="px-cine-tabs mt-8 justify-center">
                <button
                  type="button"
                  onClick={() => setVisible((v) => v + PAGE)}
                  data-testid="events-see-more"
                >
                  See more events <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </>
        )}
      </section>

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
