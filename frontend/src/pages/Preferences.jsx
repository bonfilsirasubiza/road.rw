import { useEffect, useState } from 'react'
import api from '../api/client'
import { Field, ErrorBanner, SuccessBanner, inputClass } from '../components/Form'
import { GEO_SCOPES, INTENTION_OPTIONS } from '../data/options'
import { Globe2, Heart, MapPin, Check, Loader2 } from 'lucide-react'
import { useToast } from '../context/ToastContext'

const EMPTY_FORM = {
  geoScopes: [],
  intentions: [],
  diasporaLive: '',
  diasporaOrigin: '',
  diasporaConnect: '',
  intercontinentalMode: ''
}

function formFromPreference(p) {
  return {
    geoScopes: p?.geoScopes || [],
    intentions: p?.intentions || [],
    diasporaLive: p?.diasporaLive || '',
    diasporaOrigin: p?.diasporaOrigin || '',
    diasporaConnect: p?.diasporaConnect || '',
    intercontinentalMode: p?.intercontinentalMode || ''
  }
}

export default function Preferences() {
  const toast = useToast()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [savedSnapshot, setSavedSnapshot] = useState(JSON.stringify(EMPTY_FORM))
  const dirty = JSON.stringify(form) !== savedSnapshot

  useEffect(() => {
    api
      .get('/me/profile')
      .then((res) => {
        const next = formFromPreference(res.data.preference)
        setForm(next)
        setSavedSnapshot(JSON.stringify(next))
      })
      .catch(() => setError('Failed to load preferences.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!dirty) return undefined
    const warn = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const toggleList = (field, val) => {
    const list = form[field]
    setForm({ ...form, [field]: list.includes(val) ? list.filter((x) => x !== val) : [...list, val] })
  }

  const save = async (e) => {
    if (e) e.preventDefault()
    if (form.geoScopes.length === 0) {
      setError('Choose at least one place you want to connect.')
      setSuccess(null)
      return
    }
    setSaving(true)
    setError(null)
    setSuccess(null)
    try {
      const res = await api.patch('/me/preferences', {
        geoScopes: form.geoScopes,
        intentions: form.intentions,
        diasporaLive: form.diasporaLive || null,
        diasporaOrigin: form.diasporaOrigin || null,
        diasporaConnect: form.diasporaConnect || null,
        intercontinentalMode: form.intercontinentalMode || null
      })
      const next = formFromPreference(res.data.preference)
      setForm(next)
      setSavedSnapshot(JSON.stringify(next))
      setSuccess('Preferences updated successfully!')
      toast?.success?.('Preferences updated successfully!')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update preferences.')
      toast?.error?.(err.response?.data?.message || 'Failed to update preferences.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="max-w-3xl mx-auto px-6 py-10 text-center text-slate-400">Loading preferences...</div>

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">Preferences</h1>
        <p className="text-slate-600">Control where you want to connect, what you're looking for, and your global matching preferences.</p>
      </div>

      <ErrorBanner message={error} />
      <SuccessBanner message={success} />
      {dirty && !saving && (
        <p className="mb-4 text-sm text-amber-600 font-medium">You have unsaved changes.</p>
      )}

      <form onSubmit={save} className="bg-white rounded-2xl border border-slate-200/80 shadow-md p-6 sm:p-8 space-y-8">
        <div>
          <p className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Globe2 className="h-4 w-4" strokeWidth={2.2} />
            </span>
            Where do you want to connect?
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {GEO_SCOPES.map((o) => {
              const active = form.geoScopes.includes(o.value)
              return (
                <button key={o.value} type="button" onClick={() => toggleList('geoScopes', o.value)}
                  className={`flex items-center justify-between text-left rounded-xl px-4 py-3 text-sm font-medium transition ${
                    active
                      ? 'bg-rose-600 text-white shadow-sm border-transparent'
                      : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}>
                  <span>{o.label}</span>
                  {active && <Check className="h-4 w-4" />}
                </button>
              )
            })}
          </div>
        </div>

        {form.geoScopes.includes('DIASPORA') && (
          <div className="rounded-2xl border border-[#E11D2E]/15 bg-[#E11D2E]/[0.04] p-5">
            <div className="mb-4">
              <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E11D2E]/10 text-[#E11D2E]">
                  <MapPin className="h-3.5 w-3.5" strokeWidth={2.2} />
                </span>
                Diaspora Bridge
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Optional — tells us where you are and where your roots are, so we can introduce the right community.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="I live in">
                <input value={form.diasporaLive} onChange={(e) => setForm({ ...form, diasporaLive: e.target.value })} placeholder="e.g. United Kingdom" maxLength={120} className={inputClass()} />
              </Field>
              <Field label="My origin is">
                <input value={form.diasporaOrigin} onChange={(e) => setForm({ ...form, diasporaOrigin: e.target.value })} placeholder="e.g. Ghana" maxLength={120} className={inputClass()} />
              </Field>
              <div className="sm:col-span-2">
                <Field label="I want to connect with">
                  <input value={form.diasporaConnect} onChange={(e) => setForm({ ...form, diasporaConnect: e.target.value })} placeholder="e.g. people from Ghana" maxLength={300} className={inputClass()} />
                </Field>
              </div>
            </div>
          </div>
        )}

        {form.geoScopes.includes('INTERCONTINENTAL') && (
          <div className="rounded-2xl border border-[#E11D2E]/15 bg-[#E11D2E]/[0.04] p-5">
            <p className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E11D2E]/10 text-[#E11D2E]">
                <Globe2 className="h-3.5 w-3.5" strokeWidth={2.2} />
              </span>
              Intercontinental
            </p>
            <Field label="Intercontinental mode">
              <input value={form.intercontinentalMode} onChange={(e) => setForm({ ...form, intercontinentalMode: e.target.value })} placeholder="e.g. Africa ↔ Europe" maxLength={40} className={inputClass()} />
            </Field>
          </div>
        )}

        <div>
          <p className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Heart className="h-4 w-4" strokeWidth={2.2} />
            </span>
            My Intentions
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {INTENTION_OPTIONS.map((o) => {
              const active = form.intentions.includes(o.value)
              return (
                <button key={o.value} type="button" onClick={() => toggleList('intentions', o.value)}
                  className={`flex items-center justify-between text-left rounded-xl px-4 py-3 text-sm font-medium transition ${
                    active
                      ? 'bg-rose-600 text-white shadow-sm border-transparent'
                      : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}>
                  <span>{o.label}</span>
                  {active && <Check className="h-4 w-4" />}
                </button>
              )
            })}
          </div>
        </div>

        <div className="sticky bottom-4 bg-white/95 backdrop-blur border border-slate-200 rounded-xl p-4 shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-sm text-slate-600">
            {dirty ? 'You have unsaved changes' : 'All changes saved'}
          </p>
          <button
            type="submit"
            disabled={saving || !dirty}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {saving ? (<><Loader2 className="h-4 w-4 animate-spin" /> Saving...</>) : 'Save Preferences'}
          </button>
        </div>
      </form>
    </div>
  )
}