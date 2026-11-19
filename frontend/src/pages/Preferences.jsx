import { useEffect, useState } from 'react'
import api from '../api/client'
import { Field, ErrorBanner, SuccessBanner, inputClass } from '../components/Form'
import { GEO_SCOPES, INTENTION_OPTIONS } from '../data/options'
import { Globe2, Heart, MapPin, Check, Loader2, Sparkles } from 'lucide-react'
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

  if (loading) return <div className="px-cine-card px-cine-empty" data-px-reveal><Loader2 className="h-8 w-8 animate-spin text-primary" /><h3>Loading preferences</h3><p>Preparing your connection settings.</p></div>

  return (
    <div className="px-cine-page">
      <ErrorBanner message={error} />
      <SuccessBanner message={success} />
      {dirty && !saving && (
        <p className="px-cine-card px-cine-list-item text-sm font-medium text-amber-700 ring-1 ring-amber-200" data-px-reveal>You have unsaved changes.</p>
      )}

      <form onSubmit={save} className="px-cine-section">
        <div className="px-cine-split">
          <div className="px-cine-section">
            <section className="px-cine-card px-cine-card--pad" data-px-reveal>
              <div className="px-cine-head">
                <div>
                  <span className="px-cine-badge"><Globe2 size={12} aria-hidden="true" /> Connection places</span>
                  <h2 className="px-cine-title" style={{ fontSize: 24, marginTop: 10 }}>Where do you want to connect?</h2>
                  <p className="px-cine-copy">Choose the places and communities where you want to meet people.</p>
                </div>
              </div>
              <div className="px-cine-grid px-cine-grid--tight" style={{ marginTop: 16 }}>
                {GEO_SCOPES.map((o) => {
                  const active = form.geoScopes.includes(o.value)
                  return (
                    <button key={o.value} type="button" onClick={() => toggleList('geoScopes', o.value)}
                      className={`flex items-center justify-between text-left rounded-xl px-4 py-3 text-sm font-medium transition border ${
                        active
                          ? 'bg-rose-600 text-white border-transparent shadow-sm'
                          : 'bg-white/80 text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}>
                      <span>{o.label}</span>
                      {active && <Check className="h-4 w-4" />}
                    </button>
                  )
                })}
              </div>
            </section>

            {form.geoScopes.includes('DIASPORA') && (
              <section className="px-cine-card px-cine-card--pad" data-px-reveal>
                <div className="px-cine-head">
                  <div>
                    <span className="px-cine-badge"><MapPin size={12} aria-hidden="true" /> Diaspora bridge</span>
                    <h3 className="px-cine-title" style={{ fontSize: 22, marginTop: 10 }}>Share your roots</h3>
                    <p className="px-cine-copy">Optional — tells us where you are and where your roots are, so we can introduce the right community.</p>
                  </div>
                </div>
                <div className="px-cine-form-fields" style={{ marginTop: 16 }}>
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
              </section>
            )}

            {form.geoScopes.includes('INTERCONTINENTAL') && (
              <section className="px-cine-card px-cine-card--pad" data-px-reveal>
                <div className="px-cine-head">
                  <div>
                    <span className="px-cine-badge"><Globe2 size={12} aria-hidden="true" /> Intercontinental</span>
                    <h3 className="px-cine-title" style={{ fontSize: 22, marginTop: 10 }}>Set your global mode</h3>
                  </div>
                </div>
                <div style={{ marginTop: 16 }}>
                  <Field label="Intercontinental mode">
                    <input value={form.intercontinentalMode} onChange={(e) => setForm({ ...form, intercontinentalMode: e.target.value })} placeholder="e.g. Africa ↔ Europe" maxLength={40} className={inputClass()} />
                  </Field>
                </div>
              </section>
            )}

            <section className="px-cine-card px-cine-card--pad" data-px-reveal>
              <div className="px-cine-head">
                <div>
                  <span className="px-cine-badge"><Heart size={12} aria-hidden="true" /> Intentions</span>
                  <h2 className="px-cine-title" style={{ fontSize: 24, marginTop: 10 }}>My intentions</h2>
                  <p className="px-cine-copy">Select what you are looking for so matches feel more meaningful.</p>
                </div>
              </div>
              <div className="px-cine-grid px-cine-grid--tight" style={{ marginTop: 16 }}>
                {INTENTION_OPTIONS.map((o) => {
                  const active = form.intentions.includes(o.value)
                  return (
                    <button key={o.value} type="button" onClick={() => toggleList('intentions', o.value)}
                      className={`flex items-center justify-between text-left rounded-xl px-4 py-3 text-sm font-medium transition border ${
                        active
                          ? 'bg-rose-600 text-white border-transparent shadow-sm'
                          : 'bg-white/80 text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}>
                      <span>{o.label}</span>
                      {active && <Check className="h-4 w-4" />}
                    </button>
                  )
                })}
              </div>
            </section>
          </div>

          <aside className="px-cine-section">
            <div className="px-cine-card px-cine-card--pad" data-px-reveal style={{ position: 'sticky', top: 12 }}>
              <span className="px-cine-badge"><Sparkles size={12} aria-hidden="true" /> Summary</span>
              <div className="px-cine-stat-strip" style={{ marginTop: 14 }}>
                <div className="px-cine-stat"><strong>{form.geoScopes.length}</strong><span>Places</span></div>
                <div className="px-cine-stat"><strong>{form.intentions.length}</strong><span>Intentions</span></div>
              </div>
              <p className="px-cine-copy" style={{ marginTop: 14 }}>
                {dirty ? 'You have unsaved changes.' : 'All changes saved.'}
              </p>
              <button
                type="submit"
                disabled={saving || !dirty}
                className="px-btn px-btn--red w-full justify-center"
                style={{ marginTop: 14 }}
              >
                {saving ? (<><Loader2 className="h-4 w-4 animate-spin" /> Saving...</>) : 'Save Preferences'}
              </button>
              <p className="text-xs text-slate-500" style={{ marginTop: 10 }}>Preferences help shape discovery and introductions across the platform.</p>
            </div>
          </aside>
        </div>
      </form>
    </div>
  )
}
