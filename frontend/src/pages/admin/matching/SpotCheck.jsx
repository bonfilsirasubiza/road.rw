import { useState } from 'react'
import { Crosshair, Search, Info } from 'lucide-react'
import { spotCheck } from '../../../api/admin'
import { useToast } from '../../../context/ToastContext'
import { titleCase } from '../../../lib/format'

const FACTOR_LABELS = {
  relationshipIntention: 'Relationship intention',
  geographicPreference: 'Geographic preference',
  interests: 'Interests',
  lifestyle: 'Lifestyle',
  languages: 'Languages',
  longDistancePreference: 'Long-distance preference',
  other: 'Other'
}

const FACTOR_MAXES = {
  relationshipIntention: 20,
  geographicPreference: 20,
  interests: 20,
  lifestyle: 15,
  languages: 10,
  longDistancePreference: 10,
  other: 5
}

export default function SpotCheck() {
  const toast = useToast()
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  const run = async () => {
    if (!a.trim() || !b.trim()) {
      toast.error('Enter both user IDs')
      return
    }
    setLoading(true)
    try {
      const r = await spotCheck(a.trim(), b.trim())
      setResult(r.data)
    } catch {
      toast.error('Spot check failed — check the user IDs')
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  const breakdown = result?.breakdown || {}

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Spot Check</h2>
          <p className="mt-0.5 text-sm text-slate-600">Manually evaluate compatibility breakdown between two members</p>
        </div>
      </div>

      {/* Inputs */}
      <div className="card p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs text-slate-600">User A ID</label>
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={a}
                onChange={(e) => setA(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 90"
                className="input-dark pl-9"
                inputMode="numeric"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-600">User B ID</label>
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={b}
                onChange={(e) => setB(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 73"
                className="input-dark pl-9"
                inputMode="numeric"
              />
            </div>
          </div>
        </div>
        <button onClick={run} disabled={loading} className="btn-primary mt-4 py-2 px-4 text-sm">
          <Crosshair size={15} /> {loading ? 'Checking…' : 'Run spot check'}
        </button>
      </div>

      {result && (
        <div className="space-y-4">
          {/* Summary */}
          <div className="card p-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1">
              <p className="text-xs uppercase tracking-wide text-slate-600">Compatibility score</p>
              <div className="mt-1 flex items-center gap-4">
                <span className={`text-4xl font-extrabold tabular-nums ${scoreTone(result.score)?.text}`}>{result.score}</span>
                <span className="text-sm text-slate-500">of 100</span>
              </div>
            </div>
            <div className="text-sm text-slate-700">
              <p><span className="text-slate-500">User A:</span> {result.userADisplayName} (ID {result.userAId})</p>
              <p><span className="text-slate-500">User B:</span> {result.userBDisplayName} (ID {result.userBId})</p>
            </div>
            <div className="rounded-xl border border-accent/20 bg-accent/5 px-4 py-3 text-xs text-slate-600 max-w-xs flex gap-2">
              <Info size={14} className="text-accent mt-0.5 shrink-0" />
              {result.note || 'Compatibility shows how closely stated preferences align.'}
            </div>
          </div>

          {/* Breakdown bars */}
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">Breakdown</h3>
            <div className="space-y-3">
              {Object.entries(breakdown).map(([key, val]) => (
                <BreakdownRow key={key} label={FACTOR_LABELS[key] || titleCase(key)} value={val} max={FACTOR_MAXES[key] || null} />
              ))}
            </div>
          </div>

          {/* Reasons */}
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Shared signals / reasons</h3>
            {result.reasons && result.reasons.length ? (
              <ul className="space-y-2">
                {result.reasons.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-success shrink-0" />
                    {r}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">No shared signals found.</p>
            )}
          </div>
        </div>
      )}

      {!result && !loading && (
        <div className="rounded-xl border border-line bg-ink-DEFAULT/40 px-4 py-6 text-center text-sm text-slate-500">
          Run a spot check to see the weighted breakdown between two members.
        </div>
      )}
    </div>
  )
}

function breakdownColor(v, max) {
  const pct = max ? (Number(v) / max) * 100 : Number(v)
  if (pct >= 70) return { bg: '#22C55E' }
  if (pct >= 50) return { bg: '#E84A3D' }
  if (pct >= 30) return { bg: '#F59E0B' }
  return { bg: '#EF4444' }
}

function scoreTone(v) {
  const val = Number(v) || 0
  if (val >= 70) return { text: 'text-success' }
  if (val >= 50) return { text: 'text-accent' }
  if (val >= 30) return { text: 'text-amber-600' }
  return { text: 'text-red-600' }
}

function BreakdownRow({ label, value, max }) {
  const val = Number(value) || 0
  const denom = max || 1
  const pct = Math.max(0, Math.min(100, (val / denom) * 100))
  const { bg } = breakdownColor(val, max)
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-700">{label}</span>
        <span className="text-slate-900 tabular-nums">{val}{max ? `/${max}` : ''}</span>
      </div>
      <div className="mt-1.5 h-2 rounded-full bg-ink-600 overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: bg }} />
      </div>
    </div>
  )
}
