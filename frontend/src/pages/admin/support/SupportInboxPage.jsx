import { useCallback, useEffect, useState } from 'react'
import { Inbox, RefreshCw, Trash2, Mail, MailOpen, CheckCircle2 } from 'lucide-react'
import {
  listCmsSupportMessages,
  updateCmsSupportStatus,
  deleteCmsSupportMessage
} from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import Modal from '../../../components/Modal'
import ConfirmModal from '../../../components/ConfirmModal'
import DataTable from '../../../components/DataTable'
import StatusBadge from '../../../components/StatusBadge'
import { formatDateTime } from '../../../lib/format'

const FILTERS = [
  { key: '', label: 'All' },
  { key: 'new', label: 'New' },
  { key: 'read', label: 'Read' },
  { key: 'resolved', label: 'Resolved' }
]

export default function SupportInboxPage() {
  const toast = useToast()
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [data, setData] = useState({ content: [], totalElements: 0, totalPages: 0, counts: {} })
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await listCmsSupportMessages({ status: status || undefined, page, size: 20 })
      setData(res.data || { content: [], totalElements: 0, totalPages: 0, counts: {} })
    } catch {
      toast.error('Failed to load support messages')
    } finally {
      setLoading(false)
    }
  }, [status, page, toast])

  useEffect(() => { load() }, [load])

  const changeStatus = async (row, next) => {
    setSaving(true)
    try {
      await updateCmsSupportStatus(row.id, next)
      toast.success('Message marked ' + next)
      setSelected((prev) => prev && prev.id === row.id ? { ...prev, status: next } : prev)
      load()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Could not update message')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirm) return
    setSaving(true)
    try {
      await deleteCmsSupportMessage(confirm.id)
      toast.success('Message deleted')
      setSelected(null)
      setConfirm(null)
      load()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Could not delete message')
    } finally {
      setSaving(false)
    }
  }

  const openMessage = (row) => {
    setSelected(row)
    if (row.status === 'new') changeStatus(row, 'read')
  }

  const columns = [
    {
      key: 'from',
      header: 'From',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-800 dark:text-slate-100">{row.name || 'Anonymous'}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{row.email || 'No email'}</p>
        </div>
      )
    },
    {
      key: 'message',
      header: 'Message',
      render: (row) => <span className="block max-w-md truncate text-sm text-slate-600 dark:text-slate-300">{row.message}</span>
    },
    { key: 'createdAt', header: 'Received', render: (row) => formatDateTime(row.createdAt) },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status === 'new' ? 'warning' : row.status} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <button onClick={() => setConfirm(row)} className="rounded-lg p-2 text-danger hover:bg-red-50 dark:hover:bg-red-500/10" aria-label="Delete message"><Trash2 className="h-4 w-4" /></button>
      )
    }
  ]

  const counts = data.counts || {}

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
            <Inbox className="h-5 w-5 text-primary" /> Support Inbox
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Messages left through the public contact form and chatbot.
          </p>
        </div>
        <button onClick={load} className="btn-ghost" aria-label="Refresh"><RefreshCw className="h-4 w-4" /></button>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => { setStatus(f.key); setPage(0) }}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium ${status === f.key ? 'border-primary bg-primary/10 text-primary' : 'border-slate-300 text-slate-600 dark:border-white/10 dark:text-slate-300'}`}
          >
            {f.label}{f.key ? ` (${counts[f.key] ?? 0})` : ''}
          </button>
        ))}
      </div>

      <DataTable columns={columns} data={data.content || []} loading={loading} onRowClick={openMessage} emptyMessage="No messages here" />

      <div className="flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
        <span>{data.totalElements || 0} message{data.totalElements === 1 ? '' : 's'}</span>
        <div className="flex items-center gap-2">
          <button disabled={page <= 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="btn-ghost disabled:opacity-40">Previous</button>
          <span>Page {(data.page ?? page) + 1} of {Math.max(data.totalPages || 1, 1)}</span>
          <button disabled={page + 1 >= (data.totalPages || 1)} onClick={() => setPage((p) => p + 1)} className="btn-ghost disabled:opacity-40">Next</button>
        </div>
      </div>

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.name || 'Support message'}
        description={selected?.email || undefined}
        size="md"
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <StatusBadge status={selected.status === 'new' ? 'warning' : selected.status} />
              <span>{formatDateTime(selected.createdAt)}</span>
              {selected.ipAddress && <span>IP {selected.ipAddress}</span>}
            </div>
            <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm text-slate-700 dark:bg-white/5 dark:text-slate-200">
              {selected.message}
            </p>
            <div className="flex flex-wrap gap-2">
              <button disabled={saving || selected.status === 'read'} onClick={() => changeStatus(selected, 'read')} className="btn-ghost">
                <MailOpen className="h-4 w-4" /> Mark read
              </button>
              <button disabled={saving || selected.status === 'resolved'} onClick={() => changeStatus(selected, 'resolved')} className="btn-primary">
                <CheckCircle2 className="h-4 w-4" /> Resolve
              </button>
              <button disabled={saving || selected.status === 'new'} onClick={() => changeStatus(selected, 'new')} className="btn-ghost">
                <Mail className="h-4 w-4" /> Reopen
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={!!confirm}
        onClose={() => !saving && setConfirm(null)}
        onConfirm={remove}
        title="Delete this message?"
        description="This permanently removes the support message."
        confirmLabel="Delete"
        danger
        loading={saving}
      />
    </div>
  )
}
