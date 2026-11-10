import { useCallback, useEffect, useMemo, useState } from 'react'
import { HelpCircle, Plus, Pencil, Trash2, RefreshCw, Search } from 'lucide-react'
import {
  listCmsFaqs,
  createCmsFaq,
  updateCmsFaq,
  deleteCmsFaq
} from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import Modal from '../../../components/Modal'
import ConfirmModal from '../../../components/ConfirmModal'
import DataTable from '../../../components/DataTable'
import StatusBadge from '../../../components/StatusBadge'

const empty = { question: '', answer: '', category: '', displayOrder: 0, published: true }

export default function FaqsPage() {
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [editor, setEditor] = useState(null)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [confirm, setConfirm] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await listCmsFaqs()
      setRows(res.data || [])
    } catch {
      toast.error('Failed to load FAQs')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => { load() }, [load])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((r) =>
      [r.question, r.answer, r.category].some((v) => String(v || '').toLowerCase().includes(q)))
  }, [rows, query])

  const openCreate = () => { setEditor({ id: null }); setForm({ ...empty }) }
  const openEdit = (row) => {
    setEditor({ id: row.id })
    setForm({
      question: row.question || '',
      answer: row.answer || '',
      category: row.category || '',
      displayOrder: row.displayOrder ?? 0,
      published: !!row.published
    })
  }

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      const payload = { ...form, displayOrder: Number(form.displayOrder) || 0 }
      if (editor.id) await updateCmsFaq(editor.id, payload)
      else await createCmsFaq(payload)
      toast.success(editor.id ? 'FAQ updated' : 'FAQ created')
      setEditor(null)
      load()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Could not save FAQ')
    } finally {
      setSaving(false)
    }
  }

  const togglePublished = async (row) => {
    try {
      await updateCmsFaq(row.id, { published: !row.published })
      setRows((prev) => prev.map((r) => r.id === row.id ? { ...r, published: !r.published } : r))
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Could not change visibility')
    }
  }

  const remove = async () => {
    if (!confirm) return
    setSaving(true)
    try {
      await deleteCmsFaq(confirm.id)
      toast.success('FAQ removed')
      setConfirm(null)
      load()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Could not remove FAQ')
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    {
      key: 'question',
      header: 'Question',
      render: (row) => (
        <div className="max-w-md whitespace-normal">
          <p className="font-medium text-slate-800 dark:text-slate-100">{row.question}</p>
          <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{row.answer}</p>
        </div>
      )
    },
    { key: 'category', header: 'Category', render: (row) => row.category || '—' },
    { key: 'displayOrder', header: 'Order', align: 'right' },
    {
      key: 'published',
      header: 'Status',
      render: (row) => (
        <button onClick={() => togglePublished(row)} title="Toggle visibility">
          <StatusBadge status={row.published ? 'published' : 'draft'} />
        </button>
      )
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-1">
          <button onClick={() => openEdit(row)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Edit FAQ"><Pencil className="h-4 w-4" /></button>
          <button onClick={() => setConfirm(row)} className="rounded-lg p-2 text-danger hover:bg-red-50 dark:hover:bg-red-500/10" aria-label="Delete FAQ"><Trash2 className="h-4 w-4" /></button>
        </div>
      )
    }
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
            <HelpCircle className="h-5 w-5 text-primary" /> FAQs
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Questions shown in the help centre and landing-page FAQ section.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search FAQs" className="input w-56 pl-9" />
          </div>
          <button onClick={load} className="btn-ghost" aria-label="Refresh"><RefreshCw className="h-4 w-4" /></button>
          <button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> New FAQ</button>
        </div>
      </div>

      <DataTable columns={columns} data={filtered} loading={loading} emptyMessage="No FAQs yet" />

      <Modal
        open={!!editor}
        onClose={() => !saving && setEditor(null)}
        title={editor?.id ? 'Edit FAQ' : 'New FAQ'}
        size="lg"
        footer={(
          <>
            <button onClick={() => setEditor(null)} disabled={saving} className="btn-ghost">Cancel</button>
            <button onClick={save} disabled={saving} className="btn-primary">{saving ? 'Saving…' : 'Save'}</button>
          </>
        )}
      >
        <form onSubmit={save} className="space-y-4">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Question
            <input value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} required maxLength={1000} className="input mt-1 w-full" />
          </label>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Answer
            <textarea value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} required rows={6} className="input mt-1 w-full" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Category
              <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} maxLength={100} placeholder="Payments, Safety…" className="input mt-1 w-full" />
            </label>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Display order
              <input type="number" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: e.target.value })} className="input mt-1 w-full" />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} className="h-4 w-4 accent-primary" />
            Published
          </label>
        </form>
      </Modal>

      <ConfirmModal
        open={!!confirm}
        onClose={() => !saving && setConfirm(null)}
        onConfirm={remove}
        title="Remove this FAQ?"
        description="It will no longer appear publicly."
        confirmLabel="Remove"
        danger
        loading={saving}
      />
    </div>
  )
}
