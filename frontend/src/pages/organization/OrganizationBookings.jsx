import { useEffect, useState } from 'react'
import { organizationApi } from '../../api/organization'
import { useProviderTheme, PageHeader, ErrorBar, NoticeBar, EmptyState } from '../../components/provider/ProviderUI'
import { BookOpen, Check, X } from 'lucide-react'

const STATUS_ORDER = ['REQUESTED', 'CONFIRMED', 'COMPLETED', 'DECLINED']

const STATUS_TONE = {
  REQUESTED: 'blue',
  CONFIRMED: 'green',
  COMPLETED: 'neutral',
  DECLINED: 'red'
}

export default function OrganizationBookings() {
  const [bookings, setBookings] = useState([])
  const [profiles, setProfiles] = useState([])
  const [profileId, setProfileId] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const t = useProviderTheme()

  const sorted = [...bookings].sort(
    (a, b) => (STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)) || (new Date(b.createdAt) - new Date(a.createdAt))
  )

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
    organizationApi
      .listBookings(params)
      .then(({ data }) => setBookings(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load bookings'))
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
  }, [profileId, status])

  const act = async (fn, id, msg) => {
    setError(null); setNotice(null)
    try {
      await fn(id)
      setNotice(msg)
      await load()
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader Icon={BookOpen} eyebrow="Agency" title="Manage Bookings" sub="Confirm, manage, and track bookings across every managed profile." />

      <ErrorBar message={error} />
      <NoticeBar message={notice} />

      <div className={`flex flex-wrap items-center gap-2 rounded-2xl p-3 text-sm ${t.card}`}>
        <select value={profileId} onChange={(e) => setProfileId(e.target.value)} className={t.input}>
          <option value="">All profiles</option>
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>{p.businessName || p.displayName || `#${p.id}`}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={t.input}>
          <option value="">All statuses</option>
          {STATUS_ORDER.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
          <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
          <p className={t.sub}>Loading bookings...</p>
        </div>
      ) : sorted.length === 0 ? (
        <EmptyState icon={BookOpen} title="No bookings match" sub="Try adjusting your filters." />
      ) : (
        <div className="space-y-3">
          {sorted.map((b) => (
            <div key={b.id} className={`rounded-2xl p-4 ${t.card}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`font-semibold ${t.text}`}>{b.listingTitle}</span>
                    <Badge status={b.status} />
                  </div>
                  <div className={`mt-1 text-xs ${t.sub}`}>
                    Ref <b className={t.text}>{b.reference}</b> · {b.guests} guest(s){b.clientName ? ` · ${b.clientName}` : ''} · {b.slotStart ? new Date(b.slotStart).toLocaleString() : ''}
                    {b.price != null ? ` · ${b.price} ${b.currency}` : ''}
                  </div>
                  {b.note && <div className={`mt-1 text-xs italic ${t.muted}`}>“{b.note}”</div>}
                </div>
                <div className="flex shrink-0 gap-2">
                  {b.status === 'REQUESTED' && (
                    <>
                      <button onClick={() => act(organizationApi.confirmBooking, b.id, 'Booking confirmed.')} className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold ${t.primary}`}>
                        <Check className="h-3.5 w-3.5" /> Confirm
                      </button>
                      <button onClick={() => act(organizationApi.declineBooking, b.id, 'Booking declined.')} className={`inline-flex items-center gap-1 rounded-xl bg-red-500/15 px-3 py-1.5 text-xs font-semibold ring-1 ${t.d ? 'text-red-400 ring-red-400/30 hover:bg-red-500/25' : 'text-red-700 ring-red-200 hover:bg-red-100'}`}>
                        <X className="h-3.5 w-3.5" /> Decline
                      </button>
                    </>
                  )}
                  {b.status === 'CONFIRMED' && (
                    <button onClick={() => act(organizationApi.completeBooking, b.id, 'Booking completed.')} className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold ${t.ghost}`}>
                      <Check className="h-3.5 w-3.5" /> Mark completed
                    </button>
                  )}
                </div>
              </div>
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
    blue: t.d ? 'bg-red-500/15 text-red-400 ring-red-400/30' : 'bg-red-50 text-red-700 ring-red-200',
    green: t.d ? 'bg-emerald-500/15 text-emerald-400 ring-emerald-400/30' : 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    red: t.d ? 'bg-red-500/15 text-red-400 ring-red-400/30' : 'bg-red-50 text-red-700 ring-red-200',
    neutral: t.d ? 'bg-slate-500/15 text-slate-300 ring-slate-400/30' : 'bg-slate-100 text-slate-600 ring-slate-200',
  }
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${map[tone]}`}>{status}</span>
}