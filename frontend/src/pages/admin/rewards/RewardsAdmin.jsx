import { useState, useEffect, useCallback } from 'react'
import api from '../../../api/client'
import { Gift, Star, Wallet, CreditCard, CalendarDays, Ticket, Loader2, Building2, Plus, Trash2, X } from 'lucide-react'
import { listSponsors, assignEventSponsor, removeEventSponsor } from '../../../api/rewards'

const fmt = (v) => Number(v || 0).toLocaleString('en-US')
const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'

const ACTION_LABEL = {
  PROFILE_COMPLETE: 'Profile completed', PHONE_VERIFIED: 'Phone verified', IDENTITY_VERIFIED: 'Identity verified',
  MEANINGFUL_INTERACTION: 'Meaningful introduction', SUCCESSFUL_MATCH: 'Successful match', CARD_SENT: 'Road Card sent',
  EVENT_ATTENDED: 'Event attended', REFERRAL_VERIFIED_FRIEND: 'Referred user verified', REFERRAL_PAYING_USER: 'Referred paying user',
  POSITIVE_FEEDBACK: 'Positive feedback', MISSION_COMPLETED: 'Mission completed',
}

export default function RewardsAdmin() {
  const [dash, setDash] = useState(null)
  const [ledger, setLedger] = useState([])
  const [total, setTotal] = useState(0)
  const [walletLedger, setWalletLedger] = useState([])
  const [walletTotal, setWalletTotal] = useState(0)
  const [cards, setCards] = useState([])
  const [events, setEvents] = useState([])
  const [sponsors, setSponsors] = useState([])
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [sponsorModal, setSponsorModal] = useState(null)
  const [sponsorSaving, setSponsorSaving] = useState(false)

  const load = useCallback((p) => {
    setLoading(true)
    Promise.all([
      api.get('/admin/rewards/dashboard'),
      api.get('/admin/rewards/points-ledger', { params: { page: p, size: 15 } }),
      api.get('/admin/rewards/wallet-ledger', { params: { page: 0, size: 15 } }),
      api.get('/admin/rewards/cards'),
      api.get('/admin/rewards/events'),
      listSponsors(),
    ])
      .then(([d, pl, wl, c, e, s]) => {
        setDash(d.data)
        setLedger(pl.data?.content || [])
        setTotal(pl.data?.totalElements || 0)
        setWalletLedger(wl.data?.content || [])
        setWalletTotal(wl.data?.totalElements || 0)
        setCards(c.data || [])
        setEvents(e.data || [])
        setSponsors(s.data || [])
      })
      .catch(() => { /* admin page */ })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load(page) }, [page, load])

  const SPONSOR_LEVELS = ['TITLE', 'PRESENTING', 'SUPPORTING', 'COMMUNITY']
  const [toast, setToast] = useState(null)

  const flash = (text, kind = 'success') => {
    setToast({ text, kind })
    setTimeout(() => setToast(null), 3500)
  }

  const handleAssignSponsor = async (eventId, sponsorId, level) => {
    setSponsorSaving(true)
    try {
      await assignEventSponsor(eventId, sponsorId, level)
      flash('Sponsor assigned')
      load(page)
      setSponsorModal(null)
    } catch (err) {
      flash(err.response?.data?.message || 'Failed to assign sponsor', 'error')
    } finally {
      setSponsorSaving(false)
    }
  }

  const handleRemoveSponsor = async (eventId) => {
    setSponsorSaving(true)
    try {
      await removeEventSponsor(eventId)
      flash('Sponsor removed')
      load(page)
    } catch (err) {
      flash(err.response?.data?.message || 'Failed to remove sponsor', 'error')
    } finally {
      setSponsorSaving(false)
    }
  }

  const openSponsorModal = (event) => {
    setSponsorModal(event)
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-slate-900">Reward Economy</h1>
        <p className="mt-1 text-sm text-slate-500">Govern the points engine, wallets, cards and events (ROAD-NET-STRATEGY-DOC §14).</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ['Points issued', dash?.pointsIssued, Star, 'text-amber-600 bg-amber-50'],
              ['Wallet entries', dash?.walletLedgerEntries, Wallet, 'text-emerald-600 bg-emerald-50'],
              ['Cards catalogue', dash?.cardsCatalogue, CreditCard, 'text-red-600 bg-red-50'],
              ['Events active', dash?.eventsActive, CalendarDays, 'text-red-600 bg-red-50'],
              ['Bookings', dash?.bookings, Ticket, 'text-rose-600 bg-rose-50'],
              ['Attendance', dash?.attended, Gift, 'text-teal-600 bg-teal-50'],
            ].map(([label, value, Icon, cls]) => (
              <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${cls}`}><Icon className="h-4 w-4" /></div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">{fmt(value)}</div>
                <div className="text-xs text-slate-500">{label}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="font-bold text-slate-900">Points by action</h2>
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 p-5 sm:grid-cols-2">
                {dash?.pointsByAction && Object.entries(dash.pointsByAction).map(([action, count]) => (
                  <div key={action} className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">{ACTION_LABEL[action] || action.replace(/_/g, ' ').toLowerCase()}</span>
                    <span className="font-bold text-slate-900">{fmt(count)}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4 flex items-center justify-between">
                <h2 className="font-bold text-slate-900">Latest points ledger</h2>
                <span className="text-xs text-slate-400">{fmt(total)} rows</span>
              </div>
              <div className="max-h-80 overflow-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-slate-50 text-left text-xs font-semibold text-slate-500">
                    <tr><th className="px-4 py-2.5">Action</th><th className="px-4 py-2.5">User</th><th className="px-4 py-2.5 text-right">Δ</th><th className="px-4 py-2.5">When</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledger.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-semibold text-slate-800">{ACTION_LABEL[r.action] || r.action}</td>
                        <td className="px-4 py-2.5 text-slate-400">#{r.user?.id}</td>
                        <td className="px-4 py-2.5 text-right font-bold text-emerald-600">+{fmt(r.value)}</td>
                        <td className="px-4 py-2.5 text-slate-400">{fmtDate(r.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
                <button disabled={page === 0} onClick={() => setPage(page - 1)} className="text-xs font-semibold text-slate-500 disabled:opacity-30">← Prev</button>
                <span className="text-xs text-slate-400">page {page + 1}</span>
                <button disabled={ledger.length < 15} onClick={() => setPage(page + 1)} className="text-xs font-semibold text-slate-500 disabled:opacity-30">Next →</button>
              </div>
            </section>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="font-bold text-slate-900">Wallet ledger</h2>
                <p className="text-xs text-slate-400">{fmt(walletTotal)} entries</p>
              </div>
              <div className="max-h-80 overflow-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-slate-50 text-left text-xs font-semibold text-slate-500">
                    <tr><th className="px-4 py-2.5">Kind</th><th className="px-4 py-2.5">Description</th><th className="px-4 py-2.5 text-right">Δ</th><th className="px-4 py-2.5 text-right">Balance</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {walletLedger.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 text-xs font-bold text-slate-700">{r.kind}</td>
                        <td className="px-4 py-2.5 text-slate-500">{r.description}</td>
                        <td className={`px-4 py-2.5 text-right font-bold ${r.delta >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>{r.delta >= 0 ? '+' : ''}{fmt(r.delta)}</td>
                        <td className="px-4 py-2.5 text-right font-semibold text-slate-800">{fmt(r.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="grid gap-6">
              <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-slate-900">Road Cards catalogue</h2></div>
                <div className="grid gap-3 p-5 sm:grid-cols-2">
                  {cards.map((c) => (
                    <div key={c.id} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
                      <div className="text-sm font-bold text-slate-800">{c.title}</div>
                      <div className="text-xs text-slate-500">{c.category} · ₣{fmt(c.denomination)}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4 flex items-center justify-between">
                  <h2 className="font-bold text-slate-900">Active events</h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {events.map((e) => (
                    <div key={e.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-5 py-3 text-sm gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className="font-semibold text-slate-800 truncate">{e.title}</div>
                          {e.sponsor && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200">
                              <Building2 className="h-3 w-3 text-amber-600" />
                              {e.sponsor.businessName}
                              {e.sponsorLevel && <span className="text-amber-600">· {e.sponsorLevel}</span>}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400">{e.city} · {fmtDate(e.startsAt)}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-bold text-slate-500">+{e.pointsAward} pts</span>
                        {e.sponsor ? (
                          <button
                            onClick={() => handleRemoveSponsor(e.id)}
                            disabled={sponsorSaving}
                            className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600 ring-1 ring-red-200 transition hover:bg-red-100 disabled:opacity-50"
                            title="Remove sponsor"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            onClick={() => openSponsorModal(e)}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-200"
                            title="Assign sponsor"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </>
      )}

      {/* Sponsor Assignment Modal */}
      {sponsorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setSponsorModal(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Assign Sponsor</h2>
              <button onClick={() => setSponsorModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-sm text-slate-500 mb-4">{sponsorModal.title} · {sponsorModal.city}</p>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Organization</label>
                <select
                  value={sponsorModal._selectedSponsorId || ''}
                  onChange={(e) => setSponsorModal({ ...sponsorModal, _selectedSponsorId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">Select an organization</option>
                  {sponsors.map((s) => (
                    <option key={s.id} value={s.id}>{s.businessName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Sponsorship Level</label>
                <select
                  value={sponsorModal._selectedLevel || 'COMMUNITY'}
                  onChange={(e) => setSponsorModal({ ...sponsorModal, _selectedLevel: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                >
                  {SPONSOR_LEVELS.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setSponsorModal(null)}
                  className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleAssignSponsor(sponsorModal.id, sponsorModal._selectedSponsorId, sponsorModal._selectedLevel)}
                  disabled={sponsorSaving || !sponsorModal._selectedSponsorId}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:opacity-50"
                >
                  {sponsorSaving ? 'Saving...' : 'Assign Sponsor'}
                </button>
              </div>
            </div>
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