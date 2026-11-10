import { useState, useEffect, useCallback } from 'react'
import api from '../../api/client'
import { MapPin, CalendarDays, Users, Loader2, QrCode, BookmarkCheck, CheckCircle2, ArrowRight, PartyPopper, Target, Building2 } from 'lucide-react'

const fmtMoney = (v) => Number(v || 0).toLocaleString('en-US')
const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'

const CATEGORY_META = {
  DATING: 'bg-rose-50 text-rose-600 ring-rose-200',
  ADVENTURE: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  MUSIC: 'bg-red-50 text-red-700 ring-red-200',
  FOOD: 'bg-amber-50 text-amber-700 ring-amber-200',
  NETWORKING: 'bg-red-50 text-red-700 ring-red-200',
  WELLNESS: 'bg-teal-50 text-teal-700 ring-teal-200',
  SPORTS: 'bg-orange-50 text-orange-700 ring-orange-200',
  TRAVEL: 'bg-red-50 text-red-700 ring-red-200',
  GAMES: 'bg-red-50 text-red-700 ring-red-200',
  CULTURE: 'bg-slate-100 text-slate-700 ring-slate-200',
}

export default function RoadEvents() {
  const [tab, setTab] = useState('upcoming')
  const [events, setEvents] = useState([])
  const [mine, setMine] = useState([])
  const [wallet, setWallet] = useState(0)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [busy, setBusy] = useState(false)
  const [checkIn, setCheckIn] = useState(null)
  const [qr, setQr] = useState('')
  const [ticket, setTicket] = useState(null)

  // What the member will actually be charged. The list price is not it: a Road
  // Status discount is applied server-side, so booking from a discounted seat
  // used to quote the higher number and then charge the lower one.
  const payableFor = (e) =>
    Number(e.discountedPrice != null ? e.discountedPrice : e.price || 0)

  const discountShown = (e) =>
    Number(e.discountPercent || 0) > 0 && payableFor(e) < Number(e.price || 0)
      ? Number(e.discountPercent)
      : 0

  const walletShort = (e) => payableFor(e) > Number(wallet || 0)

  const load = useCallback(() => {
    setLoading(true)
    Promise.all([
      api.get('/rewards/events'),
      api.get('/rewards/events/mine'),
      api.get('/rewards/wallet').catch(() => null),
    ])
      .then(([e, m, w]) => {
        setEvents(e.data || [])
        setMine(m.data || [])
        setWallet(w?.data?.balance ?? w?.data?.walletBalance ?? 0)
      })
      .catch(() => setToast({ kind: 'error', text: 'Failed to load events.' }))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  const flash = (text, kind = 'success') => {
    setToast({ text, kind })
    setTimeout(() => setToast(null), 3500)
  }

  const book = async (id) => {
    setBusy(true)
    try {
      // useWallet is sent explicitly rather than left implicit. The server now
      // defaults it to charging, and this makes the intent visible at the call
      // site instead of depending on a server-side default.
      const res = await api.post(`/rewards/events/${id}/book`, { useWallet: true })
      setTicket(res.data)
      const paid = Number(res.data?.amountPaid || 0)
      flash(
        paid > 0
          ? `Booked — ₣${fmtMoney(paid)} RWF charged to your Road Wallet. QR ticket ready.`
          : `Booked — QR ticket ready for ${res.data.title}`,
      )
      load()
    } catch (err) { flash(err.response?.data?.message || 'Booking failed.', 'error') }
    finally { setBusy(false) }
  }

  const cancel = async (id) => {
    try {
      await api.post(`/rewards/events/${id}/cancel`)
      flash('Booking cancelled')
      load()
    } catch (err) { flash(err.response?.data?.message || 'Cancel failed.', 'error') }
  }

  const doCheckIn = async () => {
    if (!checkIn || !qr.trim()) return
    setBusy(true)
    try {
      const res = await api.post(`/rewards/events/${checkIn}/checkin`, { qr: qr.trim() })
      flash(`Check-in complete · +${res.data.awarded} points`)
      setCheckIn(null)
      setQr('')
      load()
    } catch (err) { flash(err.response?.data?.message || 'Check-in failed.', 'error') }
    finally { setBusy(false) }
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="relative overflow-hidden border-b border-slate-100 bg-white">
        <div className="relative mx-auto max-w-5xl px-6 py-8">
          <div className="flex flex-col items-center text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary ring-1 ring-primary/15">
              <PartyPopper className="h-3.5 w-3.5" /> Road Events
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 lg:text-4xl">
              Experiences worth <span className="bg-accent-gradient bg-clip-text text-transparent">showing up for</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-slate-500">
              Book, attend, and check in with the venue QR to earn +20 experience points per event.
            </p>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-px">
          {[['upcoming', 'Upcoming events'], ['mine', 'My bookings']].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`rounded-t-xl px-4 py-2.5 text-sm font-semibold transition ${tab === k ? 'border-b-2 border-primary text-slate-500' : 'border-b-2 border-transparent text-slate-500 hover:text-slate-800'}`}>
              {l}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {tab === 'upcoming' && (
            <div className="grid gap-4 sm:grid-cols-2">
              {events.map((e) => (
                <div key={e.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${CATEGORY_META[e.category]}`}>{e.category}</span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400"><Users className="h-3.5 w-3.5" /> {e.bookedCount}/{e.capacity}</span>
                  </div>
                  {e.sponsor && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
                      <Building2 className="h-3.5 w-3.5 text-amber-600" />
                      <span>Sponsored by {e.sponsor.businessName}</span>
                      {e.sponsorLevel && <span className="text-amber-600">· {e.sponsorLevel}</span>}
                    </div>
                  )}
                  <h3 className="mt-3 text-lg font-bold text-slate-900">{e.title}</h3>
                  <p className="mt-1 flex-1 text-sm text-slate-500">{e.description}</p>
                  {e.challenge && (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                      <Target className="h-3.5 w-3.5 text-primary" /> Challenge: {e.challenge} · +10 pts
                    </p>
                  )}
                  <div className="mt-3 space-y-1.5 text-xs text-slate-500">
                    <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-primary" /> {fmtDate(e.startsAt)}</div>
                    <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /> {e.venue} · {e.city}</div>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-xs font-semibold text-amber-600">+{e.pointsAward} pts on check-in</span>
                    {e.bookedByMe ? (
                      <button onClick={() => setTicket(null)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200 transition hover:bg-emerald-100">
                        <BookmarkCheck className="h-4 w-4" /> Booked
                      </button>
                    ) : (
                      <button onClick={() => book(e.id)} disabled={busy}
                        title={payableFor(e) > 0 ? `Charges ${fmtMoney(payableFor(e))} RWF from your Road Wallet` : 'Free to book'}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:opacity-50">
                        {payableFor(e) > 0 ? `Book seat · ₣${fmtMoney(payableFor(e))}` : 'Book seat'} <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {discountShown(e) > 0 && (
                    <p className="mt-1.5 text-right text-[11px] font-semibold text-emerald-600">
                      Road Status discount · list ₣{fmtMoney(e.price)}
                    </p>
                  )}
                  {payableFor(e) > 0 && (
                    <p className={`mt-1 text-right text-[11px] ${walletShort(e) ? 'font-semibold text-red-600' : 'text-slate-400'}`}>
                      {walletShort(e)
                        ? `Wallet short by ₣${fmtMoney(payableFor(e) - Number(wallet || 0))} — top up to book`
                        : `Charged to your Road Wallet (balance ₣${fmtMoney(wallet)})`}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'mine' && (
            <div className="grid gap-4 sm:grid-cols-2">
              {mine.map((m) => (
                <div key={m.eventId} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900">{m.title}</h3>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${m.status === 'ATTENDED' ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : m.status === 'CANCELLED' ? 'bg-red-50 text-red-600 ring-red-200' : 'bg-amber-50 text-amber-700 ring-amber-200'}`}>
                      {m.status}
                    </span>
                  </div>
                  <div className="mt-2 space-y-1.5 text-xs text-slate-500">
                    <div className="flex items-center gap-2"><CalendarDays className="h-3.5 w-3.5" /> {fmtDate(m.startsAt)}</div>
                    <div className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5" /> {m.city}</div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {m.status === 'BOOKED' && (
                      <>
                        <button onClick={() => setCheckIn(m.eventId)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800">
                          <QrCode className="h-3.5 w-3.5" /> Check in at venue
                        </button>
                        <button onClick={() => cancel(m.eventId)} className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 transition hover:text-red-600">Cancel</button>
                      </>
                    )}
                    {m.status === 'ATTENDED' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600"><CheckCircle2 className="h-4 w-4" /> Attendance recorded</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {loading && <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}
      </main>

      {/* Check-in modal */}
      {checkIn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => { setCheckIn(null); setQr('') }}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-slate-900">Venue check-in</h2>
            <p className="mt-1 text-sm text-slate-500">Enter the QR code shown at the venue to record attendance.</p>
            <input value={qr} onChange={(e) => setQr(e.target.value)} placeholder="QR code / event secret"
              className="mt-4 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-center text-sm font-bold tracking-widest outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            <button onClick={doCheckIn} disabled={busy || !qr.trim()}
              className="mt-4 w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:opacity-40">
              {busy ? 'Checking in…' : 'Confirm check-in'}
            </button>
          </div>
        </div>
      )}

      {/* Booking QR ticket */}
      {ticket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setTicket(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" /> Booking confirmed
            </span>
            <h2 className="mt-3 text-xl font-bold text-slate-900">{ticket.title}</h2>
            <p className="mt-1 text-sm text-slate-500">{ticket.venue} · {ticket.city}</p>
            <div className="mt-5 rounded-2xl bg-slate-900 p-5">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Entry QR</div>
              <div className="mt-2 text-xl font-extrabold tracking-widest text-white">{ticket.bookingQr}</div>
            </div>
            <p className="mt-3 text-xs text-slate-400">Keep this code — it is how you check in at the venue.</p>
          </div>
        </div>
      )}

      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl ${toast.kind === 'error' ? 'bg-red-600' : 'bg-slate-900'}`}>
          {toast.text}
        </div>
      )}
    </div>
  )
}