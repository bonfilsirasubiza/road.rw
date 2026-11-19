import { useEffect, useState } from 'react'
import { organizationApi } from '../../api/organization'
import { SERVICE_CATEGORIES } from '../../constants/categories'
import { useProviderTheme, ErrorBar, NoticeBar } from '../../components/provider/ProviderUI'
import CountrySelect from '../../components/CountrySelect'
import { Save, Upload, BadgeCheck } from 'lucide-react'

const AJ_TOKENS = {
  '--aj-red': '#d80f45',
  '--aj-red-deep': '#b8002f',
  '--aj-red-soft': '#fff1f5',
  '--aj-ink': '#111111',
  '--aj-muted': '#66615f',
}

const EMPTY = {
  businessName: '',
  businessType: 'AGENCY',
  countryOfRegistration: '',
  description: '',
  logoUrl: '',
  languagesSupported: '',
  categoriesOffered: []
}

const STATUS_TONE = {
  ACTIVE: { tone: 'green', label: 'ACTIVE' },
  APPROVED: { tone: 'green', label: 'APPROVED' },
  PENDING_ADMIN_REVIEW: { tone: 'amber', label: 'PENDING ADMIN REVIEW' },
  PENDING: { tone: 'amber', label: 'PENDING' },
  SUSPENDED: { tone: 'red', label: 'SUSPENDED' },
  REJECTED: { tone: 'red', label: 'REJECTED' },
  NONE: { tone: 'neutral', label: 'NONE' }
}

