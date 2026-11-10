import { useCallback, useEffect, useState } from 'react'
import { Image, Plus, Pencil, Trash2, RefreshCw } from 'lucide-react'
import {
  listCmsHeroImages,
  createCmsHeroImage,
  updateCmsHeroImage,
  deleteCmsHeroImage,
  listCmsSlides,
  createCmsSlide,
  updateCmsSlide,
  deleteCmsSlide
} from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import Modal from '../../../components/Modal'
import ConfirmModal from '../../../components/ConfirmModal'
import Skeleton from '../../../components/Skeleton'
import StatusBadge from '../../../components/StatusBadge'

const MAX_ACTIVE = 3

const emptyImage = { imagePath: '', alt: '', caption: '', displayOrder: 0, active: true, focalPointX: 50, focalPointY: 50 }
const emptySlide = { title: '', subtitle: '', displayOrder: 0, active: true }

export default function HeroImagesPage() {
  const toast = useToast()
  const [tab, setTab] = useState('images')
  const [images, setImages] = useState([])
  const [slides, setSlides] = useState([])
  const [loading, setLoading] = useState(true)
  const [editor, setEditor] = useState(null)
  const [form, setForm] = useState(emptyImage)
  const [saving, setSaving] = useState(false)
  const [confirm, setConfirm] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [imageRes, slideRes] = await Promise.all([listCmsHeroImages(), listCmsSlides()])
      setImages(imageRes.data || [])
      setSlides(slideRes.data || [])
    } catch {
      toast.error('Failed to load hero content')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => { load() }, [load])

  const activeCount = images.filter((i) => i.active).length

  const openCreate = () => {
    setEditor({ kind: tab, id: null })
    setForm(tab === 'images' ? { ...emptyImage } : { ...emptySlide })
  }

  const openEdit = (kind, row) => {
    setEditor({ kind, id: row.id })
    setForm(kind === 'images'
      ? {
          imagePath: row.imagePath || '',
          alt: row.alt || '',
          caption: row.caption || '',
          displayOrder: row.displayOrder ?? 0,
          active: !!row.active,
          focalPointX: row.focalPointX ?? 50,
          focalPointY: row.focalPointY ?? 50
        }
      : {
          title: row.title || '',
          subtitle: row.subtitle || '',
          displayOrder: row.displayOrder ?? 0,
          active: !!row.active
        })
  }

  const save = async (event) => {
    event.preventDefault()
    if (!editor) return
    setSaving(true)
    try {
      if (editor.kind === 'images') {
        const payload = { ...form, displayOrder: Number(form.displayOrder) || 0 }
        if (editor.id) await updateCmsHeroImage(editor.id, payload)
        else await createCmsHeroImage(payload)
      } else {
        const payload = { ...form, displayOrder: Number(form.displayOrder) || 0 }
        if (editor.id) await updateCmsSlide(editor.id, payload)
        else await createCmsSlide(payload)
      }
      toast.success(editor.id ? 'Saved' : 'Created')
      setEditor(null)
      load()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Could not save')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirm) return
    setSaving(true)
    try {
      if (confirm.kind === 'images') await deleteCmsHeroImage(confirm.id)
      else await deleteCmsSlide(confirm.id)
      toast.success('Removed')
      setConfirm(null)
      load()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Could not remove')
    } finally {
      setSaving(false)
    }
  }

  const rows = tab === 'images' ? images : slides

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
            <Image className="h-5 w-5 text-primary" /> Hero &amp; Slides
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Landing carousel artwork and headline slides. Up to {MAX_ACTIVE} images can be active.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-300 p-0.5 dark:border-white/10">
            <button onClick={() => setTab('images')} className={`rounded-md px-3 py-1.5 text-sm font-medium ${tab === 'images' ? 'bg-primary text-white' : 'text-slate-600 dark:text-slate-300'}`}>Images</button>
            <button onClick={() => setTab('slides')} className={`rounded-md px-3 py-1.5 text-sm font-medium ${tab === 'slides' ? 'bg-primary text-white' : 'text-slate-600 dark:text-slate-300'}`}>Slides</button>
          </div>
          <button onClick={load} className="btn-ghost" aria-label="Refresh"><RefreshCw className="h-4 w-4" /></button>
          <button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> New {tab === 'images' ? 'image' : 'slide'}</button>
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        {activeCount}/{MAX_ACTIVE} hero images active
      </p>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-40 rounded-xl" />)}
        </div>
      ) : rows.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">
          {tab === 'images' ? 'No hero images yet.' : 'No headline slides yet.'}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) => (
            <article key={row.id} className="card overflow-hidden">
              {tab === 'images' ? (
                <div className="aspect-[16/9] bg-slate-100 dark:bg-white/5">
                  {row.imagePath ? (
                    <img src={row.imagePath} alt={row.alt || ''} className="h-full w-full object-cover" style={{ objectPosition: `${row.focalPointX ?? 50}% ${row.focalPointY ?? 50}%` }} />
                  ) : null}
                </div>
              ) : (
                <div className="flex min-h-[7rem] items-center justify-center bg-gradient-to-br from-primary/15 to-primary/5 p-4 text-center">
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{row.title}</span>
                </div>
              )}
              <div className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {tab === 'images' ? (row.caption || row.alt || row.imagePath) : row.title}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {tab === 'images' ? row.imagePath : row.subtitle}
                    </p>
                  </div>
                  <StatusBadge status={row.active ? 'active' : 'inactive'} />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-slate-400">Order {row.displayOrder ?? 0}</span>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(tab, row)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => setConfirm({ kind: tab, id: row.id, label: tab === 'images' ? 'image' : 'slide' })} className="rounded-lg p-2 text-danger hover:bg-red-50 dark:hover:bg-red-500/10" aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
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
        title={`${editor?.id ? 'Edit' : 'New'} ${editor?.kind === 'slides' ? 'slide' : 'hero image'}`}
        size="md"
        footer={(
          <>
            <button onClick={() => setEditor(null)} disabled={saving} className="btn-ghost">Cancel</button>
            <button onClick={save} disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save'}</button>
          </>
        )}
      >
        <form onSubmit={save} className="space-y-4">
          {editor?.kind === 'images' ? (
            <>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Image URL
                <input value={form.imagePath} onChange={(e) => setForm({ ...form, imagePath: e.target.value })} required placeholder="/assets/images/hero.jpg" className="input mt-1 w-full" />
              </label>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Alt text
                <input value={form.alt} onChange={(e) => setForm({ ...form, alt: e.target.value })} maxLength={255} className="input mt-1 w-full" />
              </label>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Caption
                <input value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} maxLength={255} className="input mt-1 w-full" />
              </label>
              <div className="grid grid-cols-3 gap-3">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Order
                  <input type="number" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: e.target.value })} className="input mt-1 w-full" />
                </label>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Focal X %
                  <input type="number" min="0" max="100" value={form.focalPointX} onChange={(e) => setForm({ ...form, focalPointX: e.target.value })} className="input mt-1 w-full" />
                </label>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                  Focal Y %
                  <input type="number" min="0" max="100" value={form.focalPointY} onChange={(e) => setForm({ ...form, focalPointY: e.target.value })} className="input mt-1 w-full" />
                </label>
              </div>
            </>
          ) : (
            <>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Title
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required maxLength={255} className="input mt-1 w-full" />
              </label>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Subtitle
                <textarea value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} required rows={3} className="input mt-1 w-full" />
              </label>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Order
                <input type="number" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: e.target.value })} className="input mt-1 w-full" />
              </label>
            </>
          )}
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
        title={`Remove ${confirm?.label || 'item'}?`}
        description="It will be hidden from the public site immediately."
        confirmLabel="Remove"
        danger
        loading={saving}
      />
    </div>
  )
}
