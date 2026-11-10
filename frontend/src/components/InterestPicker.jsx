import { useCallback, useEffect, useMemo, useState } from 'react'
import { Search, Plus, X, Loader2, AlertCircle, RefreshCw, Sparkles, ChevronDown } from 'lucide-react'
import api from '../api/client'

/**
 * Multi-select interest picker used by registration and the profile setup flow.
 *
 * Two failure modes used to make this step unusable rather than merely dull:
 * a failed `/interests` call left a bare "+ New" button with no way to retry,
 * and a large catalogue rendered as one undifferentiated wall of pills. Both are
 * handled here — load failures are recoverable in place, and the catalogue is
 * searchable with a visible selection count.
 */
export default function InterestPicker({ value = [], onChange, collapseAfter }) {
  const [interests, setInterests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [query, setQuery] = useState('')
  const [moreOpen, setMoreOpen] = useState(false)
  const [moreQuery, setMoreQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState(null)

  // The parent owns the selection; normalise defensively so a missing array
  // can never turn a click into a crash mid-registration.
  const selected = useMemo(
    () => (Array.isArray(value) ? value : []),
    [value],
  )

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get('/interests')
      // The endpoint may return either a bare array or a { data: [...] } body
      // depending on the API version in play.
      const list = Array.isArray(res.data) ? res.data : res.data?.data
      setInterests(Array.isArray(list) ? list : [])
    } catch (err) {
      setInterests([])
      // Surface the interceptor's reason ("Cannot reach the server…" or
      // "Request failed (401)") instead of a bare "Could not load interests.",
      // which hides whether this is a network, auth or server fault.
      setError(err?.message || 'Could not load interests.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const toggle = (name) => {
    const next = new Set(selected)
    if (next.has(name)) next.delete(name)
    else next.add(name)
    onChange(Array.from(next))
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q) return interests.filter((i) => i.name?.toLowerCase().includes(q))
    if (collapseAfter && interests.length > collapseAfter) return interests.slice(0, collapseAfter)
    return interests
  }, [interests, query, collapseAfter])

  const moreFiltered = useMemo(() => {
    const q = moreQuery.trim().toLowerCase()
    if (!q) return interests
    return interests.filter((i) => i.name?.toLowerCase().includes(q))
  }, [interests, moreQuery])

  const openModal = () => {
    setNewName('')
    setCreateError(null)
    setModalOpen(true)
  }

  const create = async (e) => {
    e.preventDefault()
    const name = newName.trim()
    if (!name) {
      setCreateError('Interest name is required.')
      return
    }
    setCreating(true)
    setCreateError(null)
    try {
      await api.post('/interests', { name })
      const reload = await api.get('/interests')
      const list = Array.isArray(reload.data) ? reload.data : reload.data?.data
      setInterests(Array.isArray(list) ? list : interests)
      const next = new Set(selected)
      next.add(name)
      onChange(Array.from(next))
      setModalOpen(false)
      setQuery('')
    } catch (err) {
      setCreateError(err.response?.data?.message || 'Could not create interest.')
    } finally {
      setCreating(false)
    }
  }

  const chip = (isOn) =>
    `rd-chip px-3 py-1.5 rounded-full border text-sm transition ${
      isOn
        ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
        : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:bg-brand-50'
    }`

  return (
    <div>
      {/* Search + count, hidden while loading or on a hard failure */}
      {!loading && !error && interests.length > 6 && (
        <div className="mb-3 flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search interests..."
              aria-label="Search interests"
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <span className="shrink-0 text-xs font-medium tabular-nums text-slate-500">
            {selected.length} selected
          </span>
        </div>
      )}

      {loading && (
        <p className="flex items-center gap-2 text-xs text-slate-400">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          Loading interests...
        </p>
      )}

      {/* Recoverable failure — never leave the step as a dead "+ New" button */}
      {error && !loading && (
        <div className="rd-note flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
          <p className="flex-1 text-xs text-red-700">{error}</p>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-700 transition hover:bg-red-100"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {!loading && !error && visible.length === 0 && (
        <p className="text-xs text-slate-400">
          {interests.length === 0
            ? 'No interests available yet — create the first one below.'
            : `No interests match "${query}".`}
        </p>
      )}

      {!loading && !error && visible.length > 0 && (
        <div className="rd-chips flex flex-wrap gap-2">
          {visible.map((i) => {
            const isOn = selected.includes(i.name)
            return (
              <button
                key={i.id ?? i.name}
                type="button"
                onClick={() => toggle(i.name)}
                aria-pressed={isOn}
                className={chip(isOn)}
              >
                {i.name}
              </button>
            )
          })}
        </div>
      )}

      {/* Selected chips, so the choice is obvious even with a long catalogue */}
      {selected.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-brand-500" aria-hidden="true" />
          {selected.map((name) => (
            <span
              key={name}
              className="rd-chip-sel inline-flex items-center gap-1 rounded-full bg-brand-50 py-0.5 pl-2.5 pr-1 text-xs font-medium text-brand-700 ring-1 ring-brand-200"
            >
              {name}
              <button
                type="button"
                onClick={() => toggle(name)}
                aria-label={`Remove ${name}`}
                className="rounded-full p-0.5 transition hover:bg-brand-200"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {collapseAfter && !query && interests.length > collapseAfter && (
          <button
            type="button"
            onClick={() => { setMoreQuery(''); setMoreOpen(true) }}
            className="rd-btn inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
          >
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            More ({interests.length - collapseAfter})
          </button>
        )}
        <button
          type="button"
          onClick={openModal}
          className="rd-btn inline-flex items-center gap-1 rounded-lg border border-dashed border-brand-400 px-3 py-1.5 text-sm text-brand-600 transition hover:bg-brand-50"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          New
        </button>
      </div>

      {/* Overlay grid so a long catalogue never stretches the page. */}
      {moreOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="All interests">
          <div className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-slate-900">All interests</h3>
              <button type="button" onClick={() => setMoreOpen(false)} aria-label="Close" className="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                autoFocus
                value={moreQuery}
                onChange={(e) => setMoreQuery(e.target.value)}
                placeholder="Search interests..."
                aria-label="Search all interests"
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
              />
            </div>
            <div className="rd-chips flex flex-1 flex-wrap content-start gap-2 overflow-auto">
              {moreFiltered.map((i) => {
                const isOn = selected.includes(i.name)
                return (
                  <button key={i.id ?? i.name} type="button" onClick={() => toggle(i.name)} aria-pressed={isOn} className={chip(isOn)}>
                    {i.name}
                  </button>
                )
              })}
              {moreFiltered.length === 0 && <p className="text-sm text-slate-400">No interests match &ldquo;{moreQuery}&rdquo;.</p>}
            </div>
            <button type="button" onClick={() => setMoreOpen(false)} className="mt-4 w-full rounded-xl bg-accent-gradient py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/20">
              Done — {selected.length} selected
            </button>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="mb-4 text-lg font-bold text-slate-900">Create New Interest</h3>
            {createError && <p className="mb-3 text-xs text-red-500">{createError}</p>}
            <form onSubmit={create}>
              <label className="mb-1 block text-sm font-medium text-slate-700">Interest Name</label>
              <input
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Enter interest..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand-500"
              />
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-lg bg-slate-100 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-[2] rounded-lg bg-brand-600 py-2.5 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-60"
                >
                  {creating ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}