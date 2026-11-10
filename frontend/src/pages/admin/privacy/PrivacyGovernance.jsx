import { useEffect, useState, useCallback } from 'react'
import { Lock, FileText, Eye, CheckCircle, XCircle, RefreshCw, Shield } from 'lucide-react'
import DataTable from '../../../components/DataTable'
import StatusBadge from '../../../components/StatusBadge'
import EmptyState from '../../../components/EmptyState'
import Modal from '../../../components/Modal'
import { useToast } from '../../../context/ToastContext'
import { formatDateTime, titleCase } from '../../../lib/format'
import api from '../../../api/client'

const TABS = ['Data Requests', 'Visibility Audit', 'Policy Versions', 'Consent Log']

export default function PrivacyGovernance() {
  const toast = useToast()
  const [tab, setTab] = useState(0)

  const [dataRequests, setDataRequests] = useState([])
  const [loadingRequests, setLoadingRequests] = useState(true)
  const [requestFilter, setRequestFilter] = useState('')

  const [visibilityAudit, setVisibilityAudit] = useState([])
  const [loadingAudit, setLoadingAudit] = useState(true)

  const [policyVersions, setPolicyVersions] = useState([])
  const [loadingPolicies, setLoadingPolicies] = useState(true)
  const [newPolicyModal, setNewPolicyModal] = useState(false)
  const [newPolicy, setNewPolicy] = useState({ version: '', body: '' })
  const [acting, setActing] = useState(false)

  const [consentLogs, setConsentLogs] = useState([])
  const [loadingConsent, setLoadingConsent] = useState(true)

  const fetchDataRequests = useCallback(async () => {
    setLoadingRequests(true)
    try {
      const params = requestFilter ? { type: requestFilter } : {}
      const r = await api.get('/admin/privacy/data-requests', { params })
      setDataRequests(r.data || [])
    } catch {
      toast.error('Failed to load data requests')
    } finally {
      setLoadingRequests(false)
    }
  }, [requestFilter, toast])

  const fetchVisibilityAudit = useCallback(async () => {
    setLoadingAudit(true)
    try {
      const r = await api.get('/admin/privacy/visibility-audit')
      setVisibilityAudit(r.data || [])
    } catch {
      toast.error('Failed to load visibility audit')
    } finally {
      setLoadingAudit(false)
    }
  }, [toast])

  const fetchPolicyVersions = useCallback(async () => {
    setLoadingPolicies(true)
    try {
      const r = await api.get('/admin/privacy/policy-versions')
      setPolicyVersions(r.data || [])
    } catch {
      toast.error('Failed to load policy versions')
    } finally {
      setLoadingPolicies(false)
    }
  }, [toast])

  const fetchConsentLogs = useCallback(async () => {
    setLoadingConsent(true)
    try {
      const r = await api.get('/admin/privacy/consent-log')
      setConsentLogs(r.data || [])
    } catch {
      toast.error('Failed to load consent logs')
    } finally {
      setLoadingConsent(false)
    }
  }, [toast])

  useEffect(() => {
    if (tab === 0) fetchDataRequests()
    if (tab === 1) fetchVisibilityAudit()
    if (tab === 2) fetchPolicyVersions()
    if (tab === 3) fetchConsentLogs()
  }, [tab, fetchDataRequests, fetchVisibilityAudit, fetchPolicyVersions, fetchConsentLogs])

  const handleCompleteRequest = async (id) => {
    try {
      await api.post(`/admin/privacy/data-requests/${id}/complete`)
      toast.success('Data request completed')
      fetchDataRequests()
    } catch {
      toast.error('Failed to complete request')
    }
  }

  const handleDenyRequest = async (id) => {
    try {
      await api.post(`/admin/privacy/data-requests/${id}/deny`)
      toast.success('Data request denied')
      fetchDataRequests()
    } catch {
      toast.error('Failed to deny request')
    }
  }

  const handleCreatePolicy = async () => {
    if (!newPolicy.version.trim() || !newPolicy.body.trim()) {
      toast.error('Version and body are required')
      return
    }
    setActing(true)
    try {
      await api.post('/admin/privacy/policy-versions', newPolicy)
      toast.success('Policy version created')
      setNewPolicyModal(false)
      setNewPolicy({ version: '', body: '' })
      fetchPolicyVersions()
    } catch {
      toast.error('Failed to create policy version')
    } finally {
      setActing(false)
    }
  }

  const handlePublishPolicy = async (id) => {
    try {
      await api.post(`/admin/privacy/policy-versions/${id}/publish`)
      toast.success('Policy version published')
      fetchPolicyVersions()
    } catch {
      toast.error('Failed to publish policy version')
    }
  }

  const requestColumns = [
    { key: 'id', header: 'ID', render: (r) => <span className="text-slate-500">#{r.id}</span> },
    { key: 'userId', header: 'User', render: (r) => <span className="text-slate-700">User #{r.userId}</span> },
    { key: 'type', header: 'Type', render: (r) => <StatusBadge status={r.type === 'DELETE' ? 'danger' : 'info'} dot>{r.type}</StatusBadge> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status.toLowerCase()} dot /> },
    { key: 'requestedAt', header: 'Requested', render: (r) => <span className="text-slate-600 text-xs">{formatDateTime(r.requestedAt)}</span> },
    { key: 'completedAt', header: 'Completed', render: (r) => <span className="text-slate-600 text-xs">{r.completedAt ? formatDateTime(r.completedAt) : '—'}</span> },
    { key: '_actions', header: '', render: (r) => r.status === 'PENDING' ? (
      <div className="flex gap-2">
        <button onClick={(e) => { e.stopPropagation(); handleCompleteRequest(r.id) }} className="text-green-600 hover:text-green-700 transition p-1" title="Complete">
          <CheckCircle size={16} />
        </button>
        <button onClick={(e) => { e.stopPropagation(); handleDenyRequest(r.id) }} className="text-red-600 hover:text-red-600 transition p-1" title="Deny">
          <XCircle size={16} />
        </button>
      </div>
    ) : null }
  ]

  const consentColumns = [
    { key: 'id', header: 'ID', render: (r) => <span className="text-slate-500">#{r.id}</span> },
    { key: 'userId', header: 'User', render: (r) => <span className="text-slate-700">User #{r.userId}</span> },
    { key: 'consentType', header: 'Consent Type', render: (r) => <span className="text-slate-700">{r.consentType}</span> },
    { key: 'version', header: 'Version', render: (r) => <StatusBadge status="info" dot>{r.version}</StatusBadge> },
    { key: 'acceptedAt', header: 'Accepted', render: (r) => <span className="text-slate-600 text-xs">{formatDateTime(r.acceptedAt)}</span> }
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Privacy & Data Governance</h2>
          <p className="mt-0.5 text-sm text-slate-600">Data subject rights, visibility audit, and policy management</p>
        </div>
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
          <div className="flex gap-2">
            {['', 'EXPORT', 'DELETE'].map((t) => (
              <button
                key={t}
                onClick={() => setRequestFilter(t)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  requestFilter === t ? 'border-primary bg-primary/10 text-primary' : 'border-line text-slate-600 hover:text-slate-900'
                }`}
              >
                {t || 'All'}
              </button>
            ))}
          </div>
          {loadingRequests ? (
            <div className="card p-12 text-center text-sm text-slate-500">Loading data requests...</div>
          ) : dataRequests.length === 0 ? (
            <EmptyState title="No data requests" description="No data access or deletion requests yet." />
          ) : (
            <DataTable columns={requestColumns} data={dataRequests} />
          )}
        </>
      )}

      {tab === 1 && (
        <>
          {loadingAudit ? (
            <div className="card p-12 text-center text-sm text-slate-500">Loading audit...</div>
          ) : (
            <div className="space-y-3">
              {visibilityAudit.map((item, i) => (
                <div key={i} className="card p-5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent">
                      <Eye size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{item.scope}</p>
                      <p className="text-xs text-slate-500">Last checked: {formatDateTime(item.lastChecked)}</p>
                    </div>
                  </div>
                  <StatusBadge status={item.status === 'ACTIVE' ? 'active' : 'inactive'} dot />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 2 && (
        <>
          <div className="flex justify-end">
            <button onClick={() => setNewPolicyModal(true)} className="btn-primary text-xs py-2">
              <FileText size={14} /> New Policy Version
            </button>
          </div>
          {loadingPolicies ? (
            <div className="card p-12 text-center text-sm text-slate-500">Loading policies...</div>
          ) : policyVersions.length === 0 ? (
            <EmptyState title="No policy versions" description="Create your first privacy policy version." />
          ) : (
            <div className="space-y-3">
              {policyVersions.map((pv) => (
                <div key={pv.id} className="card p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                        <Shield size={18} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-slate-900">Version {pv.version}</p>
                          <StatusBadge status="published" dot />
                        </div>
                        <p className="text-xs text-slate-500">Published {formatDateTime(pv.publishedAt)}</p>
                      </div>
                    </div>
                    <button onClick={() => handlePublishPolicy(pv.id)} className="btn-ghost py-1.5 px-3 text-xs">
                      Re-publish
                    </button>
                  </div>
                  <div className="mt-3 text-sm text-slate-600 line-clamp-3" dangerouslySetInnerHTML={{ __html: pv.body }} />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 3 && (
        <>
          {loadingConsent ? (
            <div className="card p-12 text-center text-sm text-slate-500">Loading consent logs...</div>
          ) : consentLogs.length === 0 ? (
            <EmptyState title="No consent logs" description="Consent records will appear as users accept policies." />
          ) : (
            <DataTable columns={consentColumns} data={consentLogs} />
          )}
        </>
      )}

      <Modal
        open={newPolicyModal}
        onClose={() => { setNewPolicyModal(false); setNewPolicy({ version: '', body: '' }) }}
        title="New Privacy Policy Version"
        size="lg"
        footer={
          <>
            <button onClick={() => setNewPolicyModal(false)} className="btn-ghost" disabled={acting}>Cancel</button>
            <button onClick={handleCreatePolicy} disabled={acting} className="btn-primary">
              {acting ? 'Creating...' : 'Create & Publish'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Version</span>
            <input
              value={newPolicy.version}
              onChange={(e) => setNewPolicy((p) => ({ ...p, version: e.target.value }))}
              placeholder="e.g. 1.1"
              className="input-dark"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Body (HTML)</span>
            <textarea
              value={newPolicy.body}
              onChange={(e) => setNewPolicy((p) => ({ ...p, body: e.target.value }))}
              rows={10}
              placeholder="<p>Privacy policy content...</p>"
              className="input-dark resize-none"
            />
          </label>
        </div>
      </Modal>
    </div>
  )
}
