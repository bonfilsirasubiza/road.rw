import { useEffect, useMemo, useState } from 'react'
import {
  FileText,
  Users,
  HeartHandshake,
  Briefcase,
  DollarSign,
  ShieldCheck,
  Globe2,
  Plus,
  Trash2,
  Download,
  RefreshCw,
  CalendarDays,
  Clock,
  AlertTriangle
} from 'lucide-react'
import {
  listScheduledReports,
  createScheduledReport,
  deleteScheduledReport,
  exportAnalytics,
  getUserGrowth
} from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import KpiCard from '../../../components/KpiCard'
import Modal from '../../../components/Modal'
import ConfirmModal from '../../../components/ConfirmModal'
import { titleCase, formatDateTime } from '../../../lib/format'

const REPORT_CATALOG = [
  { type: 'USER_GROWTH', label: 'User Growth', icon: Users, desc: 'New sign-ups, account-type segments, and growth trend.' },
  { type: 'MATCHING', label: 'Matching', icon: HeartHandshake, desc: 'Compatibility scores, match volume, and top reasons.' },
  { type: 'MARKETPLACE', label: 'Marketplace', icon: Briefcase, desc: 'Listings, providers, completion and cancellation rates.' },
  { type: 'REVENUE', label: 'Revenue', icon: DollarSign, desc: 'Payments, refunds, payout and revenue performance.' },
  { type: 'SAFETY', label: 'Safety', icon: ShieldCheck, desc: 'Moderation actions, flags, and trust & safety metrics.' },
  { type: 'GEO_DISTRIBUTION', label: 'Geography', icon: Globe2, desc: 'Users by country and regional distribution.' }
]

const FREQUENCIES = ['DAILY', 'WEEKLY', 'MONTHLY']

