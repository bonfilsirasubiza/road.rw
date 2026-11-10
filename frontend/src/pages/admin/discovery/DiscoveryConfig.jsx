import { useEffect, useState } from 'react'
import { RefreshCw, Plus, Trash2, Globe2, MapPin, Tags } from 'lucide-react'
import {
  getGeoModes,
  updateGeoMode,
  getTaxonomyShell,
  createTaxonomy,
  updateTaxonomy,
  deactivateTaxonomy,
  listDiasporaMappings,
  createDiasporaMapping,
  deleteDiasporaMapping
} from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import StatusBadge from '../../../components/StatusBadge'
import Modal from '../../../components/Modal'
import ConfirmModal from '../../../components/ConfirmModal'
import { titleCase } from '../../../lib/format'

const TAX_TYPES = ['countries', 'regions', 'languages', 'interests', 'intentions']
const GEO_NAMES = {
  LOCAL: 'Local',
  NATIONAL: 'National',
  REGIONAL: 'Regional',
  DIASPORA: 'Diaspora',
  CROSS_BORDER: 'Cross-border',
  INTERCONTINENTAL: 'Intercontinental',
  GLOBAL: 'Global'
}

export default function DiscoveryConfig() {
  const [activeSection, setActiveSection] = useState('geo')
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Discovery &amp; Search Config</h2>
          <p className="mt-0.5 text-sm text-slate-600">Geographic matching scope, diaspora bridging, and search taxonomy</p>
        </div>
      </div>

      <div className="card p-1.5 flex flex-wrap gap-1">
        <SectionBtn active={activeSection === 'geo'} onClick={() => setActiveSection('geo')} icon={Globe2} label="Geo modes" />
        <SectionBtn active={activeSection === 'diaspora'} onClick={() => setActiveSection('diaspora')} icon={MapPin} label="Diaspora bridge" />
        <SectionBtn active={activeSection === 'taxonomy'} onClick={() => setActiveSection('taxonomy')} icon={Tags} label="Taxonomy" />
      </div>

      {activeSection === 'geo' && <GeoModes />}
      {activeSection === 'diaspora' && <Diaspora />}
      {activeSection === 'taxonomy' && <Taxonomy />}
    </div>
  )
}

