import { useCallback, useEffect, useState } from 'react'
import { Images, Plus, Pencil, Trash2, RefreshCw } from 'lucide-react'
import {
  listAuthSlides,
  createAuthSlide,
  updateAuthSlide,
  deleteAuthSlide
} from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import Modal from '../../../components/Modal'
import ConfirmModal from '../../../components/ConfirmModal'
import Skeleton from '../../../components/Skeleton'
import StatusBadge from '../../../components/StatusBadge'

const empty = {
  imageUrl: '',
  imageAlt: '',
  badge: '',
  quote: '',
  quoteAuthor: '',
  sortOrder: 0,
  active: true
}

export default function AuthImagesPage() {
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [editor, setEditor] = useState(null)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [confirm, setConfirm] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await listAuthSlides()
      setRows(res.data || [])
    } catch {
      toast.error('Failed to load auth slideshow')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => { load() }, [load])

  const openCreate = () => { setEditor({ id: null }); setForm({ ...empty }) }
  const openEdit = (row) => {
    setEditor({ id: row.id })
    setForm({
      imageUrl: row.imageUrl || '',
      imageAlt: row.imageAlt || '',
      badge: row.badge || '',
      quote: row.quote || '',
      quoteAuthor: row.quoteAuthor || '',
      sortOrder: row.sortOrder ?? 0,
      active: !!row.active
    })
  }

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      const payload = { ...form, sortOrder: Number(form.sortOrder) || 0 }
      if (editor.id) await updateAuthSlide(editor.id, payload)
      else await createAuthSlide(payload)
      toast.success(editor.id ? 'Slide updated' : 'Slide created')
      setEditor(null)
      load()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Could not save slide')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirm) return
    setSaving(true)
    try {
      await deleteAuthSlide(confirm.id)
      toast.success('Slide removed')
      setConfirm(null)
      load()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Could not remove slide')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
            <Images className="h-5 w-5 text-primary" /> Login &amp; Register Artwork
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Slideshow shown beside the sign-in and sign-up forms.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={load} className="btn-ghost" aria-label="Refresh"><RefreshCw className="h-4 w-4" /></button>
          <button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> New slide</button>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
        </div>
      ) : rows.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">No slides yet.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) => (
            <article key={row.id} className="card overflow-hidden">
              <div className="aspect-[16/10] bg-slate-100 dark:bg-white/5">
                {row.imageUrl ? <img src={row.imageUrl} alt={row.imageAlt || ''} className="h-full w-full object-cover" /> : null}
              </div>
              <div className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{row.badge || row.imageAlt || 'Untitled slide'}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{row.quoteAuthor || row.quote || ''}</p>
                  </div>
                  <StatusBadge status={row.active ? 'active' : 'inactive'} />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-slate-400">Order {row.sortOrder ?? 0}</span>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(row)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Edit slide"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => setConfirm(row)} className="rounded-lg p-2 text-danger hover:bg-red-50 dark:hover:bg-red-500/10" aria-label="Delete slide"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={!!editor}
        onClose={() => !saving && setEditor(null)}
        title={editor?.id ? 'Edit slide' : 'New slide'}
        size="md"
        footer={(
          <>
            <button onClick={() => setEditor(null)} disabled={saving} className="btn-ghost">Cancel</button>
            <button onClick={save} disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save'}</button>
          </>
        )}
      >
        <form onSubmit={save} className="space-y-4">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Image URL
            <input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} required placeholder="/assets/images/…" className="input mt-1 w-full" />
          </label>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Alt text
            <input value={form.imageAlt} onChange={(e) => setForm({ ...form, imageAlt: e.target.value })} maxLength={255} className="input mt-1 w-full" />
          </label>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Badge
            <input value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value })} maxLength={120} className="input mt-1 w-full" />
          </label>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Quote
            <textarea value={form.quote} onChange={(e) => setForm({ ...form, quote: e.target.value })} rows={3} className="input mt-1 w-full" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Quote author
              <input value={form.quoteAuthor} onChange={(e) => setForm({ ...form, quoteAuthor: e.target.value })} maxLength={255} className="input mt-1 w-full" />
            </label>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Display order
              <input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} className="input mt-1 w-full" />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-4 w-4 accent-primary" />
            Active
          </label>
        </form>
      </Modal>

      <ConfirmModal
        open={!!confirm}
        onClose={() => !saving && setConfirm(null)}
        onConfirm={remove}
        title="Delete this slide?"
        description="It will disappear from the login and register screens."
        confirmLabel="Delete"
        danger
        loading={saving}
      />
    </div>
  )
}
