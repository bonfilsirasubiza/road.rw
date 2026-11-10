import { useCallback, useEffect, useState } from 'react'
import { Image, Plus, Save, Trash2, Loader2, AlertCircle } from 'lucide-react'
import {
  listAuthSlides, createAuthSlide, updateAuthSlide, deleteAuthSlide,
} from '../../../api/admin'

const BLANK = {
  imageUrl: '',
  imageAlt: '',
  badge: '',
  quote: '',
  quoteAuthor: '',
  sortOrder: 10,
  active: true,
}

const input = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20'

export default function AuthSlidesPanel() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    listAuthSlides()
      .then(({ data }) => setRows(Array.isArray(data) ? data : []))
      .catch((e) => setError(e.response?.data?.message || 'Could not load auth slides.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  const patch = (id, key, value) => {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, [key]: value } : row)))
    setSaved('')
  }

  const add = () => {
    setRows((prev) => [...prev, {
      ...BLANK,
      id: `new-${Date.now()}`,
      sortOrder: (prev.length + 1) * 10,
    }])
  }

  const save = async (row) => {
    setBusyId(row.id)
    setError('')
    setSaved('')
    const payload = {
      imageUrl: row.imageUrl,
      imageAlt: row.imageAlt,
      badge: row.badge,
      quote: row.quote,
      quoteAuthor: row.quoteAuthor,
      sortOrder: Number(row.sortOrder) || 0,
      active: row.active !== false,
    }
    try {
      const res = String(row.id).startsWith('new-')
        ? await createAuthSlide(payload)
        : await updateAuthSlide(row.id, payload)
      setRows((prev) => prev.map((r) => (r.id === row.id ? res.data : r)))
      setSaved('Slide saved.')
      setTimeout(() => setSaved(''), 2500)
    } catch (e) {
      setError(e.response?.data?.message || 'Could not save this slide.')
    } finally {
      setBusyId(null)
    }
  }

  const remove = async (row) => {
    if (String(row.id).startsWith('new-')) {
      setRows((prev) => prev.filter((r) => r.id !== row.id))
      return
    }
    if (!window.confirm('Delete this slide from the login and register pages?')) return
    setBusyId(row.id)
    setError('')
    try {
      await deleteAuthSlide(row.id)
      setRows((prev) => prev.filter((r) => r.id !== row.id))
    } catch (e) {
      setError(e.response?.data?.message || 'Could not delete this slide.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Image className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-extrabold text-slate-900">Login &amp; register slides</h3>
            <p className="text-sm text-slate-500">
              The rotating quotes and images on both auth screens. Inactive slides stay stored.
            </p>
          </div>
        </div>
        <button type="button" onClick={add} className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800">
          <Plus className="h-4 w-4" /> Add slide
        </button>
      </div>

      {error && (
        <p className="mb-3 flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          <AlertCircle className="h-4 w-4" /> {error}
        </p>
      )}
      {saved && <p className="mb-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">{saved}</p>}

      {loading ? (
        <p className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading slides...
        </p>
      ) : rows.length === 0 ? (
        <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          No slides yet. The bundled defaults are showing on the auth pages until you add one.
        </p>
      ) : (
        <div className="space-y-4">
          {rows.map((row) => (
            <div key={row.id} className="rounded-2xl border border-slate-200 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="sm:col-span-2">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-400">Image URL</span>
                  <input className={input} value={row.imageUrl || ''} onChange={(e) => patch(row.id, 'imageUrl', e.target.value)} placeholder="/assets/images/... or https://..." />
                </label>
                <label>
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-400">Alt text</span>
                  <input className={input} value={row.imageAlt || ''} onChange={(e) => patch(row.id, 'imageAlt', e.target.value)} />
                </label>
                <label>
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-400">Badge</span>
                  <input className={input} value={row.badge || ''} onChange={(e) => patch(row.id, 'badge', e.target.value)} />
                </label>
                <label className="sm:col-span-2">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-400">Quote</span>
                  <textarea className={`${input} min-h-[70px]`} value={row.quote || ''} onChange={(e) => patch(row.id, 'quote', e.target.value)} />
                </label>
                <label>
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-400">Quote author</span>
                  <input className={input} value={row.quoteAuthor || ''} onChange={(e) => patch(row.id, 'quoteAuthor', e.target.value)} />
                </label>
                <div className="flex items-end gap-4">
                  <label className="flex-1">
                    <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-400">Order</span>
                    <input type="number" className={input} value={row.sortOrder ?? 0} onChange={(e) => patch(row.id, 'sortOrder', e.target.value)} />
                  </label>
                  <label className="flex min-h-[44px] items-center gap-2 text-sm font-semibold text-slate-700">
                    <input type="checkbox" checked={row.active !== false} onChange={(e) => patch(row.id, 'active', e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary" />
                    Active
                  </label>
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => save(row)} disabled={busyId === row.id} className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">
                  {busyId === row.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
                </button>
                <button type="button" onClick={() => remove(row)} disabled={busyId === row.id} className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-60">
                  <Trash2 className="h-4 w-4" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
