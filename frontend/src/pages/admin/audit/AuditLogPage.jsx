import { useCallback, useEffect, useState } from 'react'
import { ScrollText, RefreshCw, Download, Search } from 'lucide-react'
import { getAuditLog, exportAuditLog } from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import DataTable from '../../../components/DataTable'
import Modal from '../../../components/Modal'
import { formatDateTime } from '../../../lib/format'

const EMPTY_FILTERS = { adminUserId: '', action: '', entityType: '', dateFrom: '', dateTo: '' }

function pretty(value) {
  if (!value) return '—'
  try {
    return JSON.stringify(typeof value === 'string' ? JSON.parse(value) : value, null, 2)
  } catch {
    return String(value)
  }
}

export default function AuditLogPage() {
  const toast = useToast()
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [applied, setApplied] = useState(EMPTY_FILTERS)
  const [page, setPage] = useState(0)
  const [data, setData] = useState({ content: [], totalElements: 0, totalPages: 0 })
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [exporting, setExporting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, size: 25 }
      if (applied.adminUserId) params.adminUserId = applied.adminUserId
      if (applied.action.trim()) params.action = applied.action.trim()
      if (applied.entityType.trim()) params.entityType = applied.entityType.trim()
      if (applied.dateFrom) params.dateFrom = applied.dateFrom
      if (applied.dateTo) params.dateTo = applied.dateTo
      const res = await getAuditLog(params)
      setData(res.data || { content: [], totalElements: 0, totalPages: 0 })
    } catch {
      toast.error('Failed to load audit log')
    } finally {
      setLoading(false)
    }
  }, [applied, page, toast])

  useEffect(() => { load() }, [load])

  const apply = (event) => {
    event?.preventDefault()
    setPage(0)
    setApplied({ ...filters })
  }

  const reset = () => {
    setFilters(EMPTY_FILTERS)
    setApplied(EMPTY_FILTERS)
    setPage(0)
  }

  const exportCsv = async () => {
    setExporting(true)
    try {
      const params = {}
      if (applied.adminUserId) params.adminUserId = applied.adminUserId
      if (applied.action.trim()) params.action = applied.action.trim()
      if (applied.entityType.trim()) params.entityType = applied.entityType.trim()
      if (applied.dateFrom) params.dateFrom = applied.dateFrom
      if (applied.dateTo) params.dateTo = applied.dateTo
      const res = await exportAuditLog(params)
      const url = URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'audit-log.csv'
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('Could not export the audit log')
    } finally {
      setExporting(false)
    }
  }

  const columns = [
    { key: 'createdAt', header: 'When', render: (row) => formatDateTime(row.createdAt) },
    { key: 'adminUserId', header: 'Admin', render: (row) => row.adminUserId ?? '—' },
    {
      key: 'action',
      header: 'Action',
      render: (row) => <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">{row.action}</span>
    },
    {
      key: 'entity',
      header: 'Entity',
      render: (row) => (
        <span className="text-sm text-slate-600 dark:text-slate-300">
          {row.entityType}{row.entityId ? ` #${row.entityId}` : ''}
        </span>
      )
    },
    { key: 'ipAddress', header: 'IP', render: (row) => row.ipAddress || '—' }
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
            <ScrollText className="h-5 w-5 text-primary" /> Audit Log
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Every administrative write, with before/after state and source IP.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={load} className="btn-ghost" aria-label="Refresh"><RefreshCw className="h-4 w-4" /></button>
          <button onClick={exportCsv} disabled={exporting} className="btn-primary">
            <Download className="h-4 w-4" /> {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
        </div>
      </div>

      <form onSubmit={apply} className="card grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-6">
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
          Admin user ID
          <input value={filters.adminUserId} onChange={(e) => setFilters({ ...filters, adminUserId: e.target.value.replace(/[^0-9]/g, '') })} className="input mt-1 w-full" />
        </label>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
          Action
          <input value={filters.action} onChange={(e) => setFilters({ ...filters, action: e.target.value })} placeholder="FAQ_UPDATED" className="input mt-1 w-full" />
        </label>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
          Entity type
          <input value={filters.entityType} onChange={(e) => setFilters({ ...filters, entityType: e.target.value })} placeholder="Faq" className="input mt-1 w-full" />
        </label>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
          From
          <input type="date" value={filters.dateFrom} onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })} className="input mt-1 w-full" />
        </label>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
          To
          <input type="date" value={filters.dateTo} onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })} className="input mt-1 w-full" />
        </label>
        <div className="flex items-end gap-2">
          <button type="submit" className="btn-primary flex-1"><Search className="h-4 w-4" /> Filter</button>
          <button type="button" onClick={reset} className="btn-ghost">Reset</button>
        </div>
      </form>

      <DataTable columns={columns} data={data.content || []} loading={loading} onRowClick={setSelected} emptyMessage="No audit entries match these filters" />

      <div className="flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
        <span>{data.totalElements || 0} entr{data.totalElements === 1 ? 'y' : 'ies'}</span>
        <div className="flex items-center gap-2">
          <button disabled={page <= 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="btn-ghost disabled:opacity-40">Previous</button>
          <span>Page {(data.page ?? page) + 1} of {Math.max(data.totalPages || 1, 1)}</span>
          <button disabled={page + 1 >= (data.totalPages || 1)} onClick={() => setPage((p) => p + 1)} className="btn-ghost disabled:opacity-40">Next</button>
        </div>
      </div>

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.action || 'Audit entry'}
        description={selected ? `${selected.entityType}${selected.entityId ? ' #' + selected.entityId : ''} — ${formatDateTime(selected.createdAt)}` : undefined}
        size="lg"
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid gap-2 text-sm text-slate-600 dark:text-slate-300 sm:grid-cols-2">
              <p><span className="font-medium">Admin:</span> {selected.adminUserId ?? '—'}</p>
              <p><span className="font-medium">IP:</span> {selected.ipAddress || '—'}</p>
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Before</p>
              <pre className="max-h-56 overflow-auto rounded-xl bg-slate-50 p-3 text-xs text-slate-700 dark:bg-white/5 dark:text-slate-200">{pretty(selected.beforeState)}</pre>
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">After</p>
              <pre className="max-h-56 overflow-auto rounded-xl bg-slate-50 p-3 text-xs text-slate-700 dark:bg-white/5 dark:text-slate-200">{pretty(selected.afterState)}</pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
