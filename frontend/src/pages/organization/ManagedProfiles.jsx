import { useEffect, useState } from 'react'
import { organizationApi } from '../../api/organization'
import { SERVICE_CATEGORIES } from '../../constants/categories'
import { useProviderTheme, PageHeader, ErrorBar, NoticeBar, EmptyState } from '../../components/provider/ProviderUI'
import { Users, Plus, UserCog, UserRound, Store, BadgeCheck, Percent } from 'lucide-react'

const EMPTY_CREATE = {
  providerType: 'INDIVIDUAL',
  businessName: '',
  country: '',
  city: '',
  region: '',
  languages: '',
  bio: '',
  categoriesOffered: [],
  displayName: '',
  email: ''
}

const STATUS_TONE = {
  ACTIVE: 'green',
  PENDING_ADMIN_REVIEW: 'amber',
  SUSPENDED: 'red',
  REJECTED: 'red'
}

export default function ManagedProfiles() {
  const [profiles, setProfiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState(EMPTY_CREATE)
  const [busy, setBusy] = useState(false)
  const t = useProviderTheme()

  const load = () =>
    organizationApi
      .listManagedProfiles()
      .then(({ data }) => setProfiles(data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load managed profiles'))
      .finally(() => setLoading(false))

  useEffect(() => {
    load()
  }, [])

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const toggleCategory = (category) => {
    const has = form.categoriesOffered.includes(category)
    setForm({ ...form, categoriesOffered: has ? form.categoriesOffered.filter((c) => c !== category) : [...form.categoriesOffered, category] })
  }

  const create = async () => {
    setBusy(true); setError(null); setNotice(null)
    if (form.categoriesOffered.length === 0) {
      setError('Select at least one category.')
      setBusy(false)
      return
    }
    try {
      await organizationApi.addManagedProfile({
        ...form,
        languages: form.languages.split(',').map((s) => s.trim()).filter(Boolean)
      })
      setNotice('Managed profile added — pending admin approval.')
      setShowCreate(false)
      setForm(EMPTY_CREATE)
      await load()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add managed profile')
    } finally {
      setBusy(false)
    }
  }

  const act = async (fn, message) => {
    try {
      await fn()
      setNotice(message)
      await load()
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed')
    }
  }

  if (loading)
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
        <p className={t.sub}>Loading profiles...</p>
      </div>
    )

  return (
    <div className="space-y-6">
      <PageHeader
        Icon={Users}
        eyebrow="Agency"
        title="Managed Profiles"
        sub="Provider profiles operated under your agency umbrella."
        actions={
          <button onClick={() => setShowCreate((s) => !s)} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold ${showCreate ? t.ghost : t.primary}`}>
            <Plus className="h-4 w-4" /> {showCreate ? 'Cancel' : 'Add managed profile'}
          </button>
        }
      />

      <ErrorBar message={error} />
      <NoticeBar message={notice} />

      {showCreate && (
        <div className={`rounded-3xl p-6 ${t.card} space-y-3`}>
          <h2 className={`text-lg font-semibold ${t.text}`}>Add a managed provider</h2>
          <div className="grid grid-cols-2 gap-2">
            <input name="displayName" value={form.displayName} onChange={update} placeholder="Profile name (display)" className={t.input} />
            <input name="email" value={form.email} onChange={update} placeholder="Login email (optional)" className={t.input} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input name="businessName" value={form.businessName} onChange={update} placeholder="Business name" className={t.input} />
            <select name="providerType" value={form.providerType} onChange={update} className={t.input}>
              <option value="INDIVIDUAL">Individual</option>
              <option value="ORGANIZATION">Organization / Agency</option>
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input name="country" value={form.country} onChange={update} placeholder="Country" className={t.input} />
            <input name="city" value={form.city} onChange={update} placeholder="City" className={t.input} />
            <input name="region" value={form.region} onChange={update} placeholder="Region" className={t.input} />
          </div>
          <input name="languages" value={form.languages} onChange={update} placeholder="Languages (comma separated)" className={t.input} />
          <textarea name="bio" value={form.bio} onChange={update} rows="2" placeholder="Bio / description" className={t.input} />
          <div>
            <label className={`mb-1 block text-sm ${t.sub}`}>Categories (fixed set)</label>
            <div className="grid gap-2 sm:grid-cols-2">
              {SERVICE_CATEGORIES.map((c) => (
                <label key={c.value} className={`flex items-center justify-between rounded-lg border px-3 py-2 cursor-pointer ${form.categoriesOffered.includes(c.value) ? 'border-primary/60 bg-primary/10' : t.d ? 'border-white/10' : 'border-slate-200'}`}>
                  <span className={`text-sm ${t.text}`}>{c.label}</span>
                  <input type="checkbox" checked={form.categoriesOffered.includes(c.value)} onChange={() => toggleCategory(c.value)} className="h-4 w-4 text-primary" />
                </label>
              ))}
            </div>
          </div>
          <button onClick={create} disabled={busy || form.categoriesOffered.length === 0} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50 ${t.primary}`}>
            <UserCog className="h-4 w-4" /> {busy ? 'Adding…' : 'Add managed profile'}
          </button>
        </div>
      )}

      {profiles.length === 0 && !showCreate && (
        <EmptyState
          icon={Users}
          title="No managed profiles yet"
          sub="Add your first provider to operate under your agency."
          action={
            <button onClick={() => setShowCreate(true)} className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold ${t.primary}`}>
              <Plus className="h-4 w-4" /> Add your first
            </button>
          }
        />
      )}

      <div className="space-y-3">
        {profiles.map((p) => (
          <div key={p.id} className={`rounded-2xl p-4 ${t.card}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`font-semibold ${t.text}`}>{p.displayName || p.businessName}</span>
                  <Badge status={p.status} />
                </div>
                <div className={`mt-1 text-xs ${t.sub}`}>
                  {(p.categoriesOffered || []).join(', ') || '—'} · {p.providerType}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <MiniStat icon={BadgeCheck} label="Trust" value={p.trustScore} accent="text-primary-light" />
                  <MiniStat icon={Percent} label="Complete" value={`${Math.round(p.completeness * 100)}%`} accent="text-red-400" />
                  <MiniStat icon={Store} label="Live" value={p.liveListings} accent="text-emerald-400" />
                  <MiniStat icon={UserRound} label="Completed" value={p.completedBookings} accent="text-amber-400" />
                </div>
                <div className={`mt-2 text-xs ${t.muted}`}>
                  Assigned staff: <b className={t.text}>{p.assignedStaffName || '(unassigned)'}</b>
                </div>
              </div>
              <div className="shrink-0">
                {p.status === 'SUSPENDED' ? (
                  <button onClick={() => act(() => organizationApi.reactivateManagedProfile(p.id), `${p.displayName} reactivated.`)} className={`rounded-xl px-3 py-1.5 text-xs font-medium ${t.ghost}`}>Reactivate</button>
                ) : (
                  <button onClick={() => act(() => organizationApi.suspendManagedProfile(p.id), `${p.displayName} suspended.`)} className={`rounded-xl bg-red-500/15 px-3 py-1.5 text-xs font-medium ring-1 ${t.d ? 'text-red-400 ring-red-400/30 hover:bg-red-500/25' : 'text-red-700 ring-red-200 hover:bg-red-100'}`}>Suspend</button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function MiniStat({ icon: Icon, label, value, accent }) {
  const t = useProviderTheme()
  return (
    <span className={`flex items-center gap-1.5 text-xs ${t.sub}`}>
      <Icon className={`h-3.5 w-3.5 ${accent}`} /> {label} <b className={t.text}>{value}</b>
    </span>
  )
}

function Badge({ status }) {
  const t = useProviderTheme()
  const tone = STATUS_TONE[status] || 'neutral'
  const map = {
    green: t.d ? 'bg-emerald-500/15 text-emerald-400 ring-emerald-400/30' : 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    amber: t.d ? 'bg-amber-500/15 text-amber-400 ring-amber-400/30' : 'bg-amber-50 text-amber-700 ring-amber-200',
    red: t.d ? 'bg-red-500/15 text-red-400 ring-red-400/30' : 'bg-red-50 text-red-700 ring-red-200',
    neutral: t.d ? 'bg-slate-500/15 text-slate-300 ring-slate-400/30' : 'bg-slate-100 text-slate-600 ring-slate-200',
  }
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${map[tone]}`}>{status}</span>
}