import { useEffect, useMemo, useState, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Sparkles, Loader2, CalendarRange, CalendarCheck, ArrowRight } from 'lucide-react'
import { experiencesApi } from '../api/experiences'
import ExperienceCard from '../components/experiences/ExperienceCard'
import ExperienceDetail from '../components/experiences/ExperienceDetail'
import BookingModal from '../components/booking/BookingModal'
import Drawer from '../components/Drawer'
import SearchBox from '../components/ui/SearchBox'
import { categoryLabel } from '../lib/format'
import { SAMPLE_EXPERIENCES } from '../data/sampleExperiences'

/* Section 1 — the Activities catalogue: shared search, filters, a grid that
   shows three cards first behind a "See more" control, and a link into the
   dedicated My bookings page. */
const PAGE = 3

const PRICE_BANDS = [
  { key: 'all', label: 'Any price' },
  { key: 'free', label: 'Free' },
  { key: 'low', label: 'Under FRW 25 000' },
  { key: 'mid', label: 'FRW 25 000 – 60 000' },
  { key: 'high', label: 'FRW 60 000+' },
]

const TRENDING = ['Wellness', 'Adventure', 'Culture', 'Food', 'Travel']

function priceBandKey(price) {
  const p = Number(price) || 0
  if (p <= 0) return 'free'
  if (p < 25000) return 'low'
  if (p <= 60000) return 'mid'
  return 'high'
}

export default function Experiences() {
  const [items, setItems] = useState([])
  const [query, setQuery] = useState('')
  const [resetSignal, setResetSignal] = useState(0)
  const [cat, setCat] = useState('all')
  const [priceBand, setPriceBand] = useState('all')
  const [location, setLocation] = useState('all')
  const [visible, setVisible] = useState(PAGE)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [booking, setBooking] = useState(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const deepLinkId = searchParams.get('experience')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await experiencesApi.catalog()
      setItems(Array.isArray(data) ? data.filter((l) => l.status !== 'PAUSED') : [])
    } catch {
      /* live catalogue unreachable — the sample catalogue keeps the grid full */
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!deepLinkId) return
    const target = String(deepLinkId)
    const match = items.find((x) => String(x.id) === target)
    if (!match) return
    setCat('all'); setQuery(''); setPriceBand('all'); setLocation('all')
    setSelected(match)
  }, [deepLinkId, items])

  const closeDeepLink = useCallback(() => {
    if (searchParams.get('experience')) {
      const next = {}
      searchParams.forEach((v, k) => { next[k] = v })
      delete next.experience
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const catalog = items.length > 0 ? items : SAMPLE_EXPERIENCES

  const categories = useMemo(
    () => [...new Set(catalog.map((i) => i.category).filter(Boolean))],
    [catalog],
  )
  const locations = useMemo(
    () => [...new Set(catalog.map((i) => i.locationName).filter(Boolean))],
    [catalog],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return catalog.filter((x) => {
      const haystack = [x.title, x.description, x.provider?.businessName, categoryLabel(x.category), x.locationName, ...(Array.isArray(x.tags) ? x.tags : [])]
        .filter(Boolean).map((s) => String(s).toLowerCase())
      const qMatch = !q || haystack.some((s) => s.includes(q))
      const cMatch = cat === 'all' || x.category === cat
      const pMatch = priceBand === 'all' || priceBandKey(x.price) === priceBand
      const lMatch = location === 'all' || x.locationName === location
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

  return (
    <div className="mx-auto w-full max-w-5xl p-5 sm:p-7" data-testid="activities-page">
      <div className="flex flex-col gap-1">
        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-[11px] font-semibold text-[#E11D2E] ring-1 ring-red-100">
          <CalendarRange className="h-3.5 w-3.5" /> Activities
        </span>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">Book real experiences</h1>
        <p className="text-sm text-slate-500">Wellness, culture, tours and more from verified providers. Search, filter and book an open time slot.</p>
      </div>

      <div className="mt-5 max-w-xl">
        <SearchBox
          placeholder="Search activities, providers…"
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
          aria-label="Filter by location"
          className="rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E11D2E]"
        >
          <option value="all">All locations</option>
          {locations.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        {(query || cat !== 'all' || priceBand !== 'all' || location !== 'all') && (
          <button type="button" onClick={resetAll} className="text-sm font-semibold text-slate-500 underline-offset-2 hover:underline">Reset</button>
        )}
      </div>

      {/* Grid — three cards first, the rest behind See more */}
      <div className="mt-6" data-testid="activities-grid">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-[#E11D2E]" /></div>
        ) : shown.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center">
            <Sparkles className="mx-auto h-7 w-7 text-[#E11D2E]" />
            <h3 className="mt-4 text-lg font-extrabold text-slate-900">No activities match</h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">Try a different search, price or location.</p>
            <button type="button" onClick={resetAll} className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#E11D2E] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#B71C2C]">
              Reset search <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3" data-testid="activities-cards">
              {shown.map((x) => (
                <ExperienceCard key={x.id} experience={x} onLearnMore={setSelected} onBook={setBooking} />
              ))}
            </div>
            {hasMore && (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisible((v) => v + PAGE)}
                  data-testid="activities-see-more"
                  className="inline-flex items-center gap-2 rounded-full border border-[#E11D2E]/25 bg-white px-6 py-3 text-sm font-semibold text-[#E11D2E] transition hover:bg-rose-50"
                >
                  See more <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* My bookings sub-link */}
      <Link
        to="/bookings"
        data-testid="activities-my-bookings"
        className="mt-10 flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#E11D2E]/30"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-[#E11D2E]"><CalendarCheck className="h-5 w-5" /></span>
          <span>
            <span className="block text-sm font-bold text-slate-900">My bookings</span>
            <span className="block text-xs text-slate-500">Track the status of everything you have booked.</span>
          </span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 text-[#E11D2E]" />
      </Link>

      <Drawer open={!!selected} onClose={() => { setSelected(null); closeDeepLink() }} title="Activity details" width="2xl">
        {selected && <ExperienceDetail key={selected.id} experience={selected} mode="member" onBook={setBooking} />}
      </Drawer>

      <BookingModal
        open={!!booking}
        kind="activity"
        item={booking || {}}
        onClose={() => setBooking(null)}
      />
    </div>
  )
}
