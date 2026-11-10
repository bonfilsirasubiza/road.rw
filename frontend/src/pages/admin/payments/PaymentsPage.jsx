import { useEffect, useState, useCallback, useMemo } from 'react'
import {
  DollarSign,
  Clock,
  CheckCircle,
  AlertTriangle,
  Download,
  RefreshCw,
  Ban,
  Shield,
  CreditCard,
  Eye,
  ChevronRight,
  Search,
  Filter,
  ToggleLeft,
  ToggleRight,
  Lock,
  Unlock
} from 'lucide-react'
import {
  getPaymentSummary,
  listTransactions,
  getTransaction,
  exportTransactions,
  initiateRefund,
  approveRefund,
  rejectRefund,
  listRefunds,
  listPayouts,
  holdPayout,
  releasePayout,
  listPaymentMethods,
  updatePaymentMethod,
  listFraudFlags
} from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import KpiCard from '../../../components/KpiCard'
import DataTable from '../../../components/DataTable'
import StatusBadge from '../../../components/StatusBadge'
import Drawer from '../../../components/Drawer'
import Modal from '../../../components/Modal'
import ConfirmModal from '../../../components/ConfirmModal'
import Skeleton from '../../../components/Skeleton'
import EmptyState from '../../../components/EmptyState'
import Pagination from '../../../components/Pagination'
import { formatDateTime, titleCase } from '../../../lib/format'

const TABS = [
  { key: 'transactions', label: 'Transactions' },
  { key: 'payouts', label: 'Payouts' },
  { key: 'fraud', label: 'Fraud / Chargeback' },
  { key: 'methods', label: 'Payment Methods' }
]

const STATUS_OPTIONS = ['', 'COMPLETED', 'PENDING', 'FAILED']
const METHOD_OPTIONS = ['', 'BANK', 'MOBILE_MONEY', 'CARD']
const PAYOUT_STATUS_OPTIONS = ['', 'PENDING', 'HELD', 'RELEASED', 'PAID']
const FRAUD_STATUS_OPTIONS = ['', 'OPEN', 'CLEARED', 'CONFIRMED']