export default function ReportsPage() {
  const toast = useToast()

  const [loading, setLoading] = useState(true)
  const [reports, setReports] = useState([])
  const [growth, setGrowth] = useState(null)
  const [exporting, setExporting] = useState(null)

  const [scheduleModal, setScheduleModal] = useState(false)
  const [scheduleForm, setScheduleForm] = useState({ reportType: 'USER_GROWTH', frequency: 'WEEKLY', recipientEmails: '' })
  const [savingSchedule, setSavingSchedule] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const [rep, g] = await Promise.all([listScheduledReports(), getUserGrowth({ groupBy: 'accountType', range: '30d' })])
      setReports(rep.data || [])
      setGrowth(g.data)
    } catch {
      toast.error('Failed to load reports')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleExport = async (type) => {
    setExporting(type)
    try {
      const r = await exportAnalytics({ type, format: 'csv' })
      toast.success(`Export ready: ${r.data.fileName}`)
    } catch {
      toast.error('Export failed')
    } finally {
      setExporting(null)
    }
  }

  const submitSchedule = async () => {
    if (!scheduleForm.recipientEmails.trim()) {
      toast.error('Recipient email(s) are required')
      return
    }
    setSavingSchedule(true)
    try {
      await createScheduledReport(scheduleForm)
      toast.success('Scheduled report created')
      setScheduleModal(false)
      setScheduleForm({ reportType: 'USER_GROWTH', frequency: 'WEEKLY', recipientEmails: '' })
      const rep = await listScheduledReports()
      setReports(rep.data || [])
    } catch {
      toast.error('Failed to create scheduled report')
    } finally {
      setSavingSchedule(false)
    }
  }

  const submitDelete = async () => {
    setDeleting(true)
    try {
      await deleteScheduledReport(deleteTarget.id)
      toast.success('Scheduled report removed')
      setDeleteTarget(null)
      const rep = await listScheduledReports()
      setReports(rep.data || [])
    } catch {
      toast.error('Failed to delete scheduled report')
    } finally {
      setDeleting(false)
    }
  }

  const kpis = useMemo(() => {
    const scheduled = reports.length
    const scheduledByWeek = reports.filter((r) => r.frequency === 'WEEKLY').length
    const activeRecipients = reports.reduce((acc, r) => acc + (r.recipientEmails || '').split(',').filter(Boolean).length, 0)
    const newUsers = growth?.totalNewUsers ?? 0
    return [
      { label: 'Scheduled Reports', value: scheduled.toLocaleString(), delta: null, icon: FileText, iconTone: 'primary' },
      { label: 'Weekly Schedules', value: scheduledByWeek.toLocaleString(), delta: null, icon: CalendarDays, iconTone: 'brand' },
      { label: 'Recipients Covered', value: activeRecipients.toLocaleString(), delta: null, icon: Users, iconTone: 'success' },
      { label: 'New Users (30d)', value: newUsers.toLocaleString(), delta: null, icon: Users, iconTone: 'warning' }
    ]
  }, [reports, growth])

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Reports</h2>
          <p className="mt-0.5 text-sm text-slate-600">Report catalog, exports, and scheduled delivery</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load} className="btn-ghost">
            <RefreshCw size={15} /> Refresh
          </button>
          <button onClick={() => setScheduleModal(true)} className="btn-primary">
            <Plus size={15} /> Schedule report
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="card h-28 animate-pulse bg-ink-600/40" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {kpis.map((k) => (
            <KpiCard key={k.label} {...k} />
          ))}
        </div>
      )}

      {/* Report catalog */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {REPORT_CATALOG.map((r) => (
          <div key={r.type} className="card flex flex-col justify-between gap-4 p-5">
            <div>
              <div className="h-11 w-11 rounded-2xl bg-brand-gradient-soft border border-line flex items-center justify-center text-accent">
                <r.icon size={20} />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-slate-900">{r.label} Report</h3>
              <p className="mt-1 text-sm text-slate-600">{r.desc}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleExport(r.type)}
                disabled={exporting !== null}
                className="btn-primary text-xs px-3 py-2 flex-1 justify-center"
              >
                <Download size={14} /> {exporting === r.type ? '…' : 'Export CSV'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Scheduled reports */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Scheduled Reports</h3>
            <p className="text-xs text-slate-500">Automated report delivery preferences</p>
          </div>
        </div>
        {reports.length === 0 ? (
          <div className="p-10 text-center">
            <div className="mx-auto h-12 w-12 rounded-2xl border border-line bg-ink-600 flex items-center justify-center text-slate-600">
              <Clock size={22} />
            </div>
            <p className="mt-3 text-sm text-slate-600">No scheduled reports yet.</p>
            <button onClick={() => setScheduleModal(true)} className="btn-ghost mt-4 text-xs">
              <Plus size={14} /> Create one
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-ink-DEFAULT/40 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3 font-medium">Report</th>
                  <th className="px-4 py-3 font-medium">Frequency</th>
                  <th className="px-4 py-3 font-medium">Recipients</th>
                  <th className="px-4 py-3 font-medium">Last Sent</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {reports.map((r) => (
                  <tr key={r.id} className="hover:bg-ink-800/40 transition-colors">
                    <td className="px-4 py-3 text-slate-700 font-medium">{titleCase(r.reportType)}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2 py-0.5 text-xs">
                        <CalendarDays size={12} className="text-accent" />
                        {titleCase(r.frequency)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-[220px] truncate">{r.recipientEmails}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{r.lastSentAt ? new Date(r.lastSentAt).toLocaleDateString() : 'Never'}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setDeleteTarget(r)}
                        className="rounded-lg p-1.5 text-slate-500 hover:text-danger hover:bg-danger/10 transition"
                        aria-label="Remove"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {reports.length === 0 && (
        <div className="card p-4 border border-warning/30 bg-warning/5 flex items-start gap-3 text-sm">
          <AlertTriangle size={16} className="text-warning mt-0.5" />
          <p className="text-slate-700">
            No scheduled reports are active. Reports can be exported on demand from the catalog above, or scheduled for automated email delivery.
          </p>
        </div>
      )}

      {/* Schedule modal */}
      <Modal
        open={scheduleModal}
        onClose={savingSchedule ? undefined : () => setScheduleModal(false)}
        title="Schedule Report"
        description="Automatically email a report on a recurring schedule"
        size="md"
        footer={
          <>
            <button onClick={() => setScheduleModal(false)} disabled={savingSchedule} className="btn-ghost">Cancel</button>
            <button onClick={submitSchedule} disabled={savingSchedule} className="btn-primary">
              {savingSchedule ? 'Working…' : 'Create schedule'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Report type</span>
            <select
              value={scheduleForm.reportType}
              onChange={(e) => setScheduleForm((f) => ({ ...f, reportType: e.target.value }))}
              className="input-dark"
            >
              {REPORT_CATALOG.map((r) => (
                <option key={r.type} value={r.type}>{titleCase(r.type)}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Frequency</span>
            <select
              value={scheduleForm.frequency}
              onChange={(e) => setScheduleForm((f) => ({ ...f, frequency: e.target.value }))}
              className="input-dark"
            >
              {FREQUENCIES.map((t) => <option key={t} value={t}>{titleCase(t)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Recipient emails</span>
            <input
              value={scheduleForm.recipientEmails}
              onChange={(e) => setScheduleForm((f) => ({ ...f, recipientEmails: e.target.value }))}
              placeholder="finance@road.rw, ops@road.rw"
              className="input-dark"
            />
          </label>
        </div>
      </Modal>

      {/* Delete confirm */}
      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={submitDelete}
        loading={deleting}
        danger
        title="Remove scheduled report"
        description={`Remove the "${deleteTarget ? titleCase(deleteTarget.reportType) : ''}" schedule? This will stop future emails.`}
        confirmLabel="Remove"
      />
    </div>
  )
}
