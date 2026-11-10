import { useEffect, useState, useCallback } from 'react'
import { Bell, Send, CheckCircle, XCircle, RefreshCw, Megaphone } from 'lucide-react'
import KpiCard from '../../../components/KpiCard'
import DataTable from '../../../components/DataTable'
import StatusBadge from '../../../components/StatusBadge'
import Modal from '../../../components/Modal'
import Skeleton from '../../../components/Skeleton'
import EmptyState from '../../../components/EmptyState'
import Pagination from '../../../components/Pagination'
import { useToast } from '../../../context/ToastContext'
import { formatDateTime, titleCase } from '../../../lib/format'
import api from '../../../api/client'

const TABS = ['Templates', 'Delivery Logs', 'Broadcasts']

export default function NotificationsPage() {
  const toast = useToast()
  const [tab, setTab] = useState(0)
  const [stats, setStats] = useState({})
  const [templates, setTemplates] = useState([])
  const [loadingTemplates, setLoadingTemplates] = useState(true)
  const [logs, setLogs] = useState([])
  const [loadingLogs, setLoadingLogs] = useState(true)
  const [logPage, setLogPage] = useState(0)
  const [logTotal, setLogTotal] = useState(0)
  const [logStatus, setLogStatus] = useState('')
  const [broadcasts, setBroadcasts] = useState([])
  const [loadingBroadcasts, setLoadingBroadcasts] = useState(true)

  const [editTemplate, setEditTemplate] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [acting, setActing] = useState(false)

  const [broadcastModal, setBroadcastModal] = useState(false)
  const [broadcastForm, setBroadcastForm] = useState({ title: '', body: '', audience: 'ALL' })

  const fetchStats = useCallback(async () => {
    try {
      const r = await api.get('/admin/notifications/stats')
      setStats(r.data || {})
    } catch { /* ignore */ }
  }, [])

  const fetchTemplates = useCallback(async () => {
    setLoadingTemplates(true)
    try {
      const r = await api.get('/admin/notifications/templates')
      setTemplates(r.data || [])
    } catch {
      toast.error('Failed to load templates')
    } finally {
      setLoadingTemplates(false)
    }
  }, [toast])

  const fetchLogs = useCallback(async () => {
    setLoadingLogs(true)
    try {
      const params = { page: logPage, size: 15 }
      if (logStatus) params.status = logStatus
      const r = await api.get('/admin/notifications/logs', { params })
      setLogs(r.data?.items || [])
      setLogTotal(r.data?.total || 0)
    } catch {
      toast.error('Failed to load delivery logs')
    } finally {
      setLoadingLogs(false)
    }
  }, [logPage, logStatus, toast])

  const fetchBroadcasts = useCallback(async () => {
    setLoadingBroadcasts(true)
    try {
      const r = await api.get('/admin/notifications/broadcasts')
      setBroadcasts(r.data || [])
    } catch {
      toast.error('Failed to load broadcasts')
    } finally {
      setLoadingBroadcasts(false)
    }
  }, [toast])

  useEffect(() => { fetchStats() }, [fetchStats])
  useEffect(() => { if (tab === 0) fetchTemplates(); if (tab === 1) fetchLogs(); if (tab === 2) fetchBroadcasts() }, [tab, fetchTemplates, fetchLogs, fetchBroadcasts])

  const saveTemplate = async () => {
    setActing(true)
    try {
      await api.put(`/admin/notifications/templates/${editTemplate?.id}`, editTemplate)
      toast.success('Template saved')
      setEditTemplate(null)
      fetchTemplates()
    } catch {
      toast.error('Failed to save template')
    } finally {
      setActing(false)
    }
  }

  const createBroadcast = async () => {
    if (!broadcastForm.title.trim() || !broadcastForm.body.trim()) {
      toast.error('Title and body are required')
      return
    }
    setActing(true)
    try {
      await api.post('/admin/notifications/broadcasts', broadcastForm)
      toast.success('Broadcast created')
      setBroadcastModal(false)
      setBroadcastForm({ title: '', body: '', audience: 'ALL' })
      fetchBroadcasts()
    } catch {
      toast.error('Failed to create broadcast')
    } finally {
      setActing(false)
    }
  }

  const sendBroadcast = async (id) => {
    try {
      await api.post(`/admin/notifications/broadcasts/${id}/send`)
      toast.success('Broadcast sent')
      fetchBroadcasts()
    } catch {
      toast.error('Failed to send broadcast')
    }
  }

  const logSent = stats.logsByStatus?.SENT || 0
  const logFailed = stats.logsByStatus?.FAILED || 0
  const deliveryRate = logSent + logFailed > 0 ? `${Math.round((logSent / (logSent + logFailed)) * 100)}%` : '—'

  const templateColumns = [
    { key: 'eventType', header: 'Event', render: (r) => <StatusBadge status="info" dot>{titleCase(r.eventType)}</StatusBadge> },
    { key: 'channel', header: 'Channel', render: (r) => <span className="text-slate-700 text-xs">{r.channel}</span> },
    { key: 'subject', header: 'Subject', render: (r) => <span className="text-slate-700 truncate max-w-xs block">{r.subject}</span> },
    { key: 'active', header: 'Active', render: (r) => <StatusBadge status={r.active ? 'active' : 'inactive'} dot /> },
    { key: '_edit', header: '', render: (r) => (
      <button onClick={(e) => { e.stopPropagation(); setEditTemplate(r); setEditForm({ ...r }) }} className="btn-ghost py-1 px-2 text-xs">Edit</button>
    )}
  ]

  const logColumns = [
    { key: 'id', header: 'ID', render: (r) => <span className="text-slate-500">#{r.id}</span> },
    { key: 'userId', header: 'User', render: (r) => <span className="text-slate-700">User #{r.userId}</span> },
    { key: 'templateId', header: 'Template', render: (r) => <span className="text-slate-600">#{r.templateId}</span> },
    { key: 'channel', header: 'Channel', render: (r) => <span className="text-xs text-slate-600">{r.channel}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status.toLowerCase()} dot /> },
    { key: 'createdAt', header: 'Sent At', render: (r) => <span className="text-xs text-slate-600">{formatDateTime(r.createdAt)}</span> }
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Notifications</h2>
          <p className="mt-0.5 text-sm text-slate-600">Templates, delivery logs, and broadcast management</p>
        </div>
        <button onClick={() => { fetchStats(); fetchTemplates(); }} className="btn-ghost self-start sm:self-auto">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Total Sent" value={logSent} icon={Send} iconTone="success" />
        <KpiCard label="Failed" value={logFailed} icon={XCircle} iconTone="danger" />
        <KpiCard label="Delivery Rate" value={deliveryRate} icon={CheckCircle} iconTone="success" />
        <KpiCard label="Active Templates" value={stats.templates || 0} icon={Bell} iconTone="brand" />
      </div>

      <div className="flex gap-2 flex-wrap">
        {TABS.map((t, i) => (
          <button
            key={t}
            onClick={() => setTab(i)}
            className={`rounded-full border px-4 py-1.5 text-xs font-medium transition ${
              tab === i ? 'border-primary bg-primary/10 text-primary' : 'border-line text-slate-600 hover:text-slate-900'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 0 && (
        <>
          {loadingTemplates ? (
            <Skeleton rows={8} cols={4} />
          ) : templates.length === 0 ? (
            <EmptyState title="No templates" description="Notification templates will appear here." />
          ) : (
            <DataTable columns={templateColumns} data={templates} />
          )}
        </>
      )}

      {tab === 1 && (
        <>
          <div className="flex gap-2">
            {['', 'SENT', 'FAILED'].map((s) => (
              <button
                key={s}
                onClick={() => { setLogStatus(s); setLogPage(0) }}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  logStatus === s ? 'border-primary bg-primary/10 text-primary' : 'border-line text-slate-600 hover:text-slate-900'
                }`}
              >
                {s || 'All'}
              </button>
            ))}
          </div>
          {loadingLogs ? (
            <Skeleton rows={8} cols={5} />
          ) : logs.length === 0 ? (
            <EmptyState title="No logs" description="Notification delivery logs will appear here." />
          ) : (
            <>
              <DataTable columns={logColumns} data={logs} />
              <Pagination page={logPage} size={15} totalElements={logTotal} onPageChange={setLogPage} />
            </>
          )}
        </>
      )}

      {tab === 2 && (
        <>
          <div className="flex justify-end">
            <button onClick={() => setBroadcastModal(true)} className="btn-primary text-xs py-2">
              <Megaphone size={14} /> New Broadcast
            </button>
          </div>
          {loadingBroadcasts ? (
            <div className="card p-12 text-center text-sm text-slate-500">Loading broadcasts...</div>
          ) : broadcasts.length === 0 ? (
            <EmptyState title="No broadcasts" description="Create your first broadcast message." />
          ) : (
            <div className="space-y-3">
              {broadcasts.map((b) => (
                <div key={b.id} className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                      <Megaphone size={18} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-slate-900">{b.title}</h3>
                        <StatusBadge status={b.status.toLowerCase()} dot />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">{titleCase(b.audience)} audience &middot; Created {formatDateTime(b.createdAt)}</p>
                      <div className="mt-2 text-xs text-slate-600 line-clamp-2" dangerouslySetInnerHTML={{ __html: b.body }} />
                    </div>
                  </div>
                  {b.status === 'DRAFT' && (
                    <button onClick={() => sendBroadcast(b.id)} className="btn-primary py-2 text-xs shrink-0">
                      <Send size={14} /> Send Now
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Edit Template Modal */}
      <Modal
        open={!!editTemplate}
        onClose={() => setEditTemplate(null)}
        title="Edit Notification Template"
        size="lg"
        footer={
          <>
            <button onClick={() => setEditTemplate(null)} className="btn-ghost" disabled={acting}>Cancel</button>
            <button onClick={saveTemplate} disabled={acting} className="btn-primary">{acting ? 'Saving...' : 'Save'}</button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Event Type</span>
              <input value={editTemplate?.eventType || ''} disabled className="input-dark opacity-60" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Channel</span>
              <input value={editTemplate?.channel || ''} disabled className="input-dark opacity-60" />
            </label>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Subject</span>
            <input value={editForm.subject || ''} onChange={(e) => setEditForm((f) => ({ ...f, subject: e.target.value }))} className="input-dark" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Body</span>
            <textarea value={editForm.body || ''} onChange={(e) => setEditForm((f) => ({ ...f, body: e.target.value }))} rows={8} className="input-dark resize-none" />
          </label>
        </div>
      </Modal>

      {/* New Broadcast Modal */}
      <Modal
        open={broadcastModal}
        onClose={() => { setBroadcastModal(false); setBroadcastForm({ title: '', body: '', audience: 'ALL' }) }}
        title="New Broadcast"
        description="Send a message to a targeted audience."
        size="lg"
        footer={
          <>
            <button onClick={() => setBroadcastModal(false)} className="btn-ghost" disabled={acting}>Cancel</button>
            <button onClick={createBroadcast} disabled={acting} className="btn-primary">{acting ? 'Creating...' : 'Create'}</button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Title</span>
            <input value={broadcastForm.title} onChange={(e) => setBroadcastForm((f) => ({ ...f, title: e.target.value }))} placeholder="Broadcast title" className="input-dark" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Body (HTML)</span>
            <textarea value={broadcastForm.body} onChange={(e) => setBroadcastForm((f) => ({ ...f, body: e.target.value }))} rows={8} placeholder="<p>Broadcast message...</p>" className="input-dark resize-none" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Audience</span>
            <select value={broadcastForm.audience} onChange={(e) => setBroadcastForm((f) => ({ ...f, audience: e.target.value }))} className="input-dark">
              <option value="ALL">All Users</option>
              <option value="TIER">By Tier</option>
              <option value="COUNTRY">By Country</option>
            </select>
          </label>
        </div>
      </Modal>
    </div>
  )
}
