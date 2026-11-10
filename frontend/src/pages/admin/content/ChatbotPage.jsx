import { useCallback, useEffect, useState } from 'react'
import { Bot, Plus, Pencil, Trash2, RefreshCw } from 'lucide-react'
import {
  listCmsChatbotQuestions,
  createCmsChatbotQuestion,
  updateCmsChatbotQuestion,
  deleteCmsChatbotQuestion
} from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import Modal from '../../../components/Modal'
import ConfirmModal from '../../../components/ConfirmModal'
import DataTable from '../../../components/DataTable'
import StatusBadge from '../../../components/StatusBadge'

const empty = { question: '', answer: '', displayOrder: 0, active: true }

export default function ChatbotPage() {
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
      const res = await listCmsChatbotQuestions()
      setRows(res.data || [])
    } catch {
      toast.error('Failed to load chatbot questions')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => { load() }, [load])

  const openCreate = () => { setEditor({ id: null }); setForm({ ...empty }) }
  const openEdit = (row) => {
    setEditor({ id: row.id })
    setForm({
      question: row.question || '',
      answer: row.answer || '',
      displayOrder: row.displayOrder ?? 0,
      active: !!row.active
    })
  }

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      const payload = { ...form, displayOrder: Number(form.displayOrder) || 0 }
      if (editor.id) await updateCmsChatbotQuestion(editor.id, payload)
      else await createCmsChatbotQuestion(payload)
      toast.success(editor.id ? 'Question updated' : 'Question created')
      setEditor(null)
      load()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Could not save question')
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (row) => {
    try {
      await updateCmsChatbotQuestion(row.id, { active: !row.active })
      setRows((prev) => prev.map((r) => r.id === row.id ? { ...r, active: !r.active } : r))
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Could not change state')
    }
  }

  const remove = async () => {
    if (!confirm) return
    setSaving(true)
    try {
      await deleteCmsChatbotQuestion(confirm.id)
      toast.success('Question removed')
      setConfirm(null)
      load()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Could not remove question')
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    {
      key: 'question',
      header: 'Suggested question',
      render: (row) => <span className="font-medium text-slate-800 dark:text-slate-100">{row.question}</span>
    },
    {
      key: 'answer',
      header: 'Answer',
      render: (row) => <span className="block max-w-md whitespace-normal text-sm text-slate-500 dark:text-slate-400">{row.answer || '—'}</span>
    },
    { key: 'displayOrder', header: 'Order', align: 'right' },
    {
      key: 'active',
      header: 'Status',
      render: (row) => (
        <button onClick={() => toggleActive(row)} title="Toggle">
          <StatusBadge status={row.active ? 'active' : 'inactive'} />
        </button>
      )
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-1">
          <button onClick={() => openEdit(row)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Edit question"><Pencil className="h-4 w-4" /></button>
          <button onClick={() => setConfirm(row)} className="rounded-lg p-2 text-danger hover:bg-red-50 dark:hover:bg-red-500/10" aria-label="Delete question"><Trash2 className="h-4 w-4" /></button>
        </div>
      )
    }
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
            <Bot className="h-5 w-5 text-primary" /> Chatbot Prompts
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Suggested questions and canned answers for the landing-page chatbot.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={load} className="btn-ghost" aria-label="Refresh"><RefreshCw className="h-4 w-4" /></button>
          <button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> New prompt</button>
        </div>
      </div>

      <DataTable columns={columns} data={rows} loading={loading} emptyMessage="No chatbot prompts yet" />

      <Modal
        open={!!editor}
        onClose={() => !saving && setEditor(null)}
        title={editor?.id ? 'Edit prompt' : 'New prompt'}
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
            <input value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} required className="input mt-1 w-full" />
          </label>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Answer
            <textarea value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} rows={5} className="input mt-1 w-full" placeholder="Leave blank to let support follow up" />
          </label>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Display order
            <input type="number" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: e.target.value })} className="input mt-1 w-full" />
          </label>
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
        title="Remove this prompt?"
        description="It will no longer be suggested in the chatbot."
        confirmLabel="Remove"
        danger
        loading={saving}
      />
    </div>
  )
}