function SectionBtn({ active, onClick, icon: Icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
        active ? 'border-b-2 border-primary text-slate-600' : 'border-b-2 border-transparent text-slate-600 hover:text-slate-900 hover:bg-ink-600'
      }`}
    >
      <Icon size={15} /> {label}
    </button>
  )
}

function GeoModes() {
  const toast = useToast()
  const [modes, setModes] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const r = await getGeoModes()
      setModes(r.data || [])
    } catch {
      toast.error('Failed to load geo modes')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggle = async (mode) => {
    const cur = modes.find((m) => m.mode === mode)
    const next = !cur?.enabled
    try {
      await updateGeoMode({ mode, enabled: next })
      setModes((ms) => ms.map((m) => (m.mode === mode ? { ...m, enabled: next } : m)))
      toast.success(`${GEO_NAMES[mode]} matching ${next ? 'enabled' : 'disabled'}`)
    } catch {
      toast.error('Failed to update geo mode')
    }
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Search radius / geographic modes</h3>
          <p className="text-xs text-slate-500 mt-0.5">Control what geographic scope members can match within</p>
        </div>
        <button onClick={load} className="btn-ghost py-2 px-3 text-xs"><RefreshCw size={14} /> Refresh</button>
      </div>

      {loading ? (
        <div className="py-10 text-center text-sm text-slate-500">Loading geo modes…</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {modes.map((m) => (
            <div key={m.id} className="rounded-xl border border-line bg-ink-DEFAULT/40 p-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">{GEO_NAMES[m.mode] || titleCase(m.mode)}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {m.scopeRegionId ? `Scoped to region #${m.scopeRegionId}` : 'No regional scope'}
                </p>
              </div>
              <button
                onClick={() => toggle(m.mode)}
                aria-label={`Toggle ${GEO_NAMES[m.mode] || m.mode}`}
                className={`relative h-6 w-11 rounded-full transition ${m.enabled ? 'bg-success' : 'bg-ink-600'}`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${m.enabled ? 'left-[22px]' : 'left-0.5'}`}
                />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Diaspora() {
  const toast = useToast()
  const [mappings, setMappings] = useState([])
  const [countries, setCountries] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [origin, setOrigin] = useState('')
  const [residence, setResidence] = useState('')
  const [confirm, setConfirm] = useState(null)
  const [acting, setActing] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const [m, s] = await Promise.all([listDiasporaMappings(), getTaxonomyShell()])
      setMappings(m.data || [])
      setCountries(s.data?.countries || [])
    } catch {
      toast.error('Failed to load diaspora mappings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const add = async () => {
    if (!origin || !residence) {
      toast.error('Choose both origin and residence country')
      return
    }
    if (origin === residence) {
      toast.error('Origin and residence must differ')
      return
    }
    setActing(true)
    try {
      await createDiasporaMapping({ originCountryId: Number(origin), residenceCountryId: Number(residence) })
      toast.success('Diaspora mapping added')
      setOpen(false)
      setOrigin('')
      setResidence('')
      load()
    } catch {
      toast.error('Failed to add mapping')
    } finally {
      setActing(false)
    }
  }

  const remove = async () => {
    setActing(true)
    try {
      await deleteDiasporaMapping(confirm)
      toast.success('Mapping deleted')
      setConfirm(null)
      load()
    } catch {
      toast.error('Failed to delete mapping')
    } finally {
      setActing(false)
    }
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Diaspora bridge</h3>
          <p className="text-xs text-slate-500 mt-0.5">Link origin countries to residence countries for diaspora matching</p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary py-2 px-3 text-xs"><Plus size={14} /> Add mapping</button>
      </div>

      {loading ? (
        <div className="py-10 text-center text-sm text-slate-500">Loading…</div>
      ) : mappings.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-500">No diaspora mappings yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="pb-2 pr-3 font-medium">Origin</th>
                <th className="pb-2 pr-3 font-medium">Residence</th>
                <th className="pb-2 pr-3 font-medium">Status</th>
                <th className="pb-2 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {mappings.map((d) => (
                <tr key={d.id}>
                  <td className="py-2.5 pr-3 text-slate-700">{d.originCountry}</td>
                  <td className="py-2.5 pr-3 text-slate-700">{d.residenceCountry}</td>
                  <td className="py-2.5 pr-3">{d.active ? <StatusBadge status="approved" dot /> : <StatusBadge status="pending" dot />}</td>
                  <td className="py-2.5 text-right">
                    <button
                      onClick={() => setConfirm(d.id)}
                      className="text-slate-500 hover:text-red-600 transition"
                      title="Delete mapping"
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Add diaspora mapping" description="Link an origin country to a residence country" size="md">
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs text-slate-600">Origin country</label>
            <select value={origin} onChange={(e) => setOrigin(e.target.value)} className="input-dark">
              <option value="">Select country…</option>
              {countries.map((c) => <option key={c.id} value={c.id}>{c.flag ? `${c.flag}  ` : ''}{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-600">Residence country</label>
            <select value={residence} onChange={(e) => setResidence(e.target.value)} className="input-dark">
              <option value="">Select country…</option>
              {countries.map((c) => <option key={c.id} value={c.id}>{c.flag ? `${c.flag}  ` : ''}{c.name}</option>)}
            </select>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={remove}
        loading={acting}
        danger
        title="Delete mapping?"
        description="This diaspora mapping will be permanently removed."
        confirmLabel="Delete"
      />
    </div>
  )
}

function Taxonomy() {
  const toast = useToast()
  const [type, setType] = useState('countries')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [confirm, setConfirm] = useState(null)
  const [acting, setActing] = useState(false)

  const load = async (t) => {
    setLoading(true)
    try {
      const r = await getTaxonomyShell()
      setRows(r.data?.[t] || [])
    } catch {
      toast.error('Failed to load taxonomy')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(type)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type])

  const openCreate = () => { setEditing(null); setName(''); setCode(''); setOpen(true) }
  const openEdit = (row) => { setEditing(row); setName(row.name); setCode(row.code || ''); setOpen(true) }

  const save = async () => {
    if (!name.trim()) {
      toast.error('Name is required')
      return
    }
    setActing(true)
    try {
      const payload = { name: name.trim(), code: code.trim() || null }
      if (editing) await updateTaxonomy(type, editing.id, payload)
      else await createTaxonomy(type, payload)
      toast.success(editing ? 'Taxonomy entry updated' : 'Taxonomy entry created')
      setOpen(false)
      load(type)
    } catch {
      toast.error('Failed to save taxonomy entry')
    } finally {
      setActing(false)
    }
  }

  const remove = async () => {
    setActing(true)
    try {
      await deactivateTaxonomy(type, confirm?.id)
      toast.success('Taxonomy entry deactivated')
      setConfirm(null)
      load(type)
    } catch {
      toast.error('Failed to deactivate entry')
    } finally {
      setActing(false)
    }
  }

  const activeCount = rows.filter((r) => r.active).length

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap gap-1">
          {TAX_TYPES.map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                type === t ? 'border-b-2 border-primary text-slate-600' : 'border-b-2 border-transparent text-slate-600 hover:text-slate-900 hover:bg-ink-600'
              }`}
            >
              {titleCase(t)}
            </button>
          ))}
        </div>
        <button onClick={() => openCreate()} className="btn-primary py-2 px-3 text-xs"><Plus size={14} /> Add {type.slice(0, -1)}</button>
      </div>

      <p className="mb-3 text-xs text-slate-500">{activeCount} active · {rows.length} total entries</p>

      {loading ? (
        <div className="py-10 text-center text-sm text-slate-500">Loading…</div>
      ) : rows.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-500">No entries for {titleCase(type)}.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="pb-2 pr-3 font-medium">Name</th>
                <th className="pb-2 pr-3 font-medium">Code</th>
                <th className="pb-2 pr-3 font-medium">Status</th>
                <th className="pb-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="py-2.5 pr-3 text-slate-700">{row.name}</td>
                  <td className="py-2.5 pr-3 text-slate-500">{row.code || '—'}</td>
                  <td className="py-2.5 pr-3">
                    {row.active ? <StatusBadge status="approved" dot /> : <StatusBadge status="suspended" dot />}
                  </td>
                  <td className="py-2.5 text-right">
                    {row.active ? (
                      <button onClick={() => openEdit(row)} className="mr-2 text-slate-600 hover:text-slate-900">Edit</button>
                    ) : null}
                    {row.active ? (
                      <button onClick={() => setConfirm(row)} className="text-slate-500 hover:text-red-600" title="Deactivate">
                        <Trash2 size={15} />
                      </button>
                    ) : <span className="text-xs text-slate-600">inactive</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit taxonomy entry' : 'Add taxonomy entry'} description={titleCase(type)} size="md">
        <div className="space-y-4 mt-2">
          <div>
            <label className="mb-1 block text-xs text-slate-600">Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input-dark" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-600">Code</label>
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="input-dark" placeholder="e.g. GH" />
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={remove}
        loading={acting}
        danger
        title="Deactivate entry?"
        description={`"${confirm?.name}" will be hidden from search/discovery options.`}
        confirmLabel="Deactivate"
      />
    </div>
  )
}
