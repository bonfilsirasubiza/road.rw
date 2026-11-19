import { useEffect, useState } from 'react'
import { ShieldLock, Bell, Shield, Mail, CheckCircle2, Sparkles } from 'lucide-react'
import { useToast } from '../context/ToastContext'

const STORAGE_KEY = 'roadnet_safety_settings_v1'
const DEFAULTS = {
  twoFactorAuth: false,
  emailNotifications: true,
  pushNotifications: false,
  dataEncryption: true,
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULTS
    const parsed = JSON.parse(raw)
    return { ...DEFAULTS, ...(parsed && typeof parsed === 'object' ? parsed : {}) }
  } catch {
    return DEFAULTS
  }
}

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`flex h-6 w-12 items-center rounded-full p-1 transition-colors duration-200 ease-in-out ${checked ? 'bg-rose-600' : 'bg-slate-300'}`}
    >
      <span className={`h-4 w-4 rounded-full bg-white shadow-md transition-transform duration-200 ease-in-out ${checked ? 'translate-x-6' : 'translate-x-0'}`} />
    </button>
  )
}

function SettingCard({ icon: Icon, title, description, checked, onToggle, status }) {
  return (
    <div className="px-cine-card px-cine-card--pad flex h-full flex-col justify-between gap-4" data-px-reveal>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600"><Icon className="h-5 w-5" /></div>
          <Toggle checked={checked} onChange={onToggle} />
        </div>
        <h3 className="text-base font-bold text-slate-900">{title}</h3>
        <p className="text-sm leading-relaxed text-slate-600">{description}</p>
      </div>
      <div className="border-t border-slate-100 pt-3 text-[11px] font-semibold text-slate-500">
        Status: <span className={checked ? 'text-emerald-600' : 'text-slate-500'}>{status}</span>
      </div>
    </div>
  )
}

export default function SafetyCenter() {
  const toast = useToast()
  const [settings, setSettings] = useState(DEFAULTS)
  const [banner, setBanner] = useState('')

  useEffect(() => {
    setSettings(loadSettings())
  }, [])

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)) } catch { /* storage may be unavailable */ }
  }, [settings])

  const toggleSetting = (key, label) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }))
    const msg = `${label} updated successfully.`
    setBanner(msg)
    toast?.success?.(msg)
    window.setTimeout(() => setBanner((curr) => (curr === msg ? '' : curr)), 3000)
  }

  const activeCount = Object.values(settings).filter(Boolean).length

  return (
    <div className="px-cine-page">
      {banner ? (
        <div className="fixed right-6 top-24 z-50 flex items-center gap-2.5 rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{banner}</span>
        </div>
      ) : null}

      <section className="px-cine-card px-cine-card--pad" data-px-reveal>
        <div className="px-cine-head">
          <div>
            <span className="px-cine-badge"><Sparkles size={12} aria-hidden="true" /> Safety controls</span>
            <h1 className="px-cine-title" style={{ marginTop: 10 }}>Safety Center</h1>
            <p className="px-cine-copy">Manage your security settings, two-factor authentication, and account privacy preferences.</p>
          </div>
        </div>
        <div className="px-cine-stat-strip" style={{ marginTop: 16 }}>
          <div className="px-cine-stat"><strong>{activeCount}</strong><span>Active protections</span></div>
          <div className="px-cine-stat"><strong>{Object.keys(settings).length - activeCount}</strong><span>Available to enable</span></div>
        </div>
      </section>

      <div className="px-cine-grid px-cine-grid--wide">
        <SettingCard icon={ShieldLock} title="Two-Factor Authentication" description="Add an extra layer of security to your account. Require a verification code in addition to your password when logging in." checked={settings.twoFactorAuth} onToggle={() => toggleSetting('twoFactorAuth', 'Two-Factor Authentication')} status={settings.twoFactorAuth ? 'Active & Protected' : 'Disabled'} />
        <SettingCard icon={Mail} title="Email Notifications" description="Receive email notifications for new matches, messages, and important account updates." checked={settings.emailNotifications} onToggle={() => toggleSetting('emailNotifications', 'Email Notifications')} status={settings.emailNotifications ? 'Enabled' : 'Disabled'} />
        <SettingCard icon={Bell} title="Push Notifications" description="Receive push notifications for new matches, messages, and important account updates." checked={settings.pushNotifications} onToggle={() => toggleSetting('pushNotifications', 'Push Notifications')} status={settings.pushNotifications ? 'Enabled' : 'Disabled'} />
        <SettingCard icon={Shield} title="Data Encryption" description="Encrypt your personal data and communications for enhanced security across all sessions." checked={settings.dataEncryption} onToggle={() => toggleSetting('dataEncryption', 'Data Encryption')} status={settings.dataEncryption ? 'Active 256-bit' : 'Standard'} />
      </div>
    </div>
  )
}
