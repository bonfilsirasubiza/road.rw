import { useEffect, useState } from 'react'
import {
  Settings2,
  ShieldAlert,
  Mail,
  CreditCard,
  Bell,
  Plug,
  Save,
  RefreshCw,
  Server,
  ShieldCheck,
  Activity,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle
} from 'lucide-react'
import {
  getSecuritySettings,
  updateSecuritySettings,
  getSecurityEventLog,
  listIntegrations,
  createIntegration,
  deleteIntegration,
  listFeatureFlags,
  updateFeatureFlag,
  getAgeGate,
  updateAgeGate,
  getSystemSummary
} from '../../api/admin'
import { useToast } from '../../context/ToastContext'
import Skeleton from '../../components/Skeleton'
import Modal from '../../components/Modal'
import ConfirmModal from '../../components/ConfirmModal'
import { titleCase, formatDateTime } from '../../lib/format'

const SUBNAV = [
  { key: 'general', label: 'General Settings', icon: Settings2 },
  { key: 'moderation', label: 'Moderation Rules', icon: ShieldAlert },
  { key: 'email', label: 'Email Templates', icon: Mail },
  { key: 'payment', label: 'Payment Settings', icon: CreditCard },
  { key: 'notifications', label: 'Notification Settings', icon: Bell },
  { key: 'integrations', label: 'Integrations', icon: Plug }
]

export default function SystemSettings() {
  const toast = useToast()

  const [subNav, setSubNav] = useState('general')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // General
  const [general, setGeneral] = useState({
    siteName: 'ROAD.rw',
    supportEmail: 'support@road.rw',
    defaultCountry: 'Multi-region',
    timezone: 'UTC'
  })

  // Security settings
  const [security, setSecurity] = useState({})
  const [ageGate, setAgeGate] = useState({ minAge: 18, enabled: false })

  // Integrations
  const [integrations, setIntegrations] = useState([])
  const [integrationModal, setIntegrationModal] = useState(false)
  const [integrationForm, setIntegrationForm] = useState({ provider: '', encryptedConfig: '', active: true })
  const [integrationSaving, setIntegrationSaving] = useState(false)
  const [deleteIntegrationTarget, setDeleteIntegrationTarget] = useState(null)

  // Feature flags
  const [flags, setFlags] = useState([])

  // Security events
  const [events, setEvents] = useState({ content: [], totalElements: 0 })

  // System summary
  const [summary, setSummary] = useState(null)

  const loadAll = async () => {
    setLoading(true)
    try {
      const [sec, age, ints, fl, ev, sys] = await Promise.all([
        getSecuritySettings(),
        getAgeGate(),
        listIntegrations(),
        listFeatureFlags(),
        getSecurityEventLog({ page: 0, size: 20 }),
        getSystemSummary()
      ])
      setSecurity(sec.data || {})
      setAgeGate({ minAge: Number(age.data.minAge) || 18, enabled: Boolean(age.data.enabled) })
      setIntegrations(ints.data || [])
      setFlags(fl.data || [])
      setEvents(ev.data || { content: [], totalElements: 0 })
      setSummary(sys.data || null)
    } catch {
      toast.error('Failed to load system settings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      await updateSecuritySettings({
        LOGIN_RATE_LIMIT: security.LOGIN_RATE_LIMIT,
        INTRO_RATE_LIMIT: security.INTRO_RATE_LIMIT,
        API_RATE_LIMIT: security.API_RATE_LIMIT,
        UPLOAD_MAX_SIZE_MB: security.UPLOAD_MAX_SIZE_MB,
        ALLOWED_FILE_TYPES: security.ALLOWED_FILE_TYPES,
        AGE_GATE_MIN_AGE: String(ageGate.enabled ? ageGate.minAge : 0)
      })
      await updateAgeGate({ minAge: ageGate.enabled ? ageGate.minAge : 0 })
      toast.success('Settings saved')
      loadAll()
    } catch {
      toast.error('Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  const submitIntegration = async () => {
    if (!integrationForm.provider.trim()) {
      toast.error('Provider is required')
      return
    }
    setIntegrationSaving(true)
    try {
      await createIntegration(integrationForm)
      toast.success('Integration saved')
      setIntegrationModal(false)
      setIntegrationForm({ provider: '', encryptedConfig: '', active: true })
      const r = await listIntegrations()
      setIntegrations(r.data || [])
    } catch {
      toast.error('Failed to save integration')
    } finally {
      setIntegrationSaving(false)
    }
  }

  const confirmDeleteIntegration = async () => {
    try {
      await deleteIntegration(deleteIntegrationTarget.id)
      toast.success('Integration removed')
      setDeleteIntegrationTarget(null)
      const r = await listIntegrations()
      setIntegrations(r.data || [])
    } catch {
      toast.error('Failed to remove integration')
    }
  }

  const toggleFlag = async (flag) => {
    try {
      await updateFeatureFlag(flag.id, { enabled: !flag.enabled, description: flag.description })
      setFlags((prev) => prev.map((f) => f.id === flag.id ? { ...f, enabled: !flag.enabled } : f))
      toast.success(`${flag.key} ${!flag.enabled ? 'enabled' : 'disabled'}`)
    } catch {
      toast.error('Failed to update flag')
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 rounded bg-ink-600 animate-pulse" />
        <div className="card p-1.5 flex gap-1"><div className="h-9 w-32 rounded bg-ink-600 animate-pulse" /></div>
        <Skeleton rows={6} cols={4} />
      </div>
    )
  }

  const updateSec = (key, value) => setSecurity((prev) => ({ ...prev, [key]: value }))

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">System &amp; Settings</h2>
          <p className="mt-0.5 text-sm text-slate-600">Portal configuration, security, and integrations</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={loadAll} className="btn-ghost">
            <RefreshCw size={15} /> Refresh
          </button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">
            <Save size={15} /> {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Sub-nav */}
      <div className="card p-1.5 flex flex-wrap gap-1">
        {SUBNAV.map((t) => (
          <button
            key={t.key}
            onClick={() => setSubNav(t.key)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              subNav === t.key ? 'border-b-2 border-primary text-slate-600' : 'border-b-2 border-transparent text-slate-600 hover:text-slate-900 hover:bg-ink-600'
            }`}
          >
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Main panel */}
        <div className="lg:col-span-2 space-y-4">
          {subNav === 'general' && (
            <GeneralSettings general={general} setGeneral={setGeneral} security={security} updateSec={updateSec} ageGate={ageGate} setAgeGate={setAgeGate} />
          )}
          {subNav === 'moderation' && <ModerationRules security={security} updateSec={updateSec} />}
          {subNav === 'email' && <EmailTemplates />}
          {subNav === 'payment' && <PaymentSettings />}
          {subNav === 'notifications' && <NotificationSettings />}
          {subNav === 'integrations' && (
            <IntegrationsTab
              integrations={integrations}
              onAdd={() => setIntegrationModal(true)}
              onDelete={setDeleteIntegrationTarget}
            />
          )}

          {/* Feature flags */}
          {(subNav === 'general' || subNav === 'moderation') && (
            <FeatureFlagsPanel flags={flags} onToggle={toggleFlag} />
          )}
        </div>

        {/* Right panel */}
        <div className="space-y-4">
          <SystemStatusCard summary={summary} />
          {subNav === 'integrations' ? (
            <FeatureFlagsPanel flags={flags} onToggle={toggleFlag} compact />
          ) : (
            <SecurityEventsPanel events={events} />
          )}
        </div>
      </div>

      {/* Add integration modal */}
      <Modal
        open={integrationModal}
        onClose={integrationSaving ? undefined : () => setIntegrationModal(false)}
        title="Add Integration"
        description="Configure an external provider connection (credentials are masked)"
        size="md"
        footer={
          <>
            <button onClick={() => setIntegrationModal(false)} disabled={integrationSaving} className="btn-ghost">Cancel</button>
            <button onClick={submitIntegration} disabled={integrationSaving} className="btn-primary">
              {integrationSaving ? 'Working…' : 'Save integration'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Provider</span>
            <input
              value={integrationForm.provider}
              onChange={(e) => setIntegrationForm((f) => ({ ...f, provider: e.target.value }))}
              placeholder="Stripe, SendGrid, Twilio…"
              className="input-dark"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Encrypted config</span>
            <input
              value={integrationForm.encryptedConfig}
              onChange={(e) => setIntegrationForm((f) => ({ ...f, encryptedConfig: e.target.value }))}
              placeholder="Encrypted secret / API key"
              className="input-dark font-mono"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={integrationForm.active}
              onChange={(e) => setIntegrationForm((f) => ({ ...f, active: e.target.checked }))}
              className="h-4 w-4 rounded border-line bg-ink accent-accent"
            />
            Active
          </label>
        </div>
      </Modal>

      <ConfirmModal
        open={!!deleteIntegrationTarget}
        onClose={() => setDeleteIntegrationTarget(null)}
        onConfirm={confirmDeleteIntegration}
        danger
        title="Remove integration"
        description={`Remove ${deleteIntegrationTarget?.provider || ''}? Connected services will stop working.`}
        confirmLabel="Remove"
      />
    </div>
  )
}

// ---------------------------------------------------------------------
// General settings
// ---------------------------------------------------------------------
function GeneralSettings({ general, setGeneral, security, updateSec, ageGate, setAgeGate }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">General Settings</h3>
          <p className="text-xs text-slate-500">Portal identity and defaults</p>
        </div>
      </div>
      <div className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Site Name</span>
            <input value={general.siteName} onChange={(e) => setGeneral((g) => ({ ...g, siteName: e.target.value }))} className="input-dark" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Support Email</span>
            <input value={general.supportEmail} onChange={(e) => setGeneral((g) => ({ ...g, supportEmail: e.target.value }))} className="input-dark" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Default Country</span>
            <input value={general.defaultCountry} onChange={(e) => setGeneral((g) => ({ ...g, defaultCountry: e.target.value }))} className="input-dark" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Platform Time Zone</span>
            <select value={general.timezone} onChange={(e) => setGeneral((g) => ({ ...g, timezone: e.target.value }))} className="input-dark">
              <option>UTC</option>
              <option>Africa/Kigali</option>
              <option>Africa/Lagos</option>
              <option>Africa/Nairobi</option>
              <option>Europe/London</option>
              <option>America/New_York</option>
            </select>
          </label>
        </div>

        {/* Rate limits */}
        <div className="border-t border-line pt-4">
          <p className="mb-3 text-xs font-medium text-slate-600">Rate Limits</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              ['LOGIN_RATE_LIMIT', 'Login attempts / min'],
              ['INTRO_RATE_LIMIT', 'Intros / day'],
              ['API_RATE_LIMIT', 'API requests / min']
            ].map(([key, label]) => (
              <label key={key} className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-600">{label}</span>
                <input
                  type="number"
                  value={security[key] || ''}
                  onChange={(e) => updateSec(key, e.target.value)}
                  className="input-dark"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Upload policy */}
        <div className="border-t border-line pt-4">
          <p className="mb-3 text-xs font-medium text-slate-600">Upload Policy</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Max upload size (MB)</span>
              <input
                type="number"
                value={security.UPLOAD_MAX_SIZE_MB || ''}
                onChange={(e) => updateSec('UPLOAD_MAX_SIZE_MB', e.target.value)}
                className="input-dark"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Allowed file types</span>
              <input
                value={security.ALLOWED_FILE_TYPES || ''}
                onChange={(e) => updateSec('ALLOWED_FILE_TYPES', e.target.value)}
                placeholder="jpg,png,webp"
                className="input-dark"
              />
            </label>
          </div>
        </div>

        {/* Age gate */}
        <div className="border-t border-line pt-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-900">Age Gate</p>
              <p className="text-xs text-slate-500">Minimum age required to register</p>
            </div>
            <button
              onClick={() => setAgeGate((a) => ({ ...a, enabled: !a.enabled }))}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${ageGate.enabled ? 'bg-accent' : 'bg-ink-600 border border-line'}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${ageGate.enabled ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>
          {ageGate.enabled && (
            <div className="mt-3 max-w-[220px]">
              <select
                value={ageGate.minAge}
                onChange={(e) => setAgeGate((a) => ({ ...a, minAge: Number(e.target.value) }))}
                disabled={!ageGate.enabled}
                className="input-dark"
              >
                {[16, 17, 18, 19, 20, 21].map((n) => <option key={n} value={n}>{n} years</option>)}
              </select>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------
// Moderation rules (placeholder + rate limit mirror)
// ---------------------------------------------------------------------
function ModerationRules({ security, updateSec }) {
  return (
    <div className="card">
      <div className="card-header">
        <h3 className="text-sm font-semibold text-slate-900">Moderation Rules</h3>
      </div>
      <div className="p-5 space-y-4">
        <p className="text-sm text-slate-600">
          Configure automated and manual moderation policies. Account-level rules live in the Safety Center.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Reports before auto-suspend</span>
            <input type="number" defaultValue={3} className="input-dark" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Auto-flag keywords</span>
            <input defaultValue="scam, fraud, nsfw" className="input-dark" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Review queue threshold</span>
            <input type="number" defaultValue={10} className="input-dark" />
          </label>
        </div>
        <div className="rounded-xl border border-line bg-ink-800/40 p-4 text-xs text-slate-600">
          <span className="font-medium text-accent">Note:</span> Full rule engine populates once the Safety module is fully merged. Rate-limit fields below sync with General Settings.
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Intro rate limit / day</span>
            <input type="number" value={security.INTRO_RATE_LIMIT || ''} onChange={(e) => updateSec('INTRO_RATE_LIMIT', e.target.value)} className="input-dark" />
          </label>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------
// Email templates (placeholder)
// ---------------------------------------------------------------------
function EmailTemplates() {
  const templates = [
    { key: 'welcome', label: 'Welcome Email', status: 'active' },
    { key: 'verification', label: 'Email Verification', status: 'active' },
    { key: 'introduction', label: 'New Introduction', status: 'active' },
    { key: 'subscription_renewal', label: 'Subscription Renewal', status: 'active' },
    { key: 'safety_action', label: 'Safety Action Notice', status: 'draft' }
  ]
  return (
    <div className="card">
      <div className="card-header">
        <h3 className="text-sm font-semibold text-slate-900">Email Templates</h3>
      </div>
      <div className="divide-y divide-line">
        {templates.map((t) => (
          <div key={t.key} className="flex items-center justify-between px-5 py-3.5 text-sm">
            <div>
              <p className="font-medium text-slate-900">{t.label}</p>
              <p className="text-xs text-slate-500 font-mono">{t.key}</p>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-xs ${
              t.status === 'active' ? 'bg-success/10 text-success border border-success/30' : 'bg-warning/10 text-warning border border-warning/30'
            }`}>
              {titleCase(t.status)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------
// Payment settings (placeholder)
// ---------------------------------------------------------------------
function PaymentSettings() {
  const methods = [
    { name: 'Card', enabled: true, gateway: 'Stripe' },
    { name: 'Mobile Money', enabled: true, gateway: 'VideoPay' },
    { name: 'Bank Transfer', enabled: false, gateway: '—' }
  ]
  return (
    <div className="card">
      <div className="card-header">
        <h3 className="text-sm font-semibold text-slate-900">Payment Settings</h3>
      </div>
      <div className="p-5 space-y-3">
        {methods.map((m) => (
          <div key={m.name} className="flex items-center justify-between rounded-xl border border-line px-4 py-3">
            <div>
              <p className="text-sm font-medium text-slate-900 flex items-center gap-2"><CreditCard size={15} className="text-accent" /> {m.name}</p>
              <p className="text-xs text-slate-500">Gateway: {m.gateway}</p>
            </div>
            <button
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${m.enabled ? 'bg-accent' : 'bg-ink-600 border border-line'}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${m.enabled ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------
// Notification settings (placeholder)
// ---------------------------------------------------------------------
function NotificationSettings() {
  const channels = ['In-App', 'Email', 'Push', 'SMS']
  const events = ['Introduction Received', 'Connection Accepted', 'New Match', 'Subscription Renewal', 'Safety Alert']
  return (
    <div className="card">
      <div className="card-header">
        <h3 className="text-sm font-semibold text-slate-900">Notification Settings</h3>
      </div>
      <div className="overflow-x-auto p-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="px-3 py-3 font-medium">Event</th>
              {channels.map((c) => <th key={c} className="px-3 py-3 text-center font-medium">{c}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {events.map((e) => (
              <tr key={e} className="hover:bg-ink-800/40">
                <td className="px-3 py-3 text-slate-700">{e}</td>
                {channels.map((c) => (
                  <td key={c} className="px-3 py-3 text-center">
                    <input type="checkbox" defaultChecked={c !== 'SMS'} className="h-4 w-4 rounded border-line bg-ink accent-accent" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------
// Integrations tab
// ---------------------------------------------------------------------
function IntegrationsTab({ integrations, onAdd, onDelete }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Integrations</h3>
          <p className="text-xs text-slate-500">External provider connections · credentials masked</p>
        </div>
        <button onClick={onAdd} className="btn-primary text-xs px-3 py-2">
          <Plus size={14} /> Add
        </button>
      </div>
      {integrations.length === 0 ? (
        <div className="p-12 text-center">
          <p className="text-base text-slate-900">No integrations yet</p>
          <p className="mt-1 text-sm text-slate-600">Connect external providers to extend the platform.</p>
        </div>
      ) : (
        <div className="divide-y divide-line">
          {integrations.map((i) => (
            <div key={i.id} className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-brand-gradient-soft border border-line flex items-center justify-center text-accent">
                  <Plug size={16} />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900 flex items-center gap-2">
                    {i.provider}
                    {i.active ? (
                      <span className="inline-flex items-center gap-1 text-xs text-success"><CheckCircle2 size={12} /> Active</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500"><XCircle size={12} /> Inactive</span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500 font-mono">{i.encryptedConfig}</p>
                </div>
              </div>
              <button onClick={() => onDelete(i)} className="rounded-lg p-2 text-slate-500 hover:text-danger hover:bg-danger/10 transition" aria-label="Remove">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------
// Feature flags panel
// ---------------------------------------------------------------------
function FeatureFlagsPanel({ flags, onToggle, compact }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Feature Flags</h3>
          <p className="text-xs text-slate-500">Toggle platform features</p>
        </div>
        <span className="text-xs text-slate-500">{flags.filter((f) => f.enabled).length} enabled</span>
      </div>
      <div className={compact ? 'divide-y divide-line' : 'p-2 divide-y divide-line'}>
        {flags.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No feature flags configured.</div>
        ) : (
          flags.map((f) => (
            <div key={f.id} className="flex items-center justify-between gap-3 px-3 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 font-mono">{f.key}</p>
                <p className="text-xs text-slate-500 truncate">{f.description}</p>
              </div>
              <button
                onClick={() => onToggle(f)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${f.enabled ? 'bg-accent' : 'bg-ink-600 border border-line'}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${f.enabled ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------
// System status card
// ---------------------------------------------------------------------
function SystemStatusCard({ summary }) {
  return (
    <div className="card">
      <div className="card-header">
        <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2"><Server size={15} className="text-accent" /> System Status</h3>
      </div>
      <div className="p-5 space-y-4">
        <div className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-4 py-3">
          <div className="h-2.5 w-2.5 rounded-full bg-success animate-pulse" />
          <span className="text-sm font-medium text-success">{summary?.status || 'All Systems Operational'}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl border border-line p-3">
            <p className="text-xs text-slate-500">System Version</p>
            <p className="mt-1 font-medium text-slate-900">{summary?.systemVersion || '—'}</p>
          </div>
          <div className="rounded-xl border border-line p-3">
            <p className="text-xs text-slate-500">Active Admins</p>
            <p className="mt-1 font-medium text-slate-900">{summary?.activeAdmins ?? 0}</p>
          </div>
          <div className="rounded-xl border border-line p-3 col-span-2">
            <p className="text-xs text-slate-500">Last Backup</p>
            <p className="mt-1 font-medium text-slate-900">{summary?.lastBackup || 'Not yet configured'}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------
// Security events panel
// ---------------------------------------------------------------------
function SecurityEventsPanel({ events }) {
  const items = events.content || []
  return (
    <div className="card">
      <div className="card-header">
        <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2"><Activity size={15} className="text-accent" /> Security Events</h3>
      </div>
      <div className="divide-y divide-line max-h-[420px] overflow-y-auto admin-scroll">
        {items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No security events recorded.</div>
        ) : (
          items.map((e) => (
            <div key={e.id} className="px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${
                  e.type === 'FAILED_LOGIN' ? 'bg-danger/10 text-danger border border-danger/30'
                    : e.type === 'SUSPICIOUS_IP' ? 'bg-warning/10 text-warning border border-warning/30'
                    : 'bg-info/10 text-info border border-info/30'
                }`}>
                  <ShieldCheck size={11} /> {e.type}
                </span>
                <span className="text-xs text-slate-500 whitespace-nowrap">{formatDateTime(e.createdAt)}</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600 leading-snug">{e.details}</p>
              <p className="mt-1 text-[11px] text-slate-600 font-mono">{e.ipAddress || ''}</p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
