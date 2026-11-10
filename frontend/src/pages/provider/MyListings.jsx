import { useEffect, useState } from 'react'
import { listingsApi } from '../../api/listings'
import { SERVICE_CATEGORIES } from '../../constants/categories'
import {
  useProviderTheme,
  PageHeader,
  ErrorBar,
  NoticeBar,
  EmptyState,
} from '../../components/provider/ProviderUI'
import { Store, Plus, Pause, Play, Pencil, CalendarClock, Archive, Trash2 } from 'lucide-react'

const EMPTY_FORM = {
  title: '',
  description: '',
  category: '',
  price: '',
  currency: 'USD',
  virtual: true,
  tags: '',
  locationName: '',
  durationMinutes: 60,
  latitude: '',
  longitude: '',
  imageUrl: ''
}

const toneFor = (s) =>
  s === 'LIVE' || s === 'ACTIVE' || s === 'APPROVED' ? 'green'
  : s === 'PENDING' || s === 'PENDING_APPROVAL' || s === 'PENDING_ADMIN_REVIEW' ? 'amber'
  : s === 'REJECTED' || s === 'SUSPENDED' ? 'red'
  : 'neutral'

export default function MyListings() {
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [slotsFor, setSlotsFor] = useState(null)
  const [slots, setSlots] = useState([])
  const [slotText, setSlotText] = useState('')
  const [recurring, setRecurring] = useState(null)
  const [recForm, setRecForm] = useState({ dayOfWeek: 1, startHours: '10,14', durationMinutes: 60, weeksAhead: 4 })
  const t = useProviderTheme()

  const load = () =>
    listingsApi
      .listMine()
      .then(({ data }) => setListings(data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load listings'))
      .finally(() => setLoading(false))

  useEffect(() => {
    load()
  }, [])

  const openCreate = () => {
    setForm(EMPTY_FORM)
    setEditing({ id: null })
    setError(null)
  }

  const openEdit = (listing) => {
    setForm({
      title: listing.title || '',
      description: listing.description || '',
      category: listing.category || '',
      price: listing.price ?? '',
      currency: listing.currency || 'USD',
      virtual: listing.virtual,
      tags: (listing.tags || []).join(', '),
      locationName: listing.locationName || '',
      durationMinutes: listing.durationMinutes || 60,
      latitude: listing.latitude ?? '',
      longitude: listing.longitude ?? '',
      imageUrl: listing.imageUrl || ''
    })
    setEditing({ id: listing.id })
    setError(null)
  }

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const save = async () => {
    setBusy(true); setError(null); setNotice(null)
    const payload = {
      ...form,
      price: Number(form.price),
      durationMinutes: Number(form.durationMinutes) || 60,
      virtual: Boolean(form.virtual),
      tags: form.tags ? form.tags.split(',').map((s) => s.trim()).filter(Boolean) : [],
      latitude: form.latitude ? Number(form.latitude) : null,
      longitude: form.longitude ? Number(form.longitude) : null
    }
    try {
      if (editing?.id) await listingsApi.update(editing.id, payload)
      else await listingsApi.create(payload)
      setNotice('Listing submitted for approval.')
      setEditing(null)
      await load()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save listing')
    } finally {
      setBusy(false)
    }
  }

  const togglePause = async (listing) => {
    try {
      await listingsApi.pause(listing.id, !listing.paused)
      setNotice(listing.paused ? 'Listing re-activated.' : 'Listing paused.')
      await load()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update listing')
    }
  }

  const archive = async (listing) => {
    if (!window.confirm('Archive this listing? It will be hidden from bookings.')) return
    try {
      await listingsApi.archive(listing.id)
      setNotice('Listing archived.')
      await load()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to archive listing')
    }
  }

  const openSlots = async (id) => {
    if (slotsFor === id) {
      setSlotsFor(null)
      return
    }
    setSlotsFor(id)
    try {
      const { data } = await listingsApi.listSlots(id)
      setSlots(data)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load availability')
    }
  }

  const addSlot = async (listingId) => {
    const iso = slotText ? new Date(slotText).toISOString() : null
    if (!iso) {
      setError('Enter a start date & time for the slot.')
      return
    }
    try {
      await listingsApi.addSlot({ listingId, startTime: iso, durationMinutes: 60 })
      const { data } = await listingsApi.listSlots(listingId)
      setSlots(data)
      setSlotText('')
      setNotice('Availability slot added.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add slot')
    }
  }

  const removeSlot = async (slotId, listingId) => {
    try {
      await listingsApi.deleteSlot(slotId)
      const { data } = await listingsApi.listSlots(listingId)
      setSlots(data)
      setNotice('Slot removed.')
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to remove slot')
    }
  }

  const runRecurring = async (listingId) => {
    setError(null); setNotice(null)
    const hours = String(recForm.startHours).split(',').map((s) => Number(s.trim())).filter((n) => !Number.isNaN(n) && n >= 0 && n <= 23)
    if (!recForm.dayOfWeek || hours.length === 0) {
      setError('Pick a weekday and at least one start hour.')
      return
    }
    try {
      const { data } = await listingsApi.recurring(listingId, {
        dayOfWeek: Number(recForm.dayOfWeek),
        startHours: hours,
        startHour: hours[0],
        startMinute: 0,
        durationMinutes: Number(recForm.durationMinutes) || 60,
        weeksAhead: Number(recForm.weeksAhead) || 4
      })
      const refreshed = await listingsApi.listSlots(listingId)
      setSlots(refreshed.data)
      setNotice(`Added ${data.length} recurring slot(s).`)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create recurring slots')
    }
  }

  if (loading)
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
        <p className={t.sub}>Loading listings...</p>
      </div>
    )

  return (
    <div className="space-y-5">
      <PageHeader
        Icon={Store}
        eyebrow="Provider"
        title="My Listings"
        sub="Create, publish, and manage your availability."
        actions={
          !editing && (
            <button onClick={openCreate} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold ${t.primary}`}>
              <Plus className="h-4 w-4" /> New listing
            </button>
          )
        }
      />

      <ErrorBar message={error} />
      <NoticeBar message={notice} />

      {editing && (
        <div className={`rounded-2xl p-6 ${t.card} space-y-3`}>
          <h2 className={`text-lg font-semibold ${t.text}`}>{editing.id ? 'Edit listing' : 'New listing'}</h2>
          <input name="title" value={form.title} onChange={update} placeholder="Listing title" className={t.input} />
          <textarea name="description" value={form.description} onChange={update} rows="3" placeholder="Description" className={t.input} />
          <div className="grid grid-cols-2 gap-2">
            <select name="category" value={form.category} onChange={update} className={t.input}>
              <option value="">Category…</option>
              {SERVICE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
            <input name="price" value={form.price} onChange={update} type="number" placeholder="Price" className={t.input} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input name="currency" value={form.currency} onChange={update} placeholder="Currency" className={t.input} />
            <input name="durationMinutes" value={form.durationMinutes} onChange={update} type="number" placeholder="Duration (min)" className={t.input} />
            <input name="locationName" value={form.locationName} onChange={update} placeholder="Location (optional)" className={t.input} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input name="tags" value={form.tags} onChange={update} placeholder="Tags (comma separated)" className={t.input} />
            <label className={`flex items-center gap-2 text-sm ${t.sub}`}>
              <input type="checkbox" checked={form['virtual']} onChange={(e) => setForm({ ...form, virtual: e.target.checked })} className="h-4 w-4 text-primary" />
              Virtual / remote experience
            </label>
          </div>
          <input name="imageUrl" value={form.imageUrl || ''} onChange={update} placeholder="Image URL (optional)" className={t.input} />
          <div className="flex gap-2">
            <button onClick={save} disabled={busy || !form.title || !form.category} className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${t.primary} disabled:opacity-50`}>
              {busy ? 'Saving…' : 'Submit for approval'}
            </button>
            <button onClick={() => setEditing(null)} className={`rounded-xl px-4 py-2.5 text-sm ${t.ghost}`}>Cancel</button>
          </div>
        </div>
      )}

      {listings.length === 0 && !editing && (
        <EmptyState
          icon={Store}
          title="No listings yet"
          sub="Create your first experience to start accepting bookings."
          action={
            <button onClick={openCreate} className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold ${t.primary}`}>
              <Plus className="h-4 w-4" /> Create your first
            </button>
          }
        />
      )}

      <div className="space-y-3">
        {listings.map((l) => (
          <div key={l.id} className={`rounded-2xl p-4 ${t.card}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`font-semibold ${t.text}`}>{l.title}</span>
                  {statusBadge(l.paused ? 'PAUSED' : l.status)}
                </div>
                <div className={`mt-1 text-xs ${t.sub}`}>
                  {CAT_LABEL(l.category)} · {l.price} {l.currency} · {l.durationMinutes} min
                  {' · '}{l.availableSlots} open / {l.blockedSlots} booked slots
                  {l.earnedRevenue != null && Number(l.earnedRevenue) > 0
                    ? ` · earned ${l.earnedRevenue} ${l.currency}`
                    : ''}
                  {l.viewCount != null && l.viewCount > 0 ? ` · ${l.viewCount} views` : ''}
                </div>
                {l.imageUrl && (
                  <img src={l.imageUrl} alt={l.title} className="mt-2 h-24 w-40 rounded-lg object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} />
                )}
                {l.status === 'REJECTED' && (
                  <div className={`mt-2 rounded-lg px-3 py-1.5 text-xs ${t.d ? 'bg-red-500/15 text-red-400' : 'bg-red-50 text-red-700'}`}>
                    Rejected: {l.rejectionReason || 'unspecified reason'}
                  </div>
                )}
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {l.status !== 'REJECTED' && (
                  <StripBtn onClick={() => togglePause(l)} title={l.paused ? 'Resume' : 'Pause'}>
                    {l.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                    {l.paused ? 'Resume' : 'Pause'}
                  </StripBtn>
                )}
                {l.status !== 'REJECTED' && (
                  <StripBtn onClick={() => openEdit(l)} title="Edit"><Pencil className="h-3.5 w-3.5" /> Edit</StripBtn>
                )}
                <StripBtn onClick={() => openSlots(l.id)} title="Availability">
                  <CalendarClock className="h-3.5 w-3.5" /> {slotsFor === l.id ? 'Close' : 'Availability'}
                </StripBtn>
                <StripBtn onClick={() => archive(l)} title="Archive" danger><Archive className="h-3.5 w-3.5" /> Archive</StripBtn>
              </div>
            </div>

            {slotsFor === l.id && (
              <div className={`mt-4 space-y-3 rounded-xl p-4 ${t.border} ${t.d ? 'bg-white/[0.03]' : 'bg-slate-50'}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="datetime-local"
                    value={slotText}
                    onChange={(e) => setSlotText(e.target.value)}
                    className={`rounded-xl px-3 py-2 text-sm ${t.d ? 'border border-white/10 bg-white/5 text-white' : 'border border-slate-300 bg-white text-slate-800'}`}
                  />
                  <button onClick={() => addSlot(l.id)} className={`rounded-xl px-3 py-2 text-xs font-semibold ${t.primary}`}>Add 60-min slot</button>
                </div>
                {slots.length === 0 && <p className={t.sub}>No availability yet.</p>}
                <div className="space-y-1.5">
                  {slots.map((s) => (
                    <div key={s.id} className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${t.card}`}>
                      <span className={t.sub}>
                        {new Date(s.startTime).toLocaleString()} · {s.durationMinutes} min
                      </span>
                      {s.locked ? (
                        <span className="text-xs font-medium text-amber-400">Booked · {s.bookingReference}</span>
                      ) : (
                        <button onClick={() => removeSlot(s.id, l.id)} className="inline-flex items-center gap-1 text-xs text-red-400 hover:underline">
                          <Trash2 className="h-3 w-3" /> Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <div className={`rounded-xl p-4 ${t.card} space-y-2`}>
                  <div className={`text-xs font-semibold ${t.text}`}>Generate recurring weekly slots</div>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={recForm.dayOfWeek} onChange={(e) => setRecForm({ ...recForm, dayOfWeek: e.target.value })} className={`rounded-xl px-3 py-2 text-xs ${t.d ? 'border border-white/10 bg-white/5 text-white' : 'border border-slate-300 bg-white text-slate-800'}`}>
                      {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d, i) => (
                        <option key={d} value={i + 1}>{d}</option>
                      ))}
                    </select>
                    <input value={recForm.startHours} onChange={(e) => setRecForm({ ...recForm, startHours: e.target.value })} placeholder="Start hours, e.g. 10,14" className={`rounded-xl px-3 py-2 text-xs ${t.d ? 'border border-white/10 bg-white/5 text-white' : 'border border-slate-300 bg-white text-slate-800'}`} />
                    <input value={recForm.durationMinutes} onChange={(e) => setRecForm({ ...recForm, durationMinutes: e.target.value })} type="number" placeholder="Duration (min)" className={`rounded-xl px-3 py-2 text-xs ${t.d ? 'border border-white/10 bg-white/5 text-white' : 'border border-slate-300 bg-white text-slate-800'}`} />
                    <input value={recForm.weeksAhead} onChange={(e) => setRecForm({ ...recForm, weeksAhead: e.target.value })} type="number" placeholder="Weeks ahead" className={`rounded-xl px-3 py-2 text-xs ${t.d ? 'border border-white/10 bg-white/5 text-white' : 'border border-slate-300 bg-white text-slate-800'}`} />
                  </div>
                  <button onClick={() => runRecurring(l.id)} className={`rounded-xl px-3 py-2 text-xs font-medium text-white ${t.d ? 'bg-night-800 hover:bg-night-700' : 'bg-primary hover:bg-primary-dark'}`}>Generate slots</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function CAT_LABEL(v) {
  const found = SERVICE_CATEGORIES.find((c) => c.value === v)
  return found ? found.label : v
}

function StripBtn({ onClick, title, children, danger }) {
  const t = useProviderTheme()
  return (
    <button
      onClick={onClick}
      title={title}
      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
        danger
          ? t.d ? 'bg-red-500/15 text-red-400 hover:bg-red-500/25' : 'bg-red-50 text-red-600 hover:bg-red-100'
          : t.d ? 'bg-white/5 text-[#9CA3AF] hover:bg-white/10 hover:text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
      }`}
    >
      {children}
    </button>
  )
}

function statusBadge(s) {
  const tone = toneFor(s)
  const map = {
    green: 'bg-emerald-500/15 text-emerald-400 ring-emerald-400/30',
    amber: 'bg-amber-500/15 text-amber-400 ring-amber-400/30',
    red: 'bg-red-500/15 text-red-400 ring-red-400/30',
    neutral: 'bg-slate-500/15 text-slate-300 ring-slate-400/30',
  }
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${map[tone]}`}>{s}</span>
}