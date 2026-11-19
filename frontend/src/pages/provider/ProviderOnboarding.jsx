import { useEffect, useState } from 'react'
import { providerApi } from '../../api/provider'
import { SERVICE_CATEGORIES } from '../../constants/categories'
import StatusBanner from '../../components/StatusBanner'
import CountrySelect from '../../components/CountrySelect'
import { useProviderTheme, ErrorBar, NoticeBar } from '../../components/provider/ProviderUI'
import { UserRound, Tags, ShieldCheck, ArrowRight, ArrowLeft, Save, Upload, BadgeCheck } from 'lucide-react'

const AJ_TOKENS = {
  '--aj-red': '#d80f45',
  '--aj-red-deep': '#b8002f',
  '--aj-red-soft': '#fff1f5',
  '--aj-ink': '#111111',
  '--aj-muted': '#66615f',
}

const EMPTY = {
  providerType: 'INDIVIDUAL',
  businessName: '',
  country: '',
  city: '',
  region: '',
  languages: '',
  bio: '',
  categoriesOffered: []
}

const STEPS = [
  { n: 1, label: 'Info', Icon: UserRound },
  { n: 2, label: 'Categories', Icon: Tags },
  { n: 3, label: 'Verification', Icon: ShieldCheck }
]

export default function ProviderOnboarding() {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState(EMPTY)
  const [profile, setProfile] = useState(null)
  const [verification, setVerification] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const t = useProviderTheme()

  useEffect(() => {
    providerApi
      .getProfile()
      .then(({ data }) => {
        setProfile(data)
        setForm({
          providerType: data.providerType || 'INDIVIDUAL',
          businessName: data.businessName || '',
          country: data.country || '',
          city: data.city || '',
          region: data.region || '',
          languages: (data.languages || []).join(', '),
          bio: data.bio || '',
          categoriesOffered: data.categoriesOffered || []
        })
      })
      .catch((err) => {
        if (err.response?.status !== 404) setError(err.response?.data?.message || 'Failed to load profile')
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    providerApi
      .verificationStatus()
      .then(({ data }) => setVerification(data))
      .catch(() => {})
  }, [])

  const update = (e) => {
    const { name, value } = e.target
    setForm({ ...form, [name]: value })
  }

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
    try {
      const payload = {
        ...form,
        languages: form.languages.split(',').map((s) => s.trim()).filter(Boolean)
      }
      if (form.categoriesOffered.length === 0) {
        setError('Select at least one category.')
        setBusy(false)
        return
      }
      const { data } = profile ? await providerApi.updateProfile(payload) : await providerApi.onboard(payload)
      setProfile(data)
      setNotice('Profile saved.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save profile')
    } finally {
      setBusy(false)
    }
  }

  const submitVerification = async () => {
    setBusy(true); setError(null); setNotice(null)
    try {
      const { data } = await providerApi.submitVerification({
        type: profile.providerType === 'ORGANIZATION' ? 'BUSINESS_DOC' : 'ID',
        documentUrl: (profile.providerType === 'ORGANIZATION' ? 'doc' : 'id') + '-' + Date.now()
      })
      setVerification(data)
      setNotice('Verification document submitted — pending review.')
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
        <h1 className={`aj-title text-2xl font-extrabold tracking-tight ${t.text}`}>Provider Onboarding</h1>
        <p className={`aj-subtitle !mt-1 text-sm ${t.sub}`}>Set up your profile, categories, and verification.</p>
        <div className="aj-onboarding-progress mt-4" aria-hidden="true">
          <span className={step >= 1 ? 'on' : ''} />
          <span className={step >= 2 ? 'on' : ''} />
          <span className={step >= 3 ? 'on' : ''} />
        </div>
      </div>

      {profile && (
        <div className={`flex items-center justify-between rounded-xl px-4 py-3 ${t.card}`}>
          <div>
            <div className={`text-sm font-medium ${t.text}`}>
              {profile.providerType === 'ORGANIZATION' ? profile.businessName : 'Personal profile'}
            </div>
            <div className={`text-xs ${t.sub}`}>Provider status</div>
          </div>
          <StatusBanner status={profile.status} />
        </div>
      )}

      <ErrorBar message={error} />
      <NoticeBar message={notice} />

      <div className={`rounded-3xl p-6 ${t.card}`}>
        {/* Step tabs */}
        <div className={`mb-6 grid grid-cols-3 gap-1 rounded-2xl p-1 ${t.d ? 'bg-white/5' : 'bg-slate-100'}`}>
          {STEPS.map((s) => (
            <button
              key={s.n}
              onClick={() => s.n <= (profile ? 3 : 2) && setStep(s.n)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                step === s.n
                  ? 'bg-white text-primary shadow shadow-primary/25'
                  : t.d ? 'text-[#9CA3AF] hover:text-white' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <s.Icon className="h-3.5 w-3.5" /> {s.label}
            </button>
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-3">
            <div>
              <label className={`mb-1 block text-sm ${t.sub}`}>Account type</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: 'INDIVIDUAL', label: 'Individual' },
                  { value: 'ORGANIZATION', label: 'Organization / Agency' }
                ].map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setForm({ ...form, providerType: type.value })}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                      form.providerType === type.value
                        ? 'border-primary/60 bg-primary/10 text-primary'
                        : t.d ? 'border-white/10 text-[#9CA3AF] hover:bg-white/5' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {type.label}
                  </button>
                ))}
              </div>
            </div>
            {form.providerType === 'ORGANIZATION' && (
              <input name="businessName" value={form.businessName} onChange={update} placeholder="Business name" className={t.input} />
            )}
            <div className="grid grid-cols-3 gap-2">
              <CountrySelect value={form.country} onChange={(v) => update({ target: { name: 'country', value: v } })} />
              <input name="city" value={form.city} onChange={update} placeholder="City" className={t.input} />
              <input name="region" value={form.region} onChange={update} placeholder="Region" className={t.input} />
            </div>
            <input name="languages" value={form.languages} onChange={update} placeholder="Languages (comma separated)" className={t.input} />
            <textarea name="bio" value={form.bio} onChange={update} rows="3" placeholder="Bio / description" className={t.input} />
            <button onClick={() => setStep(2)} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold ${t.primary}`}>
              Next: Categories <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <p className={`text-sm ${t.sub}`}>Select the categories you offer (fixed set):</p>
            <div className="grid gap-2">
              {SERVICE_CATEGORIES.map((c) => (
                <label
                  key={c.value}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2.5 cursor-pointer transition ${
                    form.categoriesOffered.includes(c.value)
                      ? 'border-primary/60 bg-primary/10'
                      : t.d ? 'border-white/10 hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className={`text-sm ${t.text}`}>{c.label}</span>
                  <input
                    type="checkbox"
                    checked={form.categoriesOffered.includes(c.value)}
                    onChange={() => toggleCategory(c.value)}
                    className="h-4 w-4 text-primary"
                  />
                </label>
              ))}
            </div>
            {form.categoriesOffered.length === 0 && (
              <p className="text-xs text-red-400">Select at least one category.</p>
            )}
            <div className="flex gap-2">
              <button onClick={() => setStep(1)} className={`inline-flex items-center gap-1 rounded-xl px-4 py-2.5 text-sm ${t.ghost}`}>
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
              <button onClick={saveProfile} disabled={busy || form.categoriesOffered.length === 0} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50 ${t.primary}`}>
                <Save className="h-4 w-4" />
                {busy ? 'Saving…' : profile ? 'Save profile' : 'Create profile'}
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className={`rounded-xl p-4 ${t.d ? 'bg-white/[0.03] ring-1 ring-white/5' : 'bg-slate-50'}`}>
              <div className={`flex items-center gap-2 text-sm font-medium ${t.text}`}>
                <BadgeCheck className="h-4 w-4 text-emerald-400" /> Verification document
              </div>
              <p className={`mt-1 text-xs ${t.sub}`}>
                {profile?.providerType === 'ORGANIZATION'
                  ? 'Business registration document required.'
                  : 'Government ID required.'}
              </p>
              {verification?.hasSubmission ? (
                <div className="mt-3 flex items-center gap-2">
                  <span className={`text-sm ${t.sub}`}>Submission status:</span>
                  <StatusBanner status={verification.status} />
                </div>
              ) : (
                <button onClick={submitVerification} disabled={busy} className={`mt-3 inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50 ${t.primary}`}>
                  <Upload className="h-4 w-4" />
                  {busy ? 'Submitting…' : 'Upload verification document'}
                </button>
              )}
            </div>
            {profile && (
              <button onClick={() => setStep(2)} className={`inline-flex items-center gap-1 rounded-xl px-4 py-2.5 text-sm ${t.ghost}`}>
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}