import { useState, useEffect, useCallback } from 'react'
import api from '../../api/client'
import { Store, Plus, X, Check, Loader2, Wallet, MapPin, Tag } from 'lucide-react'

const fmtRwf = (v) => `₣${Number(v || 0).toLocaleString('en-US')}`

const EMPTY = { title: '', category: '', city: '', address: '', description: '', priceRwf: '', capacity: '10' }

export default function ProviderExperiences() {
  const [items, setItems] = useState([])
  const [cats, setCats] = useState([])
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)
  const [error, setError] = useState(null)

  const load = useCallback(() => {
    api.get('/marketplace/provider/my')
      .then((res) => setItems(res.data || []))
      .catch((err) => setToast({ kind: 'error', text: err.response?.data?.message || 'Failed to load experiences.' }))
  }, [])

  useEffect(() => {
    api.get('/marketplace/categories').then((res) => setCats(res.data || [])).catch(() => {})
    load()
  }, [load])

  const flash = (text, kind = 'success') => {
    setToast({ text, kind })
    setTimeout(() => setToast(null), 3000)
  }

  const create = async () => {
    setBusy(true)
    setError(null)
    try {
      await api.post('/marketplace/provider', { ...form, priceRwf: Number(form.priceRwf || 0), capacity: Number(form.capacity || 10) })
      setOpen(false)
      setForm(EMPTY)
      flash('Experience published to the Marketplace')
      load()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish experience.')
    } finally { setBusy(false) }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Marketplace experiences</h1>
          <p className="mt-1 text-sm text-slate-500">Experiences you offer on ROAD — members redeem them with their Road Wallet.</p>
        </div>
        <button onClick={() => { setOpen(true); setError(null) }}
          className="inline-flex items-center gap-2 rounded-xl bg-accent-gradient px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition hover:shadow-primary/40">
          <Plus className="h-4 w-4" /> New experience
        </button>
      </div>

      {toast && (
        <div className={`mb-4 rounded-xl px-4 py-3 text-sm font-semibold text-white ${toast.kind === 'error' ? 'bg-red-600' : 'bg-slate-900'}`}>
          {toast.text}
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-primary shadow-lg shadow-primary/25">
            <Store className="h-7 w-7" />
          </div>
          <h3 className="mt-4 font-bold text-slate-900">No experiences yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">Publish your first experience and list it in the Road Marketplace.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((x) => (
            <div key={x.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <h3 className="font-bold text-slate-900">{x.title}</h3>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">active</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 capitalize">{String(x.category).toLowerCase()}</p>
              <div className="mt-3 space-y-1.5 text-xs text-slate-500">
                <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-primary" /> {x.city} · {x.address || '—'}</p>
                <p className="flex items-center gap-1.5"><Tag className="h-3.5 w-3.5 text-primary" /> {fmtRwf(x.priceRwf)}</p>
                <p className="flex items-center gap-1.5"><Wallet className="h-3.5 w-3.5 text-primary" /> {x.redeemedCount}/{x.capacity} redeemed</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {open && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(12,8,20,0.6)', zIndex: 60 }}
          className="backdrop-blur-sm flex items-center justify-center p-4" onClick={() => { if (!busy) setOpen(false) }}>
          <div className="w-full max-w-lg overflow-hidden rounded-[1.75rem] bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="h-1.5 w-full bg-accent-gradient" />
            <div className="p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-slate-900">New experience</h3>
                <button onClick={() => setOpen(false)} className="rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"><X className="h-4 w-4" /></button>
              </div>

              {error && (
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-red-200">
                  <X className="h-4 w-4" /> {error}
                </div>
              )}

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Title *"
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-primary sm:col-span-2" />
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-primary">
                  <option value="">Category *</option>
                  {cats.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
                </select>
                <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City *"
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-primary" />
                <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Address"
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-primary sm:col-span-2" />
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Short description"
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-primary sm:col-span-2" rows="2" />
                <input value={form.priceRwf} onChange={(e) => setForm({ ...form, priceRwf: e.target.value })} placeholder="Price in RWF *" type="number" min="0"
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-primary" />
                <input value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} placeholder="Capacity (default 10)" type="number" min="1"
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-primary" />
              </div>

              <div className="mt-5 flex gap-2.5">
                <button onClick={() => setOpen(false)} className="flex-1 rounded-xl bg-slate-100 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200">Cancel</button>
                <button onClick={create} disabled={busy || !form.title || !form.category || !form.city}
                  className="flex-[2] inline-flex items-center justify-center gap-2 rounded-xl bg-accent-gradient py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition disabled:opacity-60">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Publish experience
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}