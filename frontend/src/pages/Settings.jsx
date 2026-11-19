import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Toggle, LoadingSpinner } from '../components/ui/index.jsx'
import { Loader2, UserRound, ShieldLock, Bell, Shield, Save, CheckCircle2, MapPin } from 'lucide-react'
import { PremiumPageHero, PremiumVisualCollage } from '../components/portal-premium/PremiumUI'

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
      toast.success('Settings updated successfully!')
    } catch {
      toast.error('Failed to save settings. Please try again.')
    } finally {
      if (mountedRef.current) setSaving(false)
    }
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="px-cine-page">
      <PremiumPageHero
        eyebrow="Your account"
        title={<>Make it <em>yours</em>.</>}
        description="A calm place to shape how you appear, what you share and how we keep you informed. Your comfort sets the pace."
        chips={[{ label: 'Private by design', icon: <Shield size={13} />, accent: true }]}
        visual={
          <PremiumVisualCollage
            images={[
              '/assets/images/1516589178581-6cd7833ae3b2.jpg',
              '/assets/images/1522673607200-164d1b6ce486.jpg',
              '/assets/images/1529156069898-49953e39b3ac.jpg',
            ]}
          />
        }
      />

      <div className="px-cine-split">
        <div className="px-cine-section">
          <div className="px-cine-card px-cine-card--pad" data-px-reveal>
            <div className="px-cine-head">
              <div>
                <span className="px-cine-badge"><UserRound size={12} aria-hidden="true" /> Sections</span>
                <h2 className="px-cine-title" style={{ fontSize: 24, marginTop: 10 }}>Account settings</h2>
                <p className="px-cine-copy">Manage your profile, privacy, notifications, and security in one place.</p>
              </div>
            </div>
            <div className="px-cine-tabs" style={{ marginTop: 16 }} role="tablist" aria-label="Settings sections">
              {SECTIONS.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === s.value}
                  onClick={() => setActiveTab(s.value)}
                  className={activeTab === s.value ? 'is-active' : ''}
                >
                  <s.icon className="mr-1.5 inline h-4 w-4 align-[-2px]" aria-hidden="true" />
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {activeTab === 'profile' && (
            <div className="px-cine-card px-cine-card--pad" data-px-reveal>
              <div className="px-cine-head">
                <div>
                  <h3 className="px-cine-title" style={{ fontSize: 22 }}>Profile</h3>
                  <p className="px-cine-copy">Manage your public profile details.</p>
                </div>
              </div>
              <div className="px-cine-form-fields" style={{ marginTop: 16 }}>
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-slate-700">Display name</span>
                  <input
                    type="text"
                    value={form.displayName}
                    onChange={(e) => handleChange('displayName', e.target.value)}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
                  />
                </label>
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-slate-700">Username</span>
                  <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 truncate">{user?.username}</span>
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-slate-700">Email</span>
                  <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 truncate">{user?.email}</span>
                </div>
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-slate-700">Location</span>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => handleChange('location', e.target.value)}
                    placeholder="City, Country"
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2 sm:col-span-2">
                  <span className="text-sm font-medium text-slate-700">Bio</span>
                  <textarea
                    value={form.bio}
                    onChange={(e) => handleChange('bio', e.target.value)}
                    rows={4}
                    placeholder="Tell us a little about yourself..."
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-brand-600 hover:bg-brand-50 transition"
              >
                <MapPin className="h-4 w-4" /> View public profile
              </button>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="px-cine-card px-cine-card--pad" data-px-reveal>
              <div className="px-cine-head">
                <div>
                  <h3 className="px-cine-title" style={{ fontSize: 22 }}>Privacy & Visibility</h3>
                  <p className="px-cine-copy">Control who can see your profile and activity.</p>
                </div>
              </div>
              <div className="space-y-4" style={{ marginTop: 16 }}>
                <Toggle label="Hide my photo from discovery" value={form.phoneHidden} onChange={(v) => handleChange('phoneHidden', v)} disabled={saving} />
                <Toggle label="Show my online status to others" value={form.onlineStatusVisible} onChange={(v) => setForm((f) => ({ ...f, onlineStatusVisible: v }))} disabled={saving} />
                <Toggle label="Show passport location to members" value={form.passportVisible} onChange={(v) => setForm((f) => ({ ...f, passportVisible: v }))} disabled={saving} />
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="px-cine-card px-cine-card--pad" data-px-reveal>
              <div className="px-cine-head">
                <div>
                  <h3 className="px-cine-title" style={{ fontSize: 22 }}>Notifications</h3>
                  <p className="px-cine-copy">Manage how we keep you informed.</p>
                </div>
              </div>
              <div className="space-y-4" style={{ marginTop: 16 }}>
                <Toggle label="Email me on new message" value={form.emailOnNewMessage} onChange={(v) => handleChange('emailOnNewMessage', v)} disabled={saving} />
                <Toggle label="Push notifications for likes & messages" value={form.pushNotifications} onChange={(v) => handleChange('pushNotifications', v)} disabled={saving} />
                <Toggle label="Send me marketing & offers" value={form.marketingEmails} onChange={(v) => handleChange('marketingEmails', v)} disabled={saving} />
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="px-cine-card px-cine-card--pad" data-px-reveal>
              <div className="px-cine-head">
                <div>
                  <h3 className="px-cine-title" style={{ fontSize: 22 }}>Security & Authentication</h3>
                  <p className="px-cine-copy">Manage your password and active sessions.</p>
                </div>
              </div>
              <div className="space-y-4" style={{ marginTop: 16 }}>
                <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white/70 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">Password</p>
                    <p className="text-xs text-slate-500">Change your account password</p>
                  </div>
                  <button type="button" onClick={() => navigate('/change-password')} className="text-sm font-medium text-brand-600 hover:text-brand-700 transition-colors">
                    Change password
                  </button>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white/70 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">Active sessions</p>
                    <p className="text-xs text-slate-500">Current session • Just now</p>
                  </div>
                  <button type="button" onClick={() => navigate('/')} className="text-sm font-medium text-brand-600 hover:text-brand-700 transition-colors">
                    Sign out of all devices
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <aside className="px-cine-section">
          <div className="px-cine-card px-cine-card--pad" data-px-reveal style={{ position: 'sticky', top: 12 }}>
            <span className="px-cine-badge"><Shield size={12} aria-hidden="true" /> Status</span>
            <div className="px-cine-stat-strip" style={{ marginTop: 14 }}>
              <div className="px-cine-stat"><strong>{SECTIONS.findIndex((s) => s.value === activeTab) + 1}/4</strong><span>Section</span></div>
              <div className="px-cine-stat"><strong>{hasChanges ? '1' : '0'}</strong><span>Unsaved</span></div>
            </div>
            <p className="px-cine-copy" style={{ marginTop: 14 }}>
              {hasChanges ? 'You have unsaved changes.' : 'All changes saved.'}
            </p>
            <button
              type="button"
              onClick={saveSettings}
              disabled={!hasChanges || saving}
              className="px-btn px-btn--red w-full justify-center"
              style={{ marginTop: 14 }}
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : hasChanges ? (
                <>
                  <Save className="h-4 w-4" />
                  <span>Save Changes</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>All changes saved</span>
                </>
              )}
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
