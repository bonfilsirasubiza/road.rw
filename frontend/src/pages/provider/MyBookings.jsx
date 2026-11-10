import { useEffect, useState } from 'react'
import { bookingsApi } from '../../api/bookings'
import { listingsApi } from '../../api/listings'
import {
  useProviderTheme,
  PageHeader,
  ErrorBar,
  NoticeBar,
  EmptyState,
} from '../../components/provider/ProviderUI'
import { CalendarDays, Plus, Sparkles, Check, X } from 'lucide-react'

const TABS = [
  { key: '', label: 'All' },
  { key: 'REQUESTED', label: 'Requests' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'DECLINED', label: 'Declined' }
]

const toneFor = (s) =>
  s === 'CONFIRMED' || s === 'COMPLETED' ? 'green'
  : s === 'REQUESTED' ? 'amber'
  : s === 'DECLINED' || s === 'CANCELLED' ? 'red'
  : 'blue'

export default function MyBookings() {
  const [tab, setTab] = useState('')
  const [bookings, setBookings] = useState([])
  const [listings, setListings] = useState([])
  const [showSimulate, setShowSimulate] = useState(false)
  const [sim, setSim] = useState({ listingId: '', slotId: '', guests: 1, note: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const t = useProviderTheme()

  const load = (status = tab) =>
    bookingsApi
      .list(status === '' ? undefined : status)
      .then(({ data }) => setBookings(data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load bookings'))
      .finally(() => setLoading(false))

  useEffect(() => {
    load()
    listingsApi.listMine().then(({ data }) => setListings(data)).catch(() => {})
  }, [])

  const switchTab = (key) => {
    setTab(key)
    setBookings([])
    load(key)
  }

  const act = async (fn, message, id) => {
    try {
      await fn(id)
      setNotice(message)
      load()
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed')
    }
  }

  const runSimulate = async () => {
    setError(null); setNotice(null)
    if (!sim.listingId || !sim.slotId) {
      setError('Select a listing and a time slot.')
      return
    }
    try {
      await bookingsApi.simulate({
        listingId: Number(sim.listingId),
        slotId: Number(sim.slotId),
        guests: Number(sim.guests) || 1,
        note: sim.note
      })
      setNotice('Booking request simulated — appears in Requests.')
      setShowSimulate(false)
      setSim({ listingId: '', slotId: '', guests: 1, note: '' })
      load('REQUESTED')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to simulate booking')
    }
  }

  if (loading)
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
        <p className={t.sub}>Loading bookings...</p>
      </div>
    )

  return (
    <div className="space-y-5">
      <PageHeader
        Icon={CalendarDays}
        eyebrow="Provider"
        title="Bookings"
        sub="Review requests, confirm, and complete bookings."
        actions={
          <button
            onClick={() => setShowSimulate((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${t.ghost}`}
          >
            <Sparkles className="h-4 w-4" /> {showSimulate ? 'Hide' : 'Simulate request (test)'}
          </button>
        }
      />

      <ErrorBar message={error} />
      <NoticeBar message={notice} />

      {showSimulate && (
        <div className={`space-y-3 rounded-2xl p-5 ${t.card}`}>
          <h3 className={`font-semibold ${t.text}`}>Create a booking request</h3>
          <p className={t.sub}>Temporary test tool for the provider track; replaced by the real client booking flow.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <select value={sim.listingId} onChange={(e) => { setSim({ ...sim, listingId: e.target.value, slotId: '' }) }} className={t.input}>
              <option value="">Listing…</option>
              {listings.filter((l) => l.status === 'LIVE' && !l.paused).map((l) => (
                <option key={l.id} value={l.id}>{l.title}</option>
              ))}
            </select>
            <AvailabilityPicker listingId={Number(sim.listingId)} value={sim.slotId} onChange={(slotId) => setSim({ ...sim, slotId })} inputCls={t.input} />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="number"
              value={sim.guests}
              onChange={(e) => setSim({ ...sim, guests: e.target.value })}
              placeholder="Guests"
              className={t.input}
            />
            <input
              value={sim.note}
              onChange={(e) => setSim({ ...sim, note: e.target.value })}
              placeholder="Note (optional)"
              className={t.input}
            />
          </div>
          <button onClick={runSimulate} className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${t.primary}`}>
            Create request
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1">
        {TABS.map((tabItem) => (
          <button
            key={tabItem.key}
            onClick={() => switchTab(tabItem.key)}
            className={`whitespace-nowrap rounded-xl px-3 py-1.5 text-sm font-medium transition ${
              tab === tabItem.key
                ? 'bg-accent-gradient text-white shadow shadow-primary/25'
                : t.d ? 'text-[#9CA3AF] hover:bg-white/5' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            {tabItem.label}
          </button>
        ))}
      </div>

      {bookings.length === 0 && (
        <EmptyState icon={CalendarDays} title="No bookings here yet" sub="Booking requests will appear here once clients book your experiences." />
      )}

      <div className="space-y-3">
        {bookings.map((b) => (
          <div key={b.id} className={`rounded-2xl p-4 ${t.card}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`font-semibold ${t.text}`}>{b.listingTitle}</span>
                  <Badge s={b.status} />
                </div>
                <div className={`mt-1.5 text-sm ${t.sub}`}>
                  Ref <span className={`font-mono ${t.text}`}>{b.reference}</span> · {b.guests} guest(s)
                  {b.clientName ? ` · ${b.clientName}` : ''}
                </div>
                <div className={`mt-0.5 text-xs ${t.muted}`}>
                  {b.slotStart ? new Date(b.slotStart).toLocaleString() : '—'} · {b.price} {b.currency}
                  {b.providerEarned != null ? ` · you earn ${b.providerEarned} ${b.currency}` : ''}
                  {b.note ? ` · "${b.note}"` : ''}
                </div>
                <div className={`mt-0.5 text-xs ${t.muted}`}>Requested {new Date(b.createdAt).toLocaleString()}</div>
              </div>
              <div className="flex shrink-0 gap-2">
                {b.status === 'REQUESTED' && (
                  <>
                    <button onClick={() => act(bookingsApi.confirm, 'Booking confirmed.', b.id)} className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold ${t.primary}`}>
                      <Check className="h-3.5 w-3.5" /> Confirm
                    </button>
                    <button onClick={() => act(bookingsApi.decline, 'Booking declined.', b.id)} className="inline-flex items-center gap-1 rounded-xl bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-400 ring-1 ring-red-400/30 hover:bg-red-500/25">
                      <X className="h-3.5 w-3.5" /> Decline
                    </button>
                  </>
                )}
                {b.status === 'CONFIRMED' && (
                  <button onClick={() => act(bookingsApi.complete, 'Booking completed.', b.id)} className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600">
                    <Check className="h-3.5 w-3.5" /> Mark complete
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Badge({ s }) {
  const t = useProviderTheme()
  const tone = toneFor(s)
  const map = {
    green: t.d ? 'bg-emerald-500/15 text-emerald-400 ring-emerald-400/30' : 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    amber: t.d ? 'bg-amber-500/15 text-amber-400 ring-amber-400/30' : 'bg-amber-50 text-amber-700 ring-amber-200',
    blue: t.d ? 'bg-red-500/15 text-red-400 ring-red-400/30' : 'bg-red-50 text-red-700 ring-red-200',
    red: t.d ? 'bg-red-500/15 text-red-400 ring-red-400/30' : 'bg-red-50 text-red-700 ring-red-200',
  }
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${map[tone]}`}>{s}</span>
}

function AvailabilityPicker({ listingId, value, onChange, inputCls }) {
  const [slots, setSlots] = useState([])
  useEffect(() => {
    if (!listingId) return
    listingsApi
      .listSlots(listingId)
      .then(({ data }) => setSlots(data.filter((s) => !s.locked)))
      .catch(() => {})
  }, [listingId])
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
      <option value="">Time slot…</option>
      {slots.map((s) => (
        <option key={s.id} value={s.id}>{new Date(s.startTime).toLocaleString()}</option>
      ))}
    </select>
  )
}