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

  const resetAll = () => {
    setQuery(''); setCat('all'); setPriceBand('all'); setLocation('all')
    setResetSignal((s) => s + 1)
  }

  return (
    <div className="px-cine-page" data-testid="activities-page">
      <section className="px-cine-section px-cine-card px-cine-card--pad" data-px-reveal>
        <div className="px-cine-split">
          <div>
            <span className="px-cine-badge inline-flex items-center gap-2">
              <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" /> Activities
            </span>
            <h1 className="px-cine-title mt-3">Book real experiences</h1>
            <p className="px-cine-copy">
              Wellness, culture, tours and more from verified providers. Search, filter and book an open time slot.
            </p>
          </div>
          <div className="relative min-h-[190px] overflow-hidden rounded-[26px]" aria-hidden="true">
            <img
              src="/assets/images/1517248135467-4c7edcad34c4.jpg"
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-tr from-[#1c1516]/70 via-[#1c1516]/10 to-transparent" />
            <img
              src="/assets/images/1469854523086-cc02fe5d8800.jpg"
              alt=""
              loading="lazy"
              className="absolute -bottom-8 right-[-8%] h-[78%] w-[58%] rotate-6 rounded-[34px] object-cover shadow-2xl ring-[6px] ring-white/80"
            />
            <span className="px-cine-floating-mark" style={{ bottom: 14, left: 14 }}>
              <Sparkles className="h-5 w-5" />
            </span>
          </div>
        </div>

        <div className="px-cine-form mt-6">
          <SearchBox
            placeholder="Search activities, providers…"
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
            aria-label="Filter by location"
            className="rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E11D2E]"
          >
            <option value="all">All locations</option>
            {locations.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          {(query || cat !== 'all' || priceBand !== 'all' || location !== 'all') && (
            <button type="button" onClick={resetAll} className="underline underline-offset-2">Reset</button>
          )}
        </div>
      </section>

      <section className="px-cine-section" data-testid="activities-grid" data-px-reveal>
        {loading ? (
          <div className="px-cine-card px-cine-card--pad flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-[#E11D2E]" /></div>
        ) : shown.length === 0 ? (
          <div className="px-cine-empty">
            <Sparkles className="h-7 w-7 text-[#E11D2E]" aria-hidden="true" />
            <h3>No activities match</h3>
            <p>Try a different search, price or location.</p>
            <button type="button" onClick={resetAll} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#E0123F] to-[#B8002F] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-[#D61C38] hover:to-[#9E0027] active:scale-95">
              Reset search <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <>
            <div className="px-cine-grid px-cine-grid--wide" data-testid="activities-cards">
              {shown.map((x) => (
                <ExperienceCard key={x.id} experience={x} onLearnMore={setSelected} onBook={setBooking} />
              ))}
            </div>
            {hasMore && (
              <div className="px-cine-tabs mt-8 justify-center">
                <button
                  type="button"
                  onClick={() => setVisible((v) => v + PAGE)}
                  data-testid="activities-see-more"
                >
                  See more <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <Link
        to="/bookings"
        data-testid="activities-my-bookings"
        className="px-cine-card px-cine-card--pad flex items-center justify-between gap-4 transition"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FCE8ED] text-[#D61C38]"><CalendarCheck className="h-5 w-5" aria-hidden="true" /></span>
          <span>
            <span className="block text-sm font-bold text-slate-900">My bookings</span>
            <span className="block text-xs text-slate-500">Track the status of everything you have booked.</span>
          </span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 text-[#D61C38]" aria-hidden="true" />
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
