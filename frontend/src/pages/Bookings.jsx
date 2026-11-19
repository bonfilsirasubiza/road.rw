import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, MapPin, Download, Trash2, CheckCircle2, Receipt, ArrowRight, ExternalLink, Loader2 } from 'lucide-react'
import { clientBookingsApi } from '../api/experiences'
import { receiptsApi } from '../api/receipts'
import { downloadBookingReceipt } from '../utils/downloadReceipt'
import { getLocalBookings, getLocalReceipts, removeLocalBooking } from '../utils/bookingsStore'
import { useToast } from '../context/ToastContext'

function normalizeApiBooking(b = {}) {
  return {
    id: b.id || b.reference,
    title: b.listingTitle || b.title || `Booking #${b.listingId || ''}`,
    category: b.category || 'Experience',
    location: b.locationName || b.location || b.city || b.venue || 'See booking details',
    date: b.slotStart ? new Date(b.slotStart).toLocaleString() : (b.date || 'Scheduled'),
    reference: b.reference || b.referenceCode || `BK-${b.id}`,
    status: b.status || 'Confirmed',
    cost: b.price != null ? String(b.price) : (b.cost || 'Confirmed'),
    source: 'api',
  }
}

function normalizeApiReceipt(r = {}) {
  return {
    id: r.id || r.receiptNumber,
    title: r.description || r.title || 'Payment receipt',
    reference: r.reference || r.receiptNumber || r.referenceCode || 'RECEIPT',
    date: r.issuedAt ? new Date(r.issuedAt).toLocaleDateString() : (r.date || ''),
    amount: r.amountMinor != null && r.currency ? `${r.amountMinor} ${r.currency}` : (r.amount || 'Paid'),
    status: r.status || 'Paid & Verified',
    location: r.location || '',
    source: 'api',
  }
}

