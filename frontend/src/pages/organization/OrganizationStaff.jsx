import { useEffect, useState } from 'react'
import { organizationApi } from '../../api/organization'
import { useProviderTheme, PageHeader, ErrorBar, NoticeBar } from '../../components/provider/ProviderUI'
import { UserCog, Plus, Trash2, Save, X, Users } from 'lucide-react'

export default function OrganizationStaff() {
  const [staff, setStaff] = useState([])
  const [profiles, setProfiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [showInvite, setShowInvite] = useState(false)
  const [form, setForm] = useState({ email: '', displayName: '', internalRole: 'STAFF', password: '', scopedProviderIds: [] })
  const [scopeFor, setScopeFor] = useState(null)
  const [editScope, setEditScope] = useState([])
  const t = useProviderTheme()

  const loadProfiles = () =>
    organizationApi
      .listManagedProfiles()
      .then(({ data }) => setProfiles((Array.isArray(data) ? data : []).filter((p) => p.status === 'ACTIVE')))
      .catch(() => setProfiles([]))

  const load = () => {
    setLoading(true)
    organizationApi
      .listStaff()
      .then(({ data }) => setStaff(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load staff'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadProfiles()
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const toggleScopeSel = (id) =>
    setForm({
      ...form,
      scopedProviderIds: form.scopedProviderIds.includes(id)
        ? form.scopedProviderIds.filter((x) => x !== id)
        : [...form.scopedProviderIds, id]
    })

  const invite = async () => {
    setError(null); setNotice(null)
    if (!form.email) { setError('Email is required.'); return }
    try {
      const payload = {
        email: form.email.trim(),
        displayName: form.displayName || form.email,
        internalRole: form.internalRole,
        password: form.password || undefined,
        scopedProviderIds: form.scopedProviderIds
      }
      await organizationApi.inviteStaff(payload)
      setNotice('Staff member added.')
      setShowInvite(false)
      setForm({ email: '', displayName: '', internalRole: 'STAFF', password: '', scopedProviderIds: [] })
      await load()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add staff')
    }
  }

  const openScope = (m) => {
    setScopeFor(m)
    setEditScope(m.scopedProviderIds || [])
    setError(null)
  }

  const toggleEdit = (id) =>
    setEditScope(editScope.includes(id) ? editScope.filter((x) => x !== id) : [...editScope, id])

  const saveScope = async () => {
    try {
      await organizationApi.updateStaffScope(scopeFor.roleId, { scopedProviderIds: editScope })
      setNotice('Scope updated. Assigned scope is applied immediately.')
      setScopeFor(null)
      await load()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update scope')
    }
  }

  const changeRole = async (m, role) => {
    setError(null); setNotice(null)
    try {
      await organizationApi.changeStaffRole(m.roleId, role)
      setNotice('Role updated.')
      await load()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update role')
    }
  }

  const remove = async (m) => {
    if (!window.confirm(`Remove ${m.displayName || m.email} from staff?`)) return
    try {
      await organizationApi.removeStaff(m.roleId)
      setNotice('Staff member removed.')
      await load()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove staff')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        Icon={UserCog}
        eyebrow="Agency"
        title="Staff & Team"
        sub="Internal roles and per-profile access scoping."
        actions={
          !showInvite && (
            <button onClick={() => { setShowInvite(true); setError(null) }} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold ${t.primary}`}>
              <Plus className="h-4 w-4" /> Add staff
            </button>
          )
        }
      />

      <ErrorBar message={error} />
      <NoticeBar message={notice} />

      {showInvite && (
        <div className={`rounded-3xl p-6 ${t.card} space-y-3`}>
          <h2 className={`text-lg font-semibold ${t.text}`}>Add staff member</h2>
          <div className="grid grid-cols-2 gap-2">
            <input name="email" value={form.email} onChange={update} placeholder="Email" className={t.input} />
            <input name="displayName" value={form.displayName} onChange={update} placeholder="Display name" className={t.input} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select name="internalRole" value={form.internalRole} onChange={update} className={t.input}>
              <option value="STAFF">Staff (scoped)</option>
              <option value="MANAGER">Manager (full roster)</option>
            </select>
            <input name="password" value={form.password} onChange={update} type="password" placeholder="Password (for login)" className={t.input} />
          </div>
          {form.internalRole === 'MANAGER' ? (
            <p className={`text-xs ${t.sub}`}>Managers can operate across the entire roster.</p>
          ) : (
            <>
              <div className={`text-sm font-medium ${t.text}`}>Assign scope</div>
              <div className="space-y-1.5">
                {profiles.length === 0 && <p className={`text-xs ${t.sub}`}>No active managed profiles to scope yet.</p>}
                {profiles.map((p) => (
                  <label key={p.id} className={`flex items-center gap-2 text-sm ${t.sub}`}>
                    <input type="checkbox" checked={form.scopedProviderIds.includes(p.id)} onChange={() => toggleScopeSel(p.id)} className="h-4 w-4 text-primary" />
                    {p.businessName || p.displayName || `#${p.id}`}
                  </label>
                ))}
              </div>
              {form.scopedProviderIds.length === 0 && (
                <p className="text-xs text-amber-400">No scope = access to the whole roster.</p>
              )}
            </>
          )}
          <div className="flex gap-2">
            <button onClick={invite} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold ${t.primary}`}>
              <UserCog className="h-4 w-4" /> Add staff
            </button>
            <button onClick={() => setShowInvite(false)} className={`rounded-xl px-4 py-2.5 text-sm ${t.ghost}`}>Cancel</button>
          </div>
        </div>
      )}

      <div className={`overflow-hidden rounded-2xl ${t.card}`}>
        <div className={`grid grid-cols-12 gap-3 border-b px-4 py-2 text-xs font-semibold uppercase tracking-wide ${t.border} ${t.muted}`}>
          <div className="col-span-3">Member</div>
          <div className="col-span-2">Role</div>
          <div className="col-span-3">Scope</div>
          <div className="col-span-4">Actions</div>
        </div>
        {loading ? (
          <p className={`px-4 py-6 text-sm ${t.sub}`}>Loading…</p>
        ) : staff.length === 0 ? (
          <div className="px-4 py-6">
            <EmptyInline icon={Users} text="No staff yet. Add your first member above." />
          </div>
        ) : (
          staff.map((m) => (
            <div key={m.roleId} className={`grid grid-cols-12 gap-3 items-center border-b px-4 py-3 text-sm ${t.border}`}>
              <div className="col-span-3">
                <div className={`font-medium ${t.text}`}>{m.displayName || m.email}</div>
                <div className={`text-xs ${t.muted}`}>{m.email}</div>
              </div>
              <div className="col-span-2">
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${m.internalRole === 'MANAGER' ? t.d ? 'bg-red-500/15 text-red-400 ring-1 ring-red-400/30' : 'bg-red-50 text-red-700' : t.d ? 'bg-slate-500/15 text-slate-300 ring-1 ring-slate-400/30' : 'bg-slate-100 text-slate-600'}`}>
                  {m.internalRole}
                </span>
              </div>
              <div className={`col-span-3 text-xs ${t.sub}`}>
                {m.internalRole === 'MANAGER' ? (
                  'Full roster'
                ) : m.scopedProfileCount === 0 ? (
                  'Whole roster'
                ) : (
                  <span>({(m.assignedProfileNames || []).join(', ') || m.scopedProfileCount + ' profile(s)'})</span>
                )}
              </div>
              <div className="col-span-4 flex flex-wrap gap-1.5">
                {m.internalRole === 'MANAGER' ? (
                  <button onClick={() => changeRole(m, 'STAFF')} className={`rounded-lg px-2.5 py-1 text-xs ${t.ghost}`}>Make staff</button>
                ) : (
                  <>
                    <button onClick={() => openScope(m)} className={`rounded-lg px-2.5 py-1 text-xs ${t.ghost}`}>Edit scope</button>
                    <button onClick={() => changeRole(m, 'MANAGER')} className={`rounded-lg px-2.5 py-1 text-xs ${t.ghost}`}>Make manager</button>
                  </>
                )}
                <button onClick={() => remove(m)} className={`inline-flex items-center gap-1 rounded-lg bg-red-500/15 px-2.5 py-1 text-xs ring-1 ${t.d ? 'text-red-400 ring-red-400/30 hover:bg-red-500/25' : 'text-red-700 ring-red-200 hover:bg-red-100'}`}>
                  <Trash2 className="h-3 w-3" /> Remove
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {scopeFor && (
        <div className={`rounded-3xl p-6 ${t.card} space-y-3`}>
          <h2 className={`text-lg font-semibold ${t.text}`}>Edit scope — {scopeFor.displayName || scopeFor.email}</h2>
          <p className={`text-xs ${t.sub}`}>Leave empty for access to the whole roster. Assigned scope applies immediately.</p>
          <div className="space-y-1.5">
            {profiles.map((p) => (
              <label key={p.id} className={`flex items-center gap-2 text-sm ${t.sub}`}>
                <input type="checkbox" checked={editScope.includes(p.id)} onChange={() => toggleEdit(p.id)} className="h-4 w-4 text-primary" />
                {p.businessName || p.displayName || `#${p.id}`}
              </label>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={saveScope} className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold ${t.primary}`}>
              <Save className="h-4 w-4" /> Save scope
            </button>
            <button onClick={() => setScopeFor(null)} className={`inline-flex items-center gap-1 rounded-xl px-4 py-2.5 text-sm ${t.ghost}`}>
              <X className="h-4 w-4" /> Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function EmptyInline({ icon: Icon, text }) {
  const t = useProviderTheme()
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${t.d ? 'bg-white/5' : 'bg-slate-100'}`}>
        <Icon className={`h-6 w-6 ${t.d ? 'text-primary-light' : 'text-primary'}`} />
      </span>
      <p className={`mt-3 text-sm ${t.sub}`}>{text}</p>
    </div>
  )
}