import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Card, { Toggle, LoadingSpinner, PageShell } from '../components/ui/index.jsx'
import { Loader2, UserRound, ShieldLock, Bell, Shield, Save, CheckCircle2, MapPin } from 'lucide-react'

const MOCK_SETTINGS = {
  displayName: '',
  email: '',
  bio: '',
  location: '',
  phoneHidden: false,
  profileDiscovery: true,
  onlineStatus: true,
  passportPermissions: true,
  emailNotifications: true,
  pushNotifications: true,
  marketingAlerts: false,
  theme: 'light',
  language: 'en',
  password: '',
}

const SECTIONS = [
  { value: 'profile', label: 'Profile', icon: UserRound },
  { value: 'privacy', label: 'Privacy & Visibility', icon: ShieldLock },
  { value: 'notifications', label: 'Notifications', icon: Bell },
  { value: 'security', label: 'Security & Authentication', icon: Shield },
]

export default function Settings() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [settings, setSettings] = useState(null)
  const [activeTab, setActiveTab] = useState('profile')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const [form, setForm] = useState(MOCK_SETTINGS)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const r = await api.get('/settings')
        if (!mounted) return
        setSettings(r.data ?? {})
        setForm((prev) => ({ ...prev, ...r.data }))
      } catch {
        if (!mounted) return
        setSettings({ ...MOCK_SETTINGS, loadedFromCache: true })
        setForm({ ...MOCK_SETTINGS })
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    })()
    return () => { mounted = false }
  }, [])

  const hasChanges = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(settings ?? MOCK_SETTINGS),
    [form, settings],
  )

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const saveSettings = async () => {
    setSaving(true)
    try {
      const payload = { ...form }
      delete payload.loadedFromCache
      await api.patch('/settings', payload)
      if (!mountedRef.current) return
      setSettings({ ...form })
      setSaving(false)
      toast.success('Settings updated successfully!')
    } catch {
      setSaving(false)
      toast.error('Failed to save settings. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingSpinner />

  return (
    <PageShell title="Settings" description="Manage your account, privacy, notifications and appearance.">
      {/* Section navigation */}
      <div className="flex flex-wrap gap-2 mb-8 border-b border-slate-200 pb-4">
        {SECTIONS.map((s) => (
          <button
            key={s.value}
            type="button"
            onClick={() => setActiveTab(s.value)}
            className={`px-4 py-2 text-sm font-medium rounded-lg border-b-2 transition-colors ${
              activeTab === s.value
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            <s.icon className={`h-4 w-4 ${activeTab === s.value ? 'text-brand-700' : 'text-slate-500'}`} />
            {s.label}
          </button>
        ))}
      </div>

      {activeTab === 'profile' && (
        <Card className="mb-6 p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h3 className="text-lg font-semibold text-slate-900">Profile</h3>
              <p className="text-xs text-slate-500">Manage your public profile details.</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <label className="flex items-center justify-between w-full cursor-pointer py-2">
                <span className="text-sm font-medium text-slate-700">Display name</span>
                <input
                  type="text"
                  value={form.displayName}
                  onChange={(e) => handleChange('displayName', e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
                />
              </label>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Username</span>
              <span className="text-sm font-medium text-slate-900 truncate">{user?.username}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Email</span>
              <span className="text-sm font-medium text-slate-900 truncate">{user?.email}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Location</span>
              <input
                type="text"
                value={form.location}
                onChange={(e) => handleChange('location', e.target.value)}
                placeholder="City, Country"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Bio</span>
              <textarea
                value={form.bio}
                onChange={(e) => handleChange('bio', e.target.value)}
                rows={3}
                placeholder="Tell us a little about yourself..."
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/profile/edit')}
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-brand-600 hover:bg-brand-50 transition"
          >
            <MapPin className="h-4 w-4" /> View public profile
          </button>
        </Card>
      )}

      {activeTab === 'privacy' && (
        <Card className="mb-6 p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h3 className="text-lg font-semibold text-slate-900">Privacy & Visibility</h3>
              <p className="text-xs text-slate-500">Control who can see your profile and activity.</p>
            </div>
          </div>
          <div className="space-y-4">
            <Toggle label="Hide my photo from discovery" value={form.phoneHidden} onChange={(v) => handleChange('phoneHidden', v)} disabled={saving} />
            <Toggle label="Show my online status to others" value={form.onlineStatusVisible} onChange={(v) => setForm((f) => ({ ...f, onlineStatusVisible: v }))} disabled={saving} />
            <Toggle label="Show passport location to members" value={form.passportVisible} onChange={(v) => setForm((f) => ({ ...f, passportVisible: v }))} disabled={saving} />
          </div>
        </Card>
      )}

      {activeTab === 'notifications' && (
        <Card className="mb-6 p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h3 className="text-lg font-semibold text-slate-900">Notifications</h3>
              <p className="text-xs text-slate-500">Manage how we keep you informed.</p>
            </div>
          </div>
          <div className="space-y-4">
            <Toggle label="Email me on new message" value={form.emailOnNewMessage} onChange={(v) => handleChange('emailOnNewMessage', v)} disabled={saving} />
            <Toggle label="Push notifications for likes & messages" value={form.pushNotifications} onChange={(v) => handleChange('pushNotifications', v)} disabled={saving} />
            <Toggle label="Send me marketing & offers" value={form.marketingEmails} onChange={(v) => handleChange('marketingEmails', v)} disabled={saving} />
          </div>
        </Card>
      )}

      {activeTab === 'security' && (
        <Card className="mb-6 p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h3 className="text-lg font-semibold text-slate-900">Security & Authentication</h3>
              <p className="text-xs text-slate-500">Manage your password and active sessions.</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900">Password</p>
                <p className="text-xs text-slate-500">Change your account password</p>
              </div>
              <button type="button" onClick={() => navigate('/profile/edit')} className="text-sm font-medium text-brand-600 hover:text-brand-700 transition-colors">
                Change password
              </button>
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900">Active sessions</p>
                <p className="text-xs text-slate-500">Current session · Just now</p>
              </div>
              <button type="button" onClick={() => navigate('/')} className="text-sm font-medium text-brand-600 hover:text-brand-700 transition-colors">
                Sign out of all devices
              </button>
            </div>
          </div>
        </Card>
      )}

      {/* Sticky save bar */}
      <div className="fixed inset-x-0 bottom-0 z-50 pt-4 pb-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="rounded-2xl bg-white shadow-lg ring-1 ring-slate-200 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                {hasChanges ? 'Unsaved changes' : 'All changes saved'}
              </span>
              <button
                type="button"
                onClick={saveSettings}
                disabled={!hasChanges || saving}
                className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium transition-colors ${
                  saving
                    ? 'bg-slate-400 text-white cursor-not-allowed'
                    : hasChanges
                    ? 'bg-brand-600 text-white hover:bg-brand-700'
                    : 'bg-slate-100 text-slate-600 cursor-not-allowed'
                }`}
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="ml-2">Saving...</span>
                  </>
                ) : hasChanges ? (
                  <>
                    <Save className="h-4 w-4" />
                    <span className="ml-2">Save Changes</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span className="ml-2 text-emerald-600">All changes saved</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  )
}