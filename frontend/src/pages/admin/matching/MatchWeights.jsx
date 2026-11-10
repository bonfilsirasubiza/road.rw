import { useEffect, useState } from 'react'
import { Plus, RefreshCw, Check, Copy, Info } from 'lucide-react'
import { listWeightSets, createWeightSet, activateWeightSet } from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import StatusBadge from '../../../components/StatusBadge'
import Modal from '../../../components/Modal'
import ConfirmModal from '../../../components/ConfirmModal'
import { formatDateTime, titleCase } from '../../../lib/format'

const FACTORS = ['intention', 'geography', 'interests', 'lifestyle', 'languages', 'longDistance', 'other']
const DEFAULT_WEIGHTS = { intention: 20, geography: 20, interests: 20, lifestyle: 15, languages: 10, longDistance: 10, other: 5 }
const FACTOR_HINTS = {
  intention: 'Aligns relationship intentions and goals.',
  geography: 'Alignment of location and geographic preference.',
  interests: 'Shared interests and hobbies.',
  lifestyle: 'Lifestyle and values compatibility.',
  languages: 'Shared spoken languages.',
  longDistance: 'Willingness for long-distance connections.',
  other: 'Remaining background signals.'
}

export default function MatchWeights() {
  const toast = useToast()
  const [sets, setSets] = useState([])
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [weights, setWeights] = useState({ ...DEFAULT_WEIGHTS })
  const [confirm, setConfirm] = useState(null)
  const [acting, setActing] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const r = await listWeightSets()
      setSets(r.data || [])
    } catch {
      toast.error('Failed to load weight sets')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const total = FACTORS.reduce((sum, f) => sum + (weights[f] || 0), 0)
  const active = sets.find((s) => s.active)

  const submitCreate = async () => {
    if (!name.trim()) {
      toast.error('Enter a name for this weight set')
      return
    }
    if (total !== 100) {
      toast.error(`Weights must total 100 (currently ${total})`)
      return
    }
    setActing(true)
    try {
      const r = await createWeightSet({ name: name.trim(), weights })
      toast.success(`Weight set ${r.data.version} created`)
      setCreateOpen(false)
      setName('')
      setWeights({ ...DEFAULT_WEIGHTS })
      load()
    } catch {
      toast.error('Failed to create weight set')
    } finally {
      setActing(false)
    }
  }

  const doActivate = async () => {
    setActing(true)
    try {
      await activateWeightSet(confirm.id)
      toast.success(`Activated ${confirm.version}`)
      setConfirm(null)
      load()
    } catch {
      toast.error('Failed to activate weight set')
    } finally {
      setActing(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Weight Configuration</h2>
          <p className="mt-0.5 text-sm text-slate-600">Tune how compatibility factors weigh into matching results</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load} className="btn-ghost"><RefreshCw size={15} /> Refresh</button>
          <button onClick={() => { setCreateOpen(true); setName(''); setWeights({ ...DEFAULT_WEIGHTS }) }} className="btn-primary py-2 px-3 text-sm">
            <Plus size={15} /> New weight set
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-accent/20 bg-accent/5 px-4 py-3 text-sm text-slate-700 flex items-start gap-2.5">
        <Info size={16} className="text-accent mt-0.5 shrink-0" />
        <span>
          Active weights: <strong className="text-slate-900">{active ? active.version : '—'}</strong>
          {active ? ` · ${active.name}` : ''}. Compatibility always reflects how closely stated preferences align — it never predicts love.
        </span>
      </div>

      {loading ? (
        <div className="card p-12 text-center text-sm text-slate-500">Loading weight sets…</div>
      ) : sets.length === 0 ? (
        <div className="card p-12 text-center text-sm text-slate-500">No weight sets yet.</div>
      ) : (
        <div className="space-y-4">
          {sets.map((set) => (
            <div key={set.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h3 className="text-base font-semibold text-slate-900">{set.name}</h3>
                  <span className="rounded-full border border-line px-2 py-0.5 text-xs text-slate-600">{set.version}</span>
                  {set.active ? <StatusBadge status="approved" /> : <StatusBadge status="pending" />}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">{formatDateTime(set.createdAt)}</span>
                  {!set.active && (
                    <button
                      onClick={() => setConfirm({ id: set.id, version: set.version })}
                      className="btn-ghost py-2 px-3 text-xs"
                    >
                      <Check size={14} /> Activate
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {FACTORS.map((f) => (
                  <div key={f} className="rounded-lg border border-line bg-ink-DEFAULT/40 px-3.5 py-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-600">{titleCase(f)}</span>
                      <span className="text-sm font-semibold text-slate-900 tabular-nums">{set.weights?.[f] ?? 0}%</span>
                    </div>
                    <div className="mt-2 h-1.5 rounded-full bg-ink-600 overflow-hidden">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${set.weights?.[f] ?? 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New weight set" description="Create a new weighting configuration to tune matching" size="lg">
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs text-slate-600">Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Beta launch weights" className="input-dark" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-slate-600">Weights</label>
              <span className={`text-xs font-semibold tabular-nums ${total === 100 ? 'text-success' : 'text-danger'}`}>
                Total: {total}/100
              </span>
            </div>
            <div className="space-y-3 rounded-xl border border-line bg-ink-DEFAULT/40 p-4">
              {FACTORS.map((f) => (
                <div key={f}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-700">{titleCase(f)}</span>
                    <span className="text-slate-900 tabular-nums">{weights[f]}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="40"
                    value={weights[f]}
                    onChange={(e) => setWeights((w) => ({ ...w, [f]: Number(e.target.value) }))}
                    className="mt-1 w-full accent-red-600"
                  />
                  <p className="text-[11px] text-slate-600 mt-0.5">{FACTOR_HINTS[f]}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-line bg-ink-DEFAULT/40 px-4 py-3 text-xs text-slate-500 flex gap-2">
            <Copy size={14} className="mt-0.5 shrink-0" />
            Weight sets are versioned. Creating a new set does not take effect until it is activated.
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={doActivate}
        loading={acting}
        title={`Activate ${confirm?.version}?`}
        description="Activating this weight set will immediately make it the active configuration for all compatibility calculations."
        confirmLabel="Activate"
      />
    </div>
  )
}
