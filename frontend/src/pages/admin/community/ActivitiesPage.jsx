import { useCallback, useEffect, useState } from 'react'
import { CalendarDays, Plus, Pencil, Trash2, RefreshCw } from 'lucide-react'
import {
  listCmsActivities,
  createCmsActivity,
  updateCmsActivity,
  deleteCmsActivity
} from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import Modal from '../../../components/Modal'
import ConfirmModal from '../../../components/ConfirmModal'
import DataTable from '../../../components/DataTable'
import StatusBadge from '../../../components/StatusBadge'
import { formatDateTime } from '../../../lib/format'

const empty = { communityId: '', title: '', date: '', location: '', description: '', active: true }

function toInputValue(value) {
  if (!value) return ''
  return String(value).slice(0, 16)
}

export default function ActivitiesPage() {
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [communityId, setCommunityId] = useState('')
  const [editor, setEditor] = useState(null)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [confirm, setConfirm] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await listCmsActivities({ communityId: communityId || undefined })
      setRows(res.data || [])
    } catch {
      toast.error('Failed to load community activities')
    } finally {
      setLoading(false)
    }
  }, [communityId, toast])

  useEffect(() => { load() }, [load])

  const openCreate = () => {
    setEditor({ id: null })
    setForm({ ...empty, communityId: communityId || '' })
  }

  const openEdit = (row) => {
    setEditor({ id: row.id })
    setForm({
      communityId: row.communityId ?? '',
      title: row.title || '',
      date: toInputValue(row.date),
      location: row.location || '',
      description: row.description || '',
      active: !!row.active
    })
  }

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      const payload = {
        communityId: form.communityId === '' ? null : Number(form.communityId),
        title: form.title,
        date: form.date || null,
        location: form.location,
        description: form.description,
        active: form.active
      }
      if (editor.id) await updateCmsActivity(editor.id, payload)
      else await createCmsActivity(payload)
      toast.success(editor.id ? 'Activity updated' : 'Activity created')
      setEditor(null)
      load()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Could not save activity')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirm) return
    setSaving(true)
    try {
      await deleteCmsActivity(confirm.id)
      toast.success('Activity removed')
      setConfirm(null)
      load()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Could not remove activity')
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    {
      key: 'title',
      header: 'Activity',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-800 dark:text-slate-100">{row.title}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{row.description || '—'}</p>
        </div>
      )
    },
    { key: 'communityId', header: 'Community', render: (row) => row.communityId ?? '—' },
    { key: 'date', header: 'Date', render: (row) => row.date ? formatDateTime(row.date) : '—' },
    { key: 'location', header: 'Location', render: (row) => row.location || '—' },
    { key: 'active', header: 'Status', render: (row) => <StatusBadge status={row.active ? 'active' : 'inactive'} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-1">
          <button onClick={() => openEdit(row)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Edit activity"><Pencil className="h-4 w-4" /></button>
          <button onClick={() => setConfirm(row)} className="rounded-lg p-2 text-danger hover:bg-red-50 dark:hover:bg-red-500/10" aria-label="Delete activity"><Trash2 className="h-4 w-4" /></button>
        </div>
      )
    }
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
            <CalendarDays className="h-5 w-5 text-primary" /> Community Activities
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Events and activities listed on community hub pages.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={communityId}
            onChange={(e) => setCommunityId(e.target.value.replace(/[^0-9]/g, ''))}
            placeholder="Filter by community ID"
            className="input w-48"
          />
          <button onClick={load} className="btn-ghost" aria-label="Refresh"><RefreshCw className="h-4 w-4" /></button>
          <button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> New activity</button>
        </div>
      </div>

      <DataTable columns={columns} data={rows} loading={loading} emptyMessage="No activities yet" />

      <Modal
        open={!!editor}
        onClose={() => !saving && setEditor(null)}
        title={editor?.id ? 'Edit activity' : 'New activity'}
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
            Title
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required maxLength={255} className="input mt-1 w-full" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Community ID
              <input value={form.communityId} onChange={(e) => setForm({ ...form, communityId: e.target.value.replace(/[^0-9]/g, '') })} className="input mt-1 w-full" placeholder="Optional" />
            </label>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Date &amp; time
              <input type="datetime-local" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="input mt-1 w-full" />
            </label>
          </div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Location
            <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} maxLength={255} className="input mt-1 w-full" />
          </label>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Description
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} className="input mt-1 w-full" />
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
        title="Remove this activity?"
        description="It will be hidden from community pages."
        confirmLabel="Remove"
        danger
        loading={saving}
      />
    </div>
  )
}
