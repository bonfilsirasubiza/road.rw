import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Layout, Save, RotateCcw, Check, AlertCircle, Eye, Palette, Type,
  Megaphone, Settings2, Loader2,
} from 'lucide-react'
import { getSiteSettings, updateSiteSettings, resetSiteSettings } from '../../../api/admin'

/**
 * SuperAdmin control over the public landing page.
 *
 * Renders one control per definition the backend publishes, so a new setting
 * added on the server appears here automatically with no change to this file.
 * The live preview is the reason this screen exists: copy edits are invisible
 * until they reach the page, so the headline, hero visibility and section
 * toggles are reflected as you type rather than after a save-and-reload.
 */

const GROUP_META = {
  HERO: { label: 'Hero', Icon: Megaphone, blurb: 'The first thing a visitor sees.' },
  BRAND: { label: 'Branding', Icon: Palette, blurb: 'Name, logo and platform colours.' },
  LAYOUT: { label: 'Layout', Icon: Settings2, blurb: 'Which sections the landing page shows.' },
  SOCIAL: { label: 'Social & contact', Icon: Type, blurb: 'Links shown in the footer and on contact.' },
}

const TYPE_LABEL = {
  TEXT: 'Short text',
  BOOLEAN: 'On / off',
  COLOR: 'Colour',
  IMAGE: 'Image URL',
  NUMBER: 'Number',
}