export default function PaymentsPage() {
  const toast = useToast()
  const [tab, setTab] = useState('transactions')
  const [summary, setSummary] = useState(null)
  const [loadingSummary, setLoadingSummary] = useState(true)

  const [page, setPage] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const size = 20

  const [statusFilter, setStatusFilter] = useState('')
  const [methodFilter, setMethodFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedTxn, setSelectedTxn] = useState(null)
  const [txnDrawerOpen, setTxnDrawerOpen] = useState(false)

  const [refundModal, setRefundModal] = useState(null)
  const [refundReason, setRefundReason] = useState('')
  const [processingRefund, setProcessingRefund] = useState(false)

  const [payouts, setPayouts] = useState([])
  const [payoutStatusFilter, setPayoutStatusFilter] = useState('')
  const [payoutAction, setPayoutAction] = useState(null)
  const [processingPayout, setProcessingPayout] = useState(false)

  const [fraudFlags, setFraudFlags] = useState([])
  const [fraudStatusFilter, setFraudStatusFilter] = useState('')

  const [paymentMethods, setPaymentMethods] = useState([])
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery), 300)
    return () => clearTimeout(t)
  }, [searchQuery])

  const loadSummary = useCallback(async () => {
    setLoadingSummary(true)
    try {
      const r = await getPaymentSummary()
      setSummary(r.data)
    } catch { /* ignore */ }
    finally { setLoadingSummary(false) }
  }, [])

  const loadTransactions = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, size }
      if (statusFilter) params.status = statusFilter
      if (methodFilter) params.method = methodFilter
      if (dateFrom) params.dateFrom = dateFrom
      if (dateTo) params.dateTo = dateTo
      if (debouncedSearch) params.user = debouncedSearch
      const r = await listTransactions(params)
      setTransactions(r.data.content || [])
      setTotalElements(r.data.totalElements || 0)
    } catch {
      toast.error('Failed to load transactions')
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, methodFilter, dateFrom, dateTo, debouncedSearch, toast])

  const loadPayouts = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (payoutStatusFilter) params.status = payoutStatusFilter
      const r = await listPayouts(params)
      setPayouts(r.data || [])
    } catch {
      toast.error('Failed to load payouts')
    } finally {
      setLoading(false)
    }
  }, [payoutStatusFilter, toast])

  const loadFraudFlags = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (fraudStatusFilter) params.status = fraudStatusFilter
      const r = await listFraudFlags(params)
      setFraudFlags(r.data || [])
    } catch {
      toast.error('Failed to load fraud flags')
    } finally {
      setLoading(false)
    }
  }, [fraudStatusFilter, toast])

  const loadPaymentMethods = useCallback(async () => {
    setLoading(true)
    try {
      const r = await listPaymentMethods()
      setPaymentMethods(r.data || [])
    } catch {
      toast.error('Failed to load payment methods')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadSummary()
  }, [loadSummary])

  useEffect(() => {
    if (tab === 'transactions') loadTransactions()
    else if (tab === 'payouts') loadPayouts()
    else if (tab === 'fraud') loadFraudFlags()
    else if (tab === 'methods') loadPaymentMethods()
  }, [tab, loadTransactions, loadPayouts, loadFraudFlags, loadPaymentMethods])

  const openTxnDetail = async (txn) => {
    setSelectedTxn(txn)
    setTxnDrawerOpen(true)
  }

  const handleInitiateRefund = async () => {
    if (!refundReason.trim()) {
      toast.error('Please provide a reason for the refund')
      return
    }
    setProcessingRefund(true)
    try {
      await initiateRefund(refundModal.id, { reason: refundReason })
      toast.success('Refund request initiated')
      setRefundModal(null)
      setRefundReason('')
      setTxnDrawerOpen(false)
      loadTransactions()
      loadSummary()
    } catch {
      toast.error('Failed to initiate refund')
    } finally {
      setProcessingRefund(false)
    }
  }

  const handlePayoutAction = async () => {
    setProcessingPayout(true)
    try {
      if (payoutAction.action === 'hold') {
        await holdPayout(payoutAction.id)
        toast.success('Payout held')
      } else {
        await releasePayout(payoutAction.id)
        toast.success('Payout released')
      }
      setPayoutAction(null)
      loadPayouts()
    } catch {
      toast.error(`Failed to ${payoutAction.action} payout`)
    } finally {
      setProcessingPayout(false)
    }
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      const params = {}
      if (statusFilter) params.status = statusFilter
      if (methodFilter) params.method = methodFilter
      if (dateFrom) params.dateFrom = dateFrom
      if (dateTo) params.dateTo = dateTo
      const r = await exportTransactions(params)
      const blob = new Blob([r.data], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'transactions.csv'
      a.click()
      window.URL.revokeObjectURL(url)
      toast.success('Transactions exported')
    } catch {
      toast.error('Export failed')
    } finally {
      setExporting(false)
    }
  }

  const handleToggleMethod = async (pm) => {
    try {
      await updatePaymentMethod(pm.id, { enabled: !pm.enabled })
      toast.success(`${titleCase(pm.method)} ${!pm.enabled ? 'enabled' : 'disabled'}`)
      loadPaymentMethods()
    } catch {
      toast.error('Failed to update payment method')
    }
  }

  const kpis = useMemo(() => {
    if (!summary) return [
      { label: 'Total Revenue', value: '—', icon: DollarSign, iconTone: 'success' },
      { label: 'Pending Payouts', value: '—', icon: Clock, iconTone: 'warning' },
      { label: 'Paid This Month', value: '—', icon: CheckCircle, iconTone: 'brand' },
      { label: 'Total Refunds', value: '—', icon: AlertTriangle, iconTone: 'danger' }
    ]
    return [
      { label: 'Total Revenue', value: `$${(summary.totalRevenue || 0).toLocaleString()}`, icon: DollarSign, iconTone: 'success', footer: <p className="text-xs text-slate-500">{summary.completedTransactions} completed</p> },
      { label: 'Pending Payouts', value: `$${(summary.pendingPayouts || 0).toLocaleString()}`, icon: Clock, iconTone: 'warning', footer: <p className="text-xs text-slate-500">{summary.pendingTransactions} pending</p> },
      { label: 'Paid This Month', value: `$${(summary.paidThisMonth || 0).toLocaleString()}`, icon: CheckCircle, iconTone: 'brand', footer: <p className="text-xs text-slate-500">current billing cycle</p> },
      { label: 'Total Refunds', value: `$${(summary.totalRefunds || 0).toLocaleString()}`, icon: AlertTriangle, iconTone: 'danger', footer: <p className="text-xs text-slate-500">{summary.failedTransactions} failed</p> }
    ]
  }, [summary])

  const txnColumns = [
    { key: 'txnRef', header: 'Txn Ref', render: (r) => <span className="font-mono text-xs text-accent">{r.txnRef}</span> },
    { key: 'userId', header: 'User', render: (r) => <span className="text-slate-700">#{r.userId}</span> },
    { key: 'type', header: 'Type', render: (r) => <StatusBadge status={r.type === 'BOOKING_PAYMENT' ? 'success' : r.type === 'REFUND' ? 'warning' : 'info'} dot>{titleCase(r.type)}</StatusBadge> },
    { key: 'method', header: 'Method', render: (r) => (
      <span className="inline-flex items-center gap-1.5 text-xs text-slate-700">
        <CreditCard size={13} className="text-slate-500" />
        {titleCase(r.method)}
      </span>
    )},
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status.toLowerCase()} dot /> },
    { key: 'amount', header: 'Amount', align: 'right', render: (r) => <span className="font-medium text-slate-900">${r.amount}</span> },
    { key: 'createdAt', header: 'Date', render: (r) => <span className="text-xs text-slate-600">{formatDateTime(r.createdAt)}</span> },
    { key: '_action', header: '', render: (r) => (
      <div className="flex items-center gap-1">
        {r.status === 'COMPLETED' && r.type === 'BOOKING_PAYMENT' && (
          <button
            onClick={(e) => { e.stopPropagation(); setRefundModal(r); setRefundReason('') }}
            className="rounded-lg p-1.5 text-slate-500 hover:text-primary hover:bg-primary/10 transition text-xs"
            title="Initiate Refund"
          >
            <DollarSign size={14} />
          </button>
        )}
        <button onClick={(e) => { e.stopPropagation(); openTxnDetail(r) }} className="text-primary hover:text-slate-900 transition p-1">
          <ChevronRight size={16} />
        </button>
      </div>
    )}
  ]

  const payoutColumns = [
    { key: 'id', header: 'ID', render: (r) => <span className="text-slate-500">#{r.id}</span> },
    { key: 'providerId', header: 'Provider', render: (r) => <span className="text-slate-700">#{r.providerId}</span> },
    { key: 'amount', header: 'Amount', align: 'right', render: (r) => <span className="font-medium text-slate-900">${r.amount}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status.toLowerCase()} dot /> },
    { key: 'scheduledAt', header: 'Scheduled', render: (r) => <span className="text-xs text-slate-600">{formatDateTime(r.scheduledAt)}</span> },
    { key: '_action', header: 'Actions', align: 'right', render: (r) => (
      <div className="flex items-center gap-2 justify-end">
        {r.status === 'PENDING' && (
          <button
            onClick={(e) => { e.stopPropagation(); setPayoutAction({ id: r.id, action: 'hold' }) }}
            className="rounded-lg px-2.5 py-1 text-xs font-medium border border-warning/30 text-amber-600 hover:bg-warning/10 transition"
          >
            Hold
          </button>
        )}
        {r.status === 'HELD' && (
          <button
            onClick={(e) => { e.stopPropagation(); setPayoutAction({ id: r.id, action: 'release' }) }}
            className="rounded-lg px-2.5 py-1 text-xs font-medium border border-success/30 text-green-700 hover:bg-success/10 transition"
          >
            Release
          </button>
        )}
      </div>
    )}
  ]

  const fraudColumns = [
    { key: 'id', header: 'ID', render: (r) => <span className="text-slate-500">#{r.id}</span> },
    { key: 'transactionId', header: 'Txn ID', render: (r) => <span className="text-accent font-mono text-xs">#{r.transactionId}</span> },
    { key: 'reason', header: 'Reason', render: (r) => <span className="text-slate-700 truncate max-w-xs block">{r.reason}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status.toLowerCase()} dot /> },
    { key: 'createdAt', header: 'Reported', render: (r) => <span className="text-xs text-slate-600">{formatDateTime(r.createdAt)}</span> }
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Payments &amp; Transactions</h2>
          <p className="mt-0.5 text-sm text-slate-600">Revenue, refunds, payouts, fraud detection, and payment gateway config</p>
        </div>
        <button onClick={() => { loadSummary(); if (tab === 'transactions') loadTransactions(); else if (tab === 'payouts') loadPayouts(); else if (tab === 'fraud') loadFraudFlags(); else loadPaymentMethods(); }} className="btn-ghost self-start sm:self-auto">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {loadingSummary ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card p-5">
              <div className="h-3 w-24 rounded bg-ink-600 animate-pulse" />
              <div className="mt-3 h-8 w-32 rounded bg-ink-600 animate-pulse" />
            </div>
          ))
        ) : (
          kpis.map((k) => <KpiCard key={k.label} {...k} />)
        )}
      </div>

      {/* Tabs */}
      <div className="card p-1.5 flex flex-wrap gap-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === t.key ? 'border-b-2 border-primary text-slate-600' : 'border-b-2 border-transparent text-slate-600 hover:text-slate-900 hover:bg-ink-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Transactions Tab */}
      {tab === 'transactions' && (
        <>
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(0) }}
                placeholder="Search user ID..."
                className="input-dark pl-9"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(0) }}
              className="input-dark w-auto"
            >
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.filter(Boolean).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select
              value={methodFilter}
              onChange={(e) => { setMethodFilter(e.target.value); setPage(0) }}
              className="input-dark w-auto"
            >
              <option value="">All Methods</option>
              {METHOD_OPTIONS.filter(Boolean).map((m) => <option key={m} value={m}>{titleCase(m)}</option>)}
            </select>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setPage(0) }}
              className="input-dark w-auto"
              placeholder="From"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => { setDateTo(e.target.value); setPage(0) }}
              className="input-dark w-auto"
              placeholder="To"
            />
            <button
              onClick={handleExport}
              disabled={exporting}
              className="btn-ghost text-xs"
            >
              <Download size={14} /> {exporting ? 'Exporting...' : 'CSV Export'}
            </button>
          </div>

          {loading ? (
            <Skeleton rows={10} cols={8} />
          ) : transactions.length === 0 ? (
            <EmptyState title="No transactions found" description="No transactions match your current filters." />
          ) : (
            <>
              <DataTable columns={txnColumns} data={transactions} onRowClick={openTxnDetail} />
              <Pagination page={page} size={size} totalElements={totalElements} onPageChange={setPage} />
            </>
          )}
        </>
      )}

      {/* Payouts Tab */}
      {tab === 'payouts' && (
        <>
          <div className="flex flex-wrap gap-3 items-center">
            <select
              value={payoutStatusFilter}
              onChange={(e) => setPayoutStatusFilter(e.target.value)}
              className="input-dark w-auto"
            >
              <option value="">All Payout Statuses</option>
              {PAYOUT_STATUS_OPTIONS.filter(Boolean).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {loading ? (
            <Skeleton rows={6} cols={5} />
          ) : payouts.length === 0 ? (
            <EmptyState title="No payouts found" description="No payouts match your current filters." />
          ) : (
            <DataTable columns={payoutColumns} data={payouts} />
          )}
        </>
      )}

      {/* Fraud Tab */}
      {tab === 'fraud' && (
        <>
          <div className="flex flex-wrap gap-3 items-center">
            <select
              value={fraudStatusFilter}
              onChange={(e) => setFraudStatusFilter(e.target.value)}
              className="input-dark w-auto"
            >
              <option value="">All Fraud Statuses</option>
              {FRAUD_STATUS_OPTIONS.filter(Boolean).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {loading ? (
            <Skeleton rows={5} cols={5} />
          ) : fraudFlags.length === 0 ? (
            <EmptyState title="No fraud flags" description="No fraud flags match your current filters." icon={Shield} />
          ) : (
            <DataTable columns={fraudColumns} data={fraudFlags} />
          )}
        </>
      )}

      {/* Payment Methods Tab */}
      {tab === 'methods' && (
        <>
          {loading ? (
            <Skeleton rows={3} cols={4} />
          ) : (
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Payment Gateway Configuration</h3>
                  <p className="text-xs text-slate-500">Enable/disable payment methods. Real gateway credentials shown but locked for non-super-admins.</p>
                </div>
              </div>
              <div className="divide-y divide-line">
                {paymentMethods.map((pm) => (
                  <div key={pm.id} className="flex items-center justify-between px-5 py-4 hover:bg-ink-800/40 transition">
                    <div className="flex items-center gap-4">
                      <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${pm.enabled ? 'bg-success/10 text-success' : 'bg-slate-500/10 text-slate-500'}`}>
                        <CreditCard size={20} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">{titleCase(pm.method)}</p>
                        <p className="text-xs text-slate-500">{pm.gatewayName || 'Simulated gateway'} · {pm.enabled ? 'Active' : 'Disabled'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {/* Simulated credential fields — visible but disabled for non-super-admins */}
                      <div className="hidden sm:flex items-center gap-2">
                        <div className="rounded-lg border border-line bg-ink-DEFAULT/30 px-3 py-1.5 text-xs text-slate-500 flex items-center gap-1.5">
                          <Lock size={12} />
                          API Key: ••••••••
                        </div>
                        <div className="rounded-lg border border-line bg-ink-DEFAULT/30 px-3 py-1.5 text-xs text-slate-500 flex items-center gap-1.5">
                          <Lock size={12} />
                          Secret: ••••••••
                        </div>
                      </div>
                      <button
                        onClick={() => handleToggleMethod(pm)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                          pm.enabled ? 'bg-success' : 'bg-slate-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                            pm.enabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                ))}
                {paymentMethods.length === 0 && (
                  <EmptyState title="No payment methods configured" description="Payment methods will appear here once the seeder runs." />
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Transaction Detail Drawer */}
      <Drawer
        open={txnDrawerOpen}
        onClose={() => { setTxnDrawerOpen(false); setSelectedTxn(null) }}
        title={`Transaction ${selectedTxn?.txnRef || ''}`}
        description="Transaction details"
        width="lg"
        footer={selectedTxn?.status === 'COMPLETED' && selectedTxn?.type === 'BOOKING_PAYMENT' && (
          <button
            onClick={() => { setRefundModal(selectedTxn); setRefundReason('') }}
            className="btn-primary text-xs"
          >
            <DollarSign size={14} /> Initiate Refund
          </button>
        )}
      >
        {selectedTxn && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={selectedTxn.status.toLowerCase()} dot />
              <StatusBadge status={selectedTxn.type === 'BOOKING_PAYMENT' ? 'success' : selectedTxn.type === 'REFUND' ? 'warning' : 'info'} dot>{titleCase(selectedTxn.type)}</StatusBadge>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <InfoBlock label="Transaction Ref" value={selectedTxn.txnRef} />
              <InfoBlock label="Amount" value={`$${selectedTxn.amount} ${selectedTxn.currency}`} />
              <InfoBlock label="User ID" value={`#${selectedTxn.userId}`} />
              <InfoBlock label="Method" value={titleCase(selectedTxn.method)} />
              <InfoBlock label="Booking ID" value={selectedTxn.bookingId ? `#${selectedTxn.bookingId}` : '—'} />
              <InfoBlock label="Created" value={formatDateTime(selectedTxn.createdAt)} />
            </div>
          </div>
        )}
      </Drawer>

      {/* Refund Modal */}
      <Modal
        open={!!refundModal}
        onClose={processingRefund ? undefined : () => { setRefundModal(null); setRefundReason('') }}
        title={`Initiate Refund — ${refundModal?.txnRef || ''}`}
        description="This action will be audit-logged. A reason is required."
        size="md"
        footer={
          <>
            <button onClick={() => { setRefundModal(null); setRefundReason('') }} disabled={processingRefund} className="btn-ghost">Cancel</button>
            <button
              onClick={handleInitiateRefund}
              disabled={processingRefund || !refundReason.trim()}
              className="btn-primary"
            >
              {processingRefund ? 'Working…' : 'Initiate Refund'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-line bg-ink-DEFAULT/50 p-4">
            <p className="text-xs text-slate-500">Refunding transaction</p>
            <p className="mt-1 text-sm font-medium text-slate-900">{refundModal?.txnRef} — ${refundModal?.amount}</p>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Reason (required)</span>
            <textarea
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              rows={4}
              placeholder="Provide a reason for this refund..."
              className="input-dark resize-none"
            />
          </label>
        </div>
      </Modal>

      {/* Payout Action Confirm */}
      <ConfirmModal
        open={!!payoutAction}
        onClose={() => setPayoutAction(null)}
        onConfirm={handlePayoutAction}
        loading={processingPayout}
        title={`${payoutAction?.action === 'hold' ? 'Hold' : 'Release'} Payout #${payoutAction?.id || ''}`}
        description={`Are you sure you want to ${payoutAction?.action} this payout? This action will be audit-logged.`}
        confirmLabel={payoutAction?.action === 'hold' ? 'Hold Payout' : 'Release Payout'}
      />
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
