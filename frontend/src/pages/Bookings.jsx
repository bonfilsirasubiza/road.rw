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
    <div className="flex h-screen w-full flex-col overflow-hidden bg-slate-50/50 p-0 text-slate-800">
      <div className="no-scrollbar flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto w-full max-w-6xl space-y-6">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
            <div>
              <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900">
                <span>My Bookings & Receipts</span>
                <span className="rounded-full border border-rose-100 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-600">{bookings.length} Active</span>
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">Manage confirmed experiences, view schedules, and download payment receipts/tickets.</p>
            </div>
            <button type="button" onClick={load} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Refresh</button>
          </div>

          <section className="space-y-4">
            <h2 className="flex items-center gap-2 px-1 text-sm font-bold uppercase tracking-wider text-slate-900"><Calendar className="h-4 w-4 text-rose-600" /> Confirmed Bookings</h2>
            {loading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-rose-600" /></div>
            ) : bookings.length === 0 ? (
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"><Calendar className="h-6 w-6" /></div>
                <h3 className="text-sm font-bold text-slate-900">No bookings yet</h3>
                <p className="mx-auto max-w-sm text-xs text-slate-500">Book an experience or event from the dashboard or marketplace and it will appear here.</p>
                <Link to="/experiences" className="mt-2 inline-flex items-center gap-2 rounded-full bg-rose-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-rose-700">Find an experience <ArrowRight className="h-3.5 w-3.5" /></Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {bookings.map((booking) => (
                  <article key={booking.reference || booking.id} className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700"><CheckCircle2 className="h-3 w-3" />{booking.status || 'Confirmed'}</span>
                        <span className="font-mono text-xs font-bold text-slate-400">{booking.reference}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{booking.title}</h3>
                      <div className="space-y-1 text-xs text-slate-500">
                        <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 shrink-0 text-rose-500" /><span>{booking.location}</span></p>
                        <p className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 shrink-0 text-rose-500" /><span>{booking.date}</span></p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <button type="button" onClick={() => downloadBookingReceipt(booking)} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 active:scale-95"><Download className="h-3.5 w-3.5" />Download Ticket</button>
                      <button type="button" onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(booking.location || '')}`, '_blank', 'noopener,noreferrer')} className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200" title="Get directions"><ExternalLink className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => handleCancelBooking(booking)} className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600" title="Cancel/remove booking"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4 pt-2">
            <h2 className="flex items-center gap-2 px-1 text-sm font-bold uppercase tracking-wider text-slate-900"><Receipt className="h-4 w-4 text-rose-600" /> Immutable Receipts</h2>
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              {receipts.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">No receipts yet. They appear here after a payment succeeds.</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {receipts.map((receipt) => (
                    <div key={receipt.reference || receipt.id} className="flex flex-col gap-3 p-4 transition-colors hover:bg-slate-50/60 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2"><h4 className="text-xs font-bold text-slate-900">{receipt.title}</h4><span className="font-mono text-[10px] text-slate-400">({receipt.reference})</span></div>
                        <p className="text-[11px] text-slate-500">Issued on {receipt.date || '—'} • Amount: <span className="font-semibold text-slate-700">{receipt.amount}</span></p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">{receipt.status}</span>
                        <button type="button" onClick={() => downloadBookingReceipt({ ...receipt, location: receipt.location || '' })} className="flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"><Download className="h-3.5 w-3.5" />Receipt</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