export default function OrganizationOnboarding() {
  const [form, setForm] = useState(EMPTY)
  const [profile, setProfile] = useState(null)
  const [verification, setVerification] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const t = useProviderTheme()

  useEffect(() => {
    organizationApi
      .getProfile()
      .then(({ data }) => {
        setProfile(data)
        setForm({
          businessName: data.businessName || '',
          businessType: data.businessType || 'AGENCY',
          countryOfRegistration: data.countryOfRegistration || '',
          description: data.description || '',
          logoUrl: data.logoUrl || '',
          languagesSupported: (data.languagesSupported || []).join(', '),
          categoriesOffered: data.categoriesOffered || []
        })
      })
      .catch((err) => {
        if (err.response?.status !== 404) setError(err.response?.data?.message || 'Failed to load profile')
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    organizationApi.verificationStatus().then(({ data }) => setVerification(data)).catch(() => {})
  }, [])

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const toggleCategory = (category) => {
    const has = form.categoriesOffered.includes(category)
    setForm({
      ...form,
      categoriesOffered: has
        ? form.categoriesOffered.filter((c) => c !== category)
        : [...form.categoriesOffered, category]
    })
  }

  const saveProfile = async () => {
    setBusy(true); setError(null); setNotice(null)
    if (form.categoriesOffered.length === 0) {
      setError('Select at least one category.')
      setBusy(false)
      return
    }
    try {
      const payload = {
        ...form,
        languagesSupported: form.languagesSupported.split(',').map((s) => s.trim()).filter(Boolean)
      }
      const { data } = profile ? await organizationApi.updateProfile(payload) : await organizationApi.onboard(payload)
      setProfile(data)
      setNotice('Organization profile saved.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save profile')
    } finally {
      setBusy(false)
    }
  }

  const submitVerification = async () => {
    setBusy(true); setError(null); setNotice(null)
    try {
      const { data } = await organizationApi.submitVerification({
        businessDocUrl: 'organization/registration-doc-' + Date.now(),
        ownerIdDocUrl: 'organization/owner-id-doc-' + Date.now(),
        taxIdentifier: 'TAX-' + Date.now()
      })
      setVerification(data)
      setNotice('Verification submitted — pending review.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit verification')
    } finally {
      setBusy(false)
    }
  }

  if (loading)
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
        <p className={t.sub}>Loading profile...</p>
      </div>
    )

  return (
    <div className="aj-onboarding-card mx-auto max-w-2xl !gap-5" style={AJ_TOKENS}>
      <div className="aj-onboarding-hero">
        <h1 className={`aj-title text-2xl font-extrabold tracking-tight ${t.text}`}>Organization Profile</h1>
        <p className={`aj-subtitle !mt-1 text-sm ${t.sub}`}>Set up your agency profile and verification.</p>
        <div className="aj-onboarding-progress mt-4" aria-hidden="true">
          <span className={profile ? 'on' : ''} />
          <span className={verification?.status && verification.status !== 'NONE' ? 'on' : ''} />
          <span className={profile && ['ACTIVE', 'APPROVED'].includes(verification?.status) ? 'on' : ''} />
        </div>
      </div>

      {profile && (
        <div className={`flex items-center justify-between rounded-xl px-4 py-3 ${t.card}`}>
          <div>
            <div className={`text-sm font-medium ${t.text}`}>{profile.businessName}</div>
            <div className={`text-xs ${t.sub}`}>
              {profile.managedProfileCount} managed profile(s) · {profile.countryOfRegistration}
            </div>
          </div>
          <Badge status={profile.status} />
        </div>
      )}

      <ErrorBar message={error} />
      <NoticeBar message={notice} />

      <div className={`rounded-3xl p-6 ${t.card} space-y-3`}>
        <input name="businessName" value={form.businessName} onChange={update} placeholder="Business name" className={t.input} />
        <div className="grid grid-cols-2 gap-2">
          <input name="businessType" value={form.businessType} onChange={update} placeholder="Business type" className={t.input} />
          <CountrySelect value={form.countryOfRegistration} onChange={(v) => update({ target: { name: 'countryOfRegistration', value: v } })} />
        </div>
        <input name="logoUrl" value={form.logoUrl} onChange={update} placeholder="Logo URL (optional)" className={t.input} />
        <textarea name="description" value={form.description} onChange={update} rows="3" placeholder="Description" className={t.input} />
        <input name="languagesSupported" value={form.languagesSupported} onChange={update} placeholder="Languages (comma separated)" className={t.input} />

        <div>
          <label className={`mb-1 block text-sm ${t.sub}`}>Org-wide default categories (fixed set)</label>
          <div className="grid gap-2">
            {SERVICE_CATEGORIES.map((c) => (
              <label
                key={c.value}
                className={`flex items-center justify-between rounded-xl border px-3 py-2 cursor-pointer transition ${
                  form.categoriesOffered.includes(c.value)
                    ? 'border-primary/60 bg-primary/10'
                    : t.d ? 'border-white/10 hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className={`text-sm ${t.text}`}>{c.label}</span>
                <input type="checkbox" checked={form.categoriesOffered.includes(c.value)} onChange={() => toggleCategory(c.value)} className="h-4 w-4 text-primary" />
              </label>
            ))}
          </div>
        </div>

        <button onClick={saveProfile} disabled={busy || !form.businessName || form.categoriesOffered.length === 0} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50 ${t.primary}`}>
          <Save className="h-4 w-4" />
          {busy ? 'Saving…' : profile ? 'Save profile' : 'Create organization'}
        </button>
      </div>

      <div className={`rounded-3xl p-6 ${t.card}`}>
        <h2 className={`flex items-center gap-2 text-lg font-semibold ${t.text}`}>
          <BadgeCheck className="h-5 w-5 text-emerald-400" /> Verification
        </h2>
        <p className={`mt-1 text-xs ${t.sub}`}>Business registration + owner ID required. Approved by admin — you cannot self-approve.</p>
        {verification?.status && verification.status !== 'NONE' ? (
          <div className="mt-3 flex items-center gap-2">
            <span className={`text-sm ${t.sub}`}>Submission status:</span>
            <Badge status={verification.status} />
          </div>
        ) : (
          <button onClick={submitVerification} disabled={busy || !profile} className={`mt-3 inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50 ${t.primary}`}>
            <Upload className="h-4 w-4" />
            {busy ? 'Submitting…' : profile ? 'Upload verification documents' : 'Save your organization first'}
          </button>
        )}
      </div>
    </div>
  )
}

function Badge({ status }) {
  const t = useProviderTheme()
  const s = STATUS_TONE[status] || { tone: 'neutral', label: status }
  const map = {
    green: t.d ? 'bg-emerald-500/15 text-emerald-400 ring-emerald-400/30' : 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    amber: t.d ? 'bg-amber-500/15 text-amber-400 ring-amber-400/30' : 'bg-amber-50 text-amber-700 ring-amber-200',
    red: t.d ? 'bg-red-500/15 text-red-400 ring-red-400/30' : 'bg-red-50 text-red-700 ring-red-200',
    neutral: t.d ? 'bg-slate-500/15 text-slate-300 ring-slate-400/30' : 'bg-slate-100 text-slate-600 ring-slate-200',
  }
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${map[s.tone]}`}>{s.label}</span>
}