export default function Bookings() {
  const toast = useToast()
  const [apiBookings, setApiBookings] = useState([])
  const [apiReceipts, setApiReceipts] = useState([])
  const [localBookings, setLocalBookings] = useState([])
  const [localReceipts, setLocalReceipts] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    setLocalBookings(getLocalBookings())
    setLocalReceipts(getLocalReceipts())
    try {
      const [bRes, rRes] = await Promise.allSettled([clientBookingsApi.mine(), receiptsApi.list({ page: 0, size: 20 })])
      if (bRes.status === 'fulfilled') setApiBookings(Array.isArray(bRes.value?.data) ? bRes.value.data.map(normalizeApiBooking) : [])
      if (rRes.status === 'fulfilled') {
        const rows = Array.isArray(rRes.value?.data?.content) ? rRes.value.data.content : (Array.isArray(rRes.value?.data) ? rRes.value.data : [])
        setApiReceipts(rows.map(normalizeApiReceipt))
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const bookings = useMemo(() => {
    const seen = new Set()
    return [...localBookings, ...apiBookings].filter((b) => {
      const k = b.reference || b.id
      if (!k || seen.has(k)) return false
      seen.add(k)
      return true
    })
  }, [localBookings, apiBookings])

  const receipts = useMemo(() => {
    const seen = new Set()
    return [...localReceipts, ...apiReceipts].filter((r) => {
      const k = r.reference || r.id
      if (!k || seen.has(k)) return false
      seen.add(k)
      return true
    })
  }, [localReceipts, apiReceipts])

  const handleCancelBooking = async (booking) => {
    if (booking.source === 'api' && booking.id && !String(booking.id).startsWith('local-')) {
      try { await clientBookingsApi.cancel(booking.id); toast.success('Booking cancelled') } catch (err) { toast.error(err?.message || 'Failed to cancel booking'); return }
      await load()
      return
    }
    setLocalBookings(removeLocalBooking(booking.id || booking.reference))
    toast.success('Booking removed')
  }

  return (
    <div className="px-cine-page">
      <section className="px-cine-section px-cine-card px-cine-card--pad" data-px-reveal>
        <div className="px-cine-split">
          <div>
            <span className="px-cine-badge inline-flex items-center gap-2">
              <Receipt className="h-3.5 w-3.5" aria-hidden="true" /> Itinerary
            </span>
            <h1 className="px-cine-title mt-3">
              My Bookings &amp; <span className="italic text-[#D61C38]">Receipts</span>
            </h1>
            <p className="px-cine-copy">
              Manage confirmed experiences, view schedules, and download payment receipts/tickets.
            </p>
            <div className="px-cine-tabs mt-5">
              <button type="button" onClick={load}>Refresh</button>
            </div>
          </div>
          <div className="relative min-h-[190px] overflow-hidden rounded-[26px]" aria-hidden="true">
            <img
              src="/assets/images/1566073771259-6a8506099945.jpg"
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-tr from-[#1c1516]/70 via-[#1c1516]/10 to-transparent" />
            <img
              src="/assets/images/1533130061792-64b345e4a833.jpg"
              alt=""
              loading="lazy"
              className="absolute -bottom-8 right-[-8%] h-[78%] w-[58%] rotate-6 rounded-[34px] object-cover shadow-2xl ring-[6px] ring-white/80"
            />
            <span className="px-cine-floating-mark" style={{ bottom: 14, left: 14 }}>
              <Calendar className="h-5 w-5" />
            </span>
          </div>
        </div>
        <div className="px-cine-stat-strip mt-6">
          <div className="px-cine-stat"><strong>{bookings.length}</strong><span>Active bookings</span></div>
          <div className="px-cine-stat"><strong>{receipts.length}</strong><span>Saved receipts</span></div>
        </div>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-head">
          <h2 className="px-cine-title flex items-center gap-2"><Calendar className="h-5 w-5 text-[#D61C38]" aria-hidden="true" /> Confirmed Bookings</h2>
          <p className="px-cine-copy">Your confirmed plans, ready when you are.</p>
        </div>
        {loading ? (
          <div className="px-cine-card px-cine-card--pad flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-[#D61C38]" /></div>
        ) : bookings.length === 0 ? (
          <div className="px-cine-empty">
            <Calendar className="h-8 w-8 text-[#D61C38]" aria-hidden="true" />
            <h3>No bookings yet</h3>
            <p>Book an experience or event from the dashboard or marketplace and it will appear here.</p>
            <Link to="/experiences" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#E0123F] to-[#B8002F] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:from-[#D61C38] hover:to-[#9E0027] active:scale-95">Find an experience <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
          </div>
        ) : (
          <div className="px-cine-grid px-cine-grid--wide">
            {bookings.map((booking) => (
              <article key={booking.reference || booking.id} className="px-cine-card px-cine-card--pad flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-cine-badge inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3" aria-hidden="true" />{booking.status || 'Confirmed'}</span>
                    <span className="font-mono text-xs font-bold text-slate-400">{booking.reference}</span>
                  </div>
                  <h3 className="px-cine-title text-lg">{booking.title}</h3>
                  <div className="space-y-1 text-xs text-slate-500">
                    <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 shrink-0 text-[#D61C38]" aria-hidden="true" /><span>{booking.location}</span></p>
                    <p className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 shrink-0 text-[#D61C38]" aria-hidden="true" /><span>{booking.date}</span></p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <button type="button" onClick={() => downloadBookingReceipt(booking)} className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#E0123F] to-[#B8002F] py-2 text-xs font-semibold text-white shadow-sm transition hover:from-[#D61C38] hover:to-[#9E0027] active:scale-95"><Download className="h-3.5 w-3.5" aria-hidden="true" />Download Ticket</button>
                  <button type="button" onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(booking.location || '')}`, '_blank', 'noopener,noreferrer')} className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200" title="Get directions"><ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /></button>
                  <button type="button" onClick={() => handleCancelBooking(booking)} className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-[#D61C38]" title="Cancel/remove booking"><Trash2 className="h-3.5 w-3.5" aria-hidden="true" /></button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-head">
          <h2 className="px-cine-title flex items-center gap-2"><Receipt className="h-5 w-5 text-[#D61C38]" aria-hidden="true" /> Immutable Receipts</h2>
          <p className="px-cine-copy">Every payment, kept for the record.</p>
        </div>
        <div className="px-cine-card overflow-hidden">
          {receipts.length === 0 ? (
            <div className="px-cine-empty border-0 bg-transparent">No receipts yet. They appear here after a payment succeeds.</div>
          ) : (
            <div className="px-cine-table-wrap m-3">
              <div className="px-cine-list p-2">
                {receipts.map((receipt) => (
                  <div key={receipt.reference || receipt.id} className="px-cine-list-item flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2"><h4 className="text-xs font-bold text-slate-900">{receipt.title}</h4><span className="font-mono text-[10px] text-slate-400">({receipt.reference})</span></div>
                      <p className="text-[11px] text-slate-500">Issued on {receipt.date || '—'} • Amount: <span className="font-semibold text-slate-700">{receipt.amount}</span></p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="px-cine-badge">{receipt.status}</span>
                      <button type="button" onClick={() => downloadBookingReceipt({ ...receipt, location: receipt.location || '' })} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"><Download className="h-3.5 w-3.5" aria-hidden="true" />Receipt</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