export default function AdminLandingContent() {
  const [definitions, setDefinitions] = useState([])
  const [draft, setDraft] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [dirtyKeys, setDirtyKeys] = useState(() => new Set())

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    getSiteSettings()
      .then((res) => {
        const defs = res.data?.definitions || []
        setDefinitions(defs)
        setDraft(res.data?.values || {})
        setDirtyKeys(new Set())
      })
      .catch((e) => setError(e.response?.data?.message || 'Could not load landing content.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const groups = useMemo(() => {
    const byGroup = new Map()
    for (const def of definitions) {
      const g = def.group || 'GENERAL'
      if (!byGroup.has(g)) byGroup.set(g, [])
      byGroup.get(g).push(def)
    }
    // Keep the authored order; anything unrecognised lands last.
    return [...byGroup.entries()].map(([id, defs]) => ({
      id,
      ...(GROUP_META[id] || { label: id, Icon: Settings2, blurb: '' }),
      defs,
    }))
  }, [definitions])

  const dirtyCount = dirtyKeys.size

  const setValue = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setDirtyKeys((prev) => {
      const next = new Set(prev)
      next.add(key)
      return next
    })
    setSaved(false)
  }

  const save = async () => {
    if (dirtyCount === 0) return
    setSaving(true)
    setError('')
    // Only send what actually changed, so the audit trail records a real diff
    // rather than a full-object overwrite on every save.
    const payload = {}
    for (const key of dirtyKeys) payload[key] = draft[key]
    try {
      await updateSiteSettings(payload)
      setDirtyKeys(new Set())
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch (e) {
      setError(e.response?.data?.message || 'Could not save your changes.')
    } finally {
      setSaving(false)
    }
  }

  const resetKeys = async (keys) => {
    setResetting(true)
    setError('')
    try {
      await resetSiteSettings(keys)
      // The reset endpoint replies with only the keys it touched, so re-read the
      // full definition set to pick up the restored defaults and timestamps.
      await load()
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch (e) {
      setError(e.response?.data?.message || 'Could not reset those settings.')
    } finally {
      setResetting(false)
    }
  }

  const heroEnabled = draft['landing.heroEnabled'] !== false
  const headline = draft['landing.heroHeadline'] || 'Your headline'
  const sub = draft['landing.heroSubheadline'] || ''
  const primaryCta = draft['landing.heroPrimaryCta'] || 'Create account'
  const secondaryCta = draft['landing.heroSecondaryCta'] || 'Sign in'

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-400">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading landing content…
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
            <Layout className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 lg:text-2xl">
              Landing Page
            </h1>
            <p className="text-xs text-slate-500">
              Edit the copy and layout of the public landing page. Changes apply to everyone immediately.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {dirtyCount > 0 && (
            <button
              onClick={load}
              className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Discard {dirtyCount} change{dirtyCount === 1 ? '' : 's'}
            </button>
          )}
          <button
            onClick={save}
            disabled={saving || dirtyCount === 0}
            className="inline-flex items-center gap-2 rounded-2xl bg-accent-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary/25 transition hover:shadow-primary/40 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {saving ? 'Saving…' : saved ? 'Saved' : 'Save changes'}
          </button>
        </div>
      </header>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Editor */}
        <div className="space-y-6">
          {groups.map(({ id, label, Icon, blurb, defs }) => (
            <section key={id} className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-100">
              <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 text-slate-600">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">{label}</h2>
                  {blurb && <p className="text-[11px] text-slate-400">{blurb}</p>}
                </div>
              </div>

              <div className="divide-y divide-slate-50">
                {defs.map((def) => (
                  <SettingRow
                    key={def.key}
                    def={def}
                    value={draft[def.key]}
                    dirty={dirtyKeys.has(def.key)}
                    disabled={resetting}
                    onChange={(v) => setValue(def.key, v)}
                    onReset={() => resetKeys([def.key])}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Live preview */}
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-100">
            <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
              <Eye className="h-4 w-4 text-slate-400" />
              <span className="text-xs font-bold text-slate-700">Live preview</span>
              {dirtyCount > 0 && (
                <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                  Unsaved
                </span>
              )}
            </div>

            {heroEnabled ? (
              <div className="px-5 py-8 text-center">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                  {draft['brand.name'] || 'ROAD.rw'}
                </p>
                <p className="mt-2 text-lg font-extrabold leading-tight tracking-tight text-slate-900">
                  {headline}
                </p>
                {sub && <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{sub}</p>}
                <div className="mt-4 flex items-center justify-center gap-2">
                  <span className="rounded-full bg-accent-gradient px-4 py-1.5 text-[11px] font-semibold text-white shadow-sm shadow-primary/25">
                    {primaryCta}
                  </span>
                  <span className="rounded-full border border-slate-200 px-4 py-1.5 text-[11px] font-semibold text-slate-600">
                    {secondaryCta}
                  </span>
                </div>
              </div>
            ) : (
              <div className="px-5 py-8 text-center text-xs text-slate-400">
                Hero is switched off — visitors land on the section below it.
              </div>
            )}

            <div className="space-y-1.5 border-t border-slate-100 px-5 py-4">
              {[
                ['layout.showStatsSection', 'Stats section'],
                ['layout.showEventsSection', 'Events section'],
                ['layout.showCommunitySection', 'Community section'],
              ].map(([key, name]) => (
                <div key={key} className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">{name}</span>
                  <span
                    className={`font-bold ${draft[key] === false ? 'text-slate-400' : 'text-emerald-600'}`}
                  >
                    {draft[key] === false ? 'Hidden' : 'Visible'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

function SettingRow({ def, value, dirty, disabled, onChange, onReset }) {
  const id = `setting-${def.key}`

  return (
    <div className={`px-5 py-4 ${dirty ? 'bg-amber-50/40' : ''}`}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <label htmlFor={id} className="block text-sm font-semibold text-slate-800">
            {def.label}
          </label>
          <p className="truncate text-[11px] text-slate-400">
            {def.key} · {TYPE_LABEL[def.type] || def.type}
            {def.isDefault ? '' : ' · edited'}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {dirty && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
              Changed
            </span>
          )}
          {!def.isDefault && (
            <button
              onClick={onReset}
              disabled={disabled}
              title="Reset to default"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {def.type === 'BOOLEAN' ? (
        <button
          id={id}
          type="button"
          role="switch"
          aria-checked={value !== false}
          onClick={() => onChange(value === false)}
          className={`relative h-6 w-11 rounded-full transition ${value !== false ? 'bg-accent-gradient' : 'bg-slate-200'}`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${value !== false ? 'left-[22px]' : 'left-0.5'}`}
          />
        </button>
      ) : def.type === 'COLOR' ? (
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={value || '#000000'}
            onChange={(e) => onChange(e.target.value)}
            className="h-10 w-14 cursor-pointer rounded-xl border border-slate-200 bg-white p-1"
            aria-label={`${def.label} colour picker`}
          />
          <input
            id={id}
            type="text"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={def.default || '#000000'}
            className="rd-num flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      ) : (
        <input
          id={id}
          type="text"
          value={value ?? ''}
          placeholder={def.default ?? ''}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      )}
    </div>
  )
}