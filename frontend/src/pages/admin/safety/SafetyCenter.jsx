import { useEffect, useState, useCallback } from 'react'
import { ShieldAlert, AlertTriangle, Ban, CheckCircle, ChevronRight, Search, RefreshCw, Eye, X } from 'lucide-react'
import KpiCard from '../../../components/KpiCard'
import DataTable from '../../../components/DataTable'
import StatusBadge from '../../../components/StatusBadge'
import Drawer from '../../../components/Drawer'
import Modal from '../../../components/Modal'
import Skeleton from '../../../components/Skeleton'
import { categoryLabel } from '../../../lib/format'
import EmptyState from '../../../components/EmptyState'
import Pagination from '../../../components/Pagination'
import { useToast } from '../../../context/ToastContext'
import { formatDateTime, titleCase } from '../../../lib/format'
import api from '../../../api/client'

const TABS = ['Reports', 'Blocked Users', 'Safety Alerts']
const SEVERITY_OPTIONS = ['', 'LOW', 'MEDIUM', 'HIGH']
const STATUS_OPTIONS = ['', 'NEW', 'IN_REVIEW', 'RESOLVED']
const ACTION_OPTIONS = [
  { value: 'WARN', label: 'Warn', danger: false },
  { value: 'SUSPEND', label: 'Suspend', danger: true },
  { value: 'BAN', label: 'Ban', danger: true },
  { value: 'DISMISS', label: 'Dismiss', danger: false },
  { value: 'ESCALATE', label: 'Escalate', danger: false }
]

export default function SafetyCenter() {
  const toast = useToast()
  const [tab, setTab] = useState(0)
  const [stats, setStats] = useState({ reportsToday: 0, openReports: 0, suspendedUsers: 0, bannedUsers: 0 })
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const size = 15

  const [severity, setSeverity] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  const [selectedReport, setSelectedReport] = useState(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [actionModal, setActionModal] = useState(null)
  const [actionReason, setActionReason] = useState('')
  const [acting, setActing] = useState(false)

  const [contentPage, setContentPage] = useState(null)
  const [editingContent, setEditingContent] = useState(false)
  const [contentTitle, setContentTitle] = useState('')
  const [contentBody, setContentBody] = useState('')

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 300)
    return () => clearTimeout(t)
  }, [searchQuery])

  const fetchStats = useCallback(async () => {
    try {
      const r = await api.get('/admin/safety/stats')
      setStats(r.data)
    } catch { /* ignore */ }
  }, [])

  const fetchReports = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, size }
      if (severity) params.severity = severity
      if (statusFilter) params.status = statusFilter
      if (debouncedSearch) params.type = debouncedSearch
      const r = await api.get('/admin/safety/reports', { params })
      setReports(r.data.content || [])
      setTotalElements(r.data.totalElements || 0)
    } catch {
      toast.error('Failed to load reports')
    } finally {
      setLoading(false)
    }
  }, [page, severity, statusFilter, debouncedSearch, toast])

  const fetchContentPage = useCallback(async () => {
    try {
      const r = await api.get('/admin/safety/content-pages/safety-information')
      if (r.data && r.data.slug) {
        setContentPage(r.data)
        setContentTitle(r.data.title || '')
        setContentBody(r.data.body || '')
      }
    } catch { /* first load may not have content */ }
  }, [])

  useEffect(() => {
    fetchStats()
    fetchContentPage()
  }, [fetchStats, fetchContentPage])

  useEffect(() => {
    if (tab === 0) fetchReports()
  }, [tab, fetchReports])

  const openDetail = async (report) => {
    setSelectedReport(report)
    setDrawerOpen(true)
  }

  const handleAction = async () => {
    if (!actionReason.trim()) {
      toast.error('Please provide a reason for this action')
      return
    }
    setActing(true)
    try {
      await api.post(`/admin/safety/reports/${actionModal.id}/action`, {
        actionType: actionModal.action,
        notes: actionReason
      })
      toast.success(`Report ${actionModal.action.toLowerCase()}d successfully`)
      setActionModal(null)
      setActionReason('')
      setDrawerOpen(false)
      fetchReports()
      fetchStats()
    } catch {
      toast.error('Action failed')
    } finally {
      setActing(false)
    }
  }

  const saveContent = async () => {
    try {
      await api.put('/admin/safety/content-pages/safety-information', {
        slug: 'safety-information',
        title: contentTitle,
        body: contentBody
      })
      toast.success('Safety content updated')
      setEditingContent(false)
      fetchContentPage()
    } catch {
      toast.error('Failed to save content')
    }
  }

  const reportColumns = [
    { key: 'id', header: 'ID', render: (r) => <span className="text-slate-500">#{r.id}</span> },
    { key: 'category', header: 'Category', render: (r) => <StatusBadge status={r.category === 'SCAM' || r.category === 'HARASSMENT' ? 'danger' : 'warning'} dot>{categoryLabel(r.category)}</StatusBadge> },
    { key: 'severity', header: 'Severity', render: (r) => {
      const tone = r.severity === 'HIGH' ? 'danger' : r.severity === 'MEDIUM' ? 'warning' : 'info'
      return <StatusBadge status={tone} dot>{r.severity}</StatusBadge>
    }},
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status === 'NEW' ? 'open' : r.status === 'IN_REVIEW' ? 'pending' : 'resolved'} dot /> },
    { key: 'description', header: 'Description', render: (r) => <span className="text-slate-700 truncate max-w-xs block">{r.description}</span> },
    { key: 'createdAt', header: 'Reported', render: (r) => <span className="text-slate-600 text-xs">{formatDateTime(r.createdAt)}</span> },
    { key: '_action', header: '', render: (r) => (
      <button onClick={(e) => { e.stopPropagation(); openDetail(r) }} className="text-primary hover:text-slate-900 transition p-1">
        <ChevronRight size={16} />
      </button>
    )}
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Safety Center</h2>
          <p className="mt-0.5 text-sm text-slate-600">Trust & Safety console — reports, actions, and content</p>
        </div>
        <button onClick={() => { fetchStats(); fetchReports(); }} className="btn-ghost self-start sm:self-auto">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Reports Today" value={stats.reportsToday} icon={AlertTriangle} iconTone="warning" />
        <KpiCard label="Open Reports" value={stats.openReports} icon={ShieldAlert} iconTone="danger" />
        <KpiCard label="Suspended Users" value={stats.suspendedUsers} icon={Ban} iconTone="danger" />
        <KpiCard label="Banned Users" value={stats.bannedUsers} icon={Ban} iconTone="danger" />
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
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(0) }}
                placeholder="Search category..."
                className="input-dark pl-9"
              />
            </div>
            <select
              value={severity}
              onChange={(e) => { setSeverity(e.target.value); setPage(0) }}
              className="input-dark w-auto"
            >
              <option value="">All Severities</option>
              {SEVERITY_OPTIONS.filter(Boolean).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(0) }}
              className="input-dark w-auto"
            >
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.filter(Boolean).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {loading ? (
            <Skeleton rows={8} cols={6} />
          ) : reports.length === 0 ? (
            <EmptyState title="No reports found" description="No reports match your current filters." />
          ) : (
            <>
              <DataTable columns={reportColumns} data={reports} onRowClick={openDetail} />
              <Pagination page={page} size={size} totalElements={totalElements} onPageChange={setPage} />
            </>
          )}
        </>
      )}

      {tab === 1 && (
        <EmptyState
          title="Blocked Users"
          description="Blocked user relationships are managed by users directly. This view will show admin-visible block data once the Introductions/Marketplace module (Part 5-6) is merged."
        />
      )}

      {tab === 2 && (
        <EmptyState
          title="Safety Alerts"
          description="Automated safety alerts from the content moderation engine will appear here once the relevant modules are merged."
        />
      )}

      <Drawer
        open={drawerOpen}
        onClose={() => { setDrawerOpen(false); setSelectedReport(null) }}
        title={`Report #${selectedReport?.id || ''}`}
        description={selectedReport?.category ? titleCase(selectedReport.category) : ''}
        width="lg"
        footer={selectedReport?.status !== 'RESOLVED' && (
          <div className="flex gap-2 flex-wrap">
            {ACTION_OPTIONS.map((a) => (
              <button
                key={a.value}
                onClick={() => setActionModal({ id: selectedReport.id, action: a.value })}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  a.danger
                    ? 'bg-danger/10 border border-danger/30 text-red-600 hover:opacity-90'
                    : 'btn-ghost py-2'
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>
        )}
      >
        {selectedReport && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={selectedReport.severity === 'HIGH' ? 'danger' : selectedReport.severity === 'MEDIUM' ? 'warning' : 'info'} dot>{selectedReport.severity}</StatusBadge>
              <StatusBadge status={selectedReport.status === 'NEW' ? 'open' : selectedReport.status === 'IN_REVIEW' ? 'pending' : 'resolved'} dot />
            </div>
            <div className="rounded-xl border border-line bg-ink-DEFAULT/50 p-4">
              <p className="text-xs text-slate-500 mb-1">Description</p>
              <p className="text-sm text-slate-600">{selectedReport.description}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <InfoBlock label="Reporter User ID" value={`#${selectedReport.reporterUserId}`} />
              <InfoBlock label="Reported User ID" value={selectedReport.reportedUserId ? `#${selectedReport.reportedUserId}` : '—'} />
              <InfoBlock label="Content Type" value={selectedReport.reportedContentType || '—'} />
              <InfoBlock label="Content ID" value={selectedReport.reportedContentId || '—'} />
              <InfoBlock label="Reported At" value={formatDateTime(selectedReport.createdAt)} />
              <InfoBlock label="Report ID" value={`#${selectedReport.id}`} />
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        open={!!actionModal}
        onClose={() => { setActionModal(null); setActionReason('') }}
        title={`${actionModal?.action || ''} Report #${actionModal?.id || ''}`}
        description="This action will be audit-logged. A reason is required."
        size="md"
        footer={
          <>
            <button onClick={() => { setActionModal(null); setActionReason('') }} className="btn-ghost" disabled={acting}>Cancel</button>
            <button
              onClick={handleAction}
              disabled={acting || !actionReason.trim()}
              className={actionModal?.action === 'BAN' || actionModal?.action === 'SUSPEND' ? 'btn-primary bg-danger hover:opacity-90' : 'btn-primary'}
            >
              {acting ? 'Working...' : `Confirm ${actionModal?.action || ''}`}
            </button>
          </>
        }
      >
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-600">Reason (required)</span>
          <textarea
            value={actionReason}
            onChange={(e) => setActionReason(e.target.value)}
            rows={4}
            placeholder="Provide a reason for this action..."
            className="input-dark resize-none"
          />
        </label>
      </Modal>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Safety Content</h3>
            <p className="text-xs text-slate-500">Public safety information page</p>
          </div>
          {!editingContent ? (
            <button onClick={() => setEditingContent(true)} className="btn-ghost py-1.5 px-3 text-xs">Edit</button>
          ) : (
            <div className="flex gap-2">
              <button onClick={() => setEditingContent(false)} className="btn-ghost py-1.5 px-3 text-xs">Cancel</button>
              <button onClick={saveContent} className="btn-primary py-1.5 px-3 text-xs">Save</button>
            </div>
          )}
        </div>
        <div className="p-5">
          {editingContent ? (
            <div className="space-y-4">
              <input
                value={contentTitle}
                onChange={(e) => setContentTitle(e.target.value)}
                placeholder="Page title"
                className="input-dark"
              />
              <textarea
                value={contentBody}
                onChange={(e) => setContentBody(e.target.value)}
                rows={12}
                placeholder="Page content (HTML supported)..."
                className="input-dark resize-none"
              />
            </div>
          ) : (
            <div>
              {contentPage ? (
                <div>
                  <p className="text-xs text-slate-500 mb-2">{contentPage.title} &middot; Updated {formatDateTime(contentPage.updatedAt)}</p>
                  <div className="prose prose-sm max-w-none text-slate-700" dangerouslySetInnerHTML={{ __html: contentPage.body }} />
                </div>
              ) : (
                <p className="text-sm text-slate-500">No safety content page created yet. Click Edit to create one.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function InfoBlock({ label, value }) {
  return (
    <div className="rounded-lg border border-line bg-ink-DEFAULT/40 px-3.5 py-2.5">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-slate-900">{value}</p>
    </div>
  )
}
