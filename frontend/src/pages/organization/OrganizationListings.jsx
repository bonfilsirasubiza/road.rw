import { useEffect, useState } from 'react'
import { organizationApi } from '../../api/organization'
import { SERVICE_CATEGORIES, CATEGORY_LABELS } from '../../constants/categories'
import { categoryLabel } from '../../lib/format'
import { useProviderTheme, PageHeader, ErrorBar, NoticeBar, EmptyState } from '../../components/provider/ProviderUI'
import { Store, Plus, CalendarClock, Check } from 'lucide-react'

const EMPTY_FORM = {
  title: '',
  description: '',
  category: '',
  price: '',
  currency: 'USD',
  virtual: true,
  durationMinutes: 60,
  tags: '',
  locationName: ''
}

const STATUS_TONE = {
  LIVE: 'green',
  ACTIVE: 'green',
  APPROVED: 'green',
  PENDING_APPROVAL: 'amber',
  PENDING: 'amber',
  PAUSED: 'neutral',
  REJECTED: 'red',
  SUSPENDED: 'red',
  ARCHIVED: 'neutral'
}

const FILTER_STATUSES = ['PENDING_APPROVAL', 'LIVE', 'PAUSED', 'REJECTED', 'ARCHIVED']

export default function OrganizationListings() {
  const [profiles, setProfiles] = useState([])
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [profileId, setProfileId] = useState('')
  const [status, setStatus] = useState('')
  const [category, setCategory] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [createFor, setCreateFor] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [busy, setBusy] = useState(false)
  const [availFor, setAvailFor] = useState(null)
  const [availCells, setAvailCells] = useState([])
  const [slotText, setSlotText] = useState('')
  const t = useProviderTheme()

  const loadProfiles = () =>
    organizationApi
      .listManagedProfiles()
      .then(({ data }) => setProfiles(Array.isArray(data) ? data : []))
      .catch(() => setProfiles([]))

  const load = () => {
    setLoading(true)
    const params = {}
    if (profileId) params.profileId = profileId
    if (status) params.status = status
    if (category) params.category = category
    organizationApi
      .listListings(params)
      .then(({ data }) => setListings(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load listings'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadProfiles()
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId, status, category])

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const openCreate = () => {
    setForm(EMPTY_FORM)
    const first = profiles.find((p) => p.status === 'ACTIVE')
    setCreateFor(first?.id ? String(first.id) : '')
    setShowCreate(true)
    setError(null)
  }

  const save = async () => {
    setBusy(true); setError(null); setNotice(null)
    if (!createFor) {
      setError('Select a managed profile to publish on behalf of.')
      setBusy(false)
      return
    }
    const payload = {
      ...form,
      price: Number(form.price),
      durationMinutes: Number(form.durationMinutes) || 60,
      virtual: Boolean(form.virtual),
      tags: form.tags ? form.tags.split(',').map((s) => s.trim()).filter(Boolean) : []
    }
    try {
      await organizationApi.createListingOnBehalf(createFor, payload)
      setNotice('Listing submitted for approval for the selected managed profile.')
      setShowCreate(false)
      await load()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create listing')
    } finally {
      setBusy(false)
    }
  }

  const toggleAvail = async (listingId) => {
    if (availFor === listingId) {
      setAvailFor(null)
      return
    }
    setAvailFor(listingId)
    const { data: cells } = await organizationApi.consolidatedAvailability()
    setAvailCells(Array.isArray(cells) ? cells.filter((c) => c.listingId === listingId) : [])
  }

  const addSlot = async (listingId) => {
    if (!slotText) {
      setError('Enter a start date & time for the slot.')
      return
    }
    const iso = new Date(slotText).toISOString()
    const owner = listings.find((l) => l.listing?.id === listingId)?.profileId
    if (!owner) return
    try {
      await organizationApi.addSlotOnBehalf(owner, listingId, { startTime: iso, durationMinutes: 60 })
      setSlotText('')
      const { data: cells } = await organizationApi.consolidatedAvailability()
      setAvailCells(Array.isArray(cells) ? cells.filter((c) => c.listingId === listingId) : [])
      setNotice('Availability slot added on behalf of the managed profile.')
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to add slot')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        Icon={Store}
        eyebrow="Agency"
        title="Manage Listings"
        sub="All listings across your managed profiles."
        actions={
          !showCreate && (
            <button onClick={openCreate} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold ${t.primary}`}>
              <Plus className="h-4 w-4" /> New listing
            </button>
          )
        }
      />

      <ErrorBar message={error} />
      <NoticeBar message={notice} />

      {/* Filters */}
      <div className={`flex flex-wrap items-center gap-2 rounded-2xl p-3 text-sm ${t.card}`}>
        <select value={profileId} onChange={(e) => setProfileId(e.target.value)} className={t.input}>
          <option value="">All profiles</option>
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>{p.businessName || p.displayName || `#${p.id}`}</option>
          ))}
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={t.input}>
          <option value="">All categories</option>
          {SERVICE_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={t.input}>
          <option value="">All statuses</option>
          {FILTER_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {showCreate && (
        <div className={`rounded-3xl p-6 ${t.card} space-y-3`}>
          <h2 className={`text-lg font-semibold ${t.text}`}>Publish listing on behalf of a managed profile</h2>
          <select value={createFor} onChange={(e) => setCreateFor(e.target.value)} className={t.input}>
            <option value="">Select managed profile…</option>
            {profiles.filter((p) => p.status === 'ACTIVE').map((p) => (
              <option key={p.id} value={p.id}>{p.businessName || p.displayName || `#${p.id}`}</option>
            ))}
          </select>
          <input name="title" value={form.title} onChange={update} placeholder="Listing title" className={t.input} />
          <textarea name="description" value={form.description} onChange={update} rows="2" placeholder="Description" className={t.input} />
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
          <input name="tags" value={form.tags} onChange={update} placeholder="Tags (comma separated)" className={t.input} />
          <div className="flex gap-2">
            <button onClick={save} disabled={busy || !form.title || !form.category} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50 ${t.primary}`}>
              <Check className="h-4 w-4" /> {busy ? 'Saving…' : 'Submit for approval'}
            </button>
            <button onClick={() => setShowCreate(false)} className={`rounded-xl px-4 py-2.5 text-sm ${t.ghost}`}>Cancel</button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
          <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
          <p className={t.sub}>Loading listings...</p>
        </div>
      ) : listings.length === 0 && !showCreate ? (
        <EmptyState icon={Store} title="No listings match" sub="Try adjusting your filters or create a new listing." />
      ) : (
        <div className="space-y-3">
          {listings.map(({ profileId: pid, profileName, listing: l }) => (
            <div key={l.id} className={`rounded-2xl p-4 ${t.card}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`font-semibold ${t.text}`}>{l.title}</span>
                    <Badge status={l.paused ? 'PAUSED' : l.status} />
                  </div>
                  <div className={`mt-1 text-xs ${t.sub}`}>
                    {profileName} · {categoryLabel(l.category)} · {l.price} {l.currency} · {l.durationMinutes} min
                    {' · '}{l.availableSlots} open / {l.blockedSlots} booked
                  </div>
                </div>
                <button onClick={() => toggleAvail(l.id)} className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-medium transition ${t.ghost}`}>
                  <CalendarClock className="h-3.5 w-3.5" /> {availFor === l.id ? 'Close' : 'Availability'}
                </button>
              </div>
              {availFor === l.id && (
                <div className={`mt-4 space-y-3 rounded-xl p-4 ${t.border} ${t.d ? 'bg-white/[0.03]' : 'bg-slate-50'}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <input type="datetime-local" value={slotText} onChange={(e) => setSlotText(e.target.value)} className={`rounded-xl px-3 py-2 text-sm ${t.d ? 'border border-white/10 bg-white/5 text-white' : 'border border-slate-300 bg-white text-slate-800'}`} />
                    <button onClick={() => addSlot(l.id)} className={`rounded-xl px-3 py-2 text-xs font-semibold ${t.primary}`}>Add 60-min slot</button>
                  </div>
                  {availCells.length === 0 && <p className={`text-xs ${t.sub}`}>No availability yet for this listing.</p>}
                  <div className="space-y-1.5">
                    {availCells.map((s) => (
                      <div key={s.slotId} className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${t.card}`}>
                        <span className={t.sub}>{new Date(s.startTime).toLocaleString()} · {s.durationMinutes} min</span>
                        {s.locked ? (
                          <span className="text-xs font-medium text-amber-400">Booked · {s.bookingReference}</span>
                        ) : (
                          <span className="text-xs text-emerald-400">Available</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Badge({ status }) {
  const t = useProviderTheme()
  const tone = STATUS_TONE[status] || 'neutral'
  const map = {
    green: t.d ? 'bg-emerald-500/15 text-emerald-400 ring-emerald-400/30' : 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    amber: t.d ? 'bg-amber-500/15 text-amber-400 ring-amber-400/30' : 'bg-amber-50 text-amber-700 ring-amber-200',
    red: t.d ? 'bg-red-500/15 text-red-400 ring-red-400/30' : 'bg-red-50 text-red-700 ring-red-200',
    neutral: t.d ? 'bg-slate-500/15 text-slate-300 ring-slate-400/30' : 'bg-slate-100 text-slate-600 ring-slate-200',
  }
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${map[tone]}`}>{status}</span>
}