import { useState } from 'react'
import { INTENTION_OPTIONS, GEO_SCOPES } from '../../data/options'
import { StepActions } from './StepActions'
import { Check, Heart, Globe2, MapPin, Flag, AlertCircle } from 'lucide-react'

const DIASPORA_TAGS = [
  { label: 'United Kingdom' },
  { label: 'United States' },
  { label: 'Canada' },
  { label: 'Germany' },
  { label: 'France' },
  { label: 'Netherlands' },
  { label: 'Belgium' },
  { label: 'Gulf' },
  { label: 'East Africa' },
  { label: 'West Africa' },
  { label: 'Southern Africa' },
  { label: 'Europe' },
  { label: 'North America' },
  { label: 'Australia' },
]

function getIconName(tag) {
  const icons = {
    'United Kingdom': 'Flag',
    'United States': 'Flag',
    'Canada': 'Flag',
    'Germany': 'Flag',
    'France': 'Flag',
    'Netherlands': 'Flag',
    'Belgium': 'Flag',
    'Gulf': 'Globe',
    'East Africa': 'MapPin',
    'West Africa': 'MapPin',
    'Southern Africa': 'MapPin',
    'Europe': 'Globe',
    'North America': 'Globe',
    'Australia': 'MapPin',
  }
  return icons[tag] || 'MapPin'
}

const DIASPORA_ICONS = { Flag, Globe: Globe2, MapPin }

function DiasporaIcon({ name, ...props }) {
  const Icon = DIASPORA_ICONS[name] || MapPin
  return <Icon {...props} />
}

function Chip({ active, onClick, children }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`lg-chip aj-chip ${active ? 'on' : ''}`}>
      {active && <Check size={13} strokeWidth={3} aria-hidden="true" />}
      {children}
    </button>
  )
}

export default function PreferencesStep({ data, updatePreferences, goBack, goNext }) {
  const [error, setError] = useState(null)
  const [diasporaQuery, setDiasporaQuery] = useState('')
  const p = data.preferences

  const toggleMulti = (list, val) =>
    list.includes(val) ? list.filter((x) => x !== val) : [...list, val]

  const diasporaSelected = (p.diasporaConnect || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  const toggleDiaspora = (tag) => {
    const next = diasporaSelected.includes(tag)
      ? diasporaSelected.filter((x) => x !== tag)
      : [...diasporaSelected, tag]
    updatePreferences('diasporaConnect', next.join(', ').slice(0, 300))
  }

  const visibleDiasporaTags = DIASPORA_TAGS.filter((tag) =>
    tag.label.toLowerCase().includes(diasporaQuery.trim().toLowerCase()),
  )

  const submit = (e) => {
    e.preventDefault()
    if (p.intentions.length === 0) return setError('Select at least one intention.')
    if (p.geoScopes.length === 0) return setError('Select at least one connection preference.')
    setError(null)
    goNext()
  }

  const showDiaspora = p.geoScopes.includes('DIASPORA')
  const showIntercontinental = p.geoScopes.includes('INTERCONTINENTAL')

  return (
    <form onSubmit={submit} noValidate>
      {error && (
        <div key={error} className="lg-status error rd-banner" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="rd-step__content aj-section">
        <div className="rd-stagger lg-grid aj-option-grid aj-preferences-grid">
          <div className="aj-option">
            <span className="aj-option-icon"><Heart size={16} aria-hidden="true" /></span>
            <div className="min-w-0 flex-1">
              <p className="lg-label">My intentions</p>
              <div className="lg-chips aj-chip-cloud mt-1.5">
                {INTENTION_OPTIONS.map((o) => (
                  <Chip key={o.value} active={p.intentions.includes(o.value)} onClick={() => updatePreferences('intentions', toggleMulti(p.intentions, o.value))}>
                    {o.label}
                  </Chip>
                ))}
              </div>
            </div>
          </div>

          <div className="aj-option">
            <span className="aj-option-icon"><Globe2 size={16} aria-hidden="true" /></span>
            <div className="min-w-0 flex-1">
              <p className="lg-label">Where to connect</p>
              <div className="lg-chips aj-chip-cloud mt-1.5">
                {GEO_SCOPES.map((o) => (
                  <Chip key={o.value} active={p.geoScopes.includes(o.value)} onClick={() => updatePreferences('geoScopes', toggleMulti(p.geoScopes, o.value))}>
                    {o.label}
                  </Chip>
                ))}
              </div>
            </div>
          </div>
        </div>

        {(showDiaspora || showIntercontinental) && (
          <div className="lg-notice rd-panel mt-3 items-start">
            <MapPin size={16} className="mt-0.5" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--ink)]">
                {showDiaspora ? 'Diaspora Bridge' : 'Intercontinental'}
              </p>
              <p className="mb-2.5 mt-1 text-xs leading-relaxed text-[var(--mute)]">
                {showDiaspora
                  ? 'Optional — tells us where you are and where your roots are, so we can introduce the right community.'
                  : 'Optional — how you like to bridge continents.'}
              </p>
              <datalist id="diaspora-places">
                {DIASPORA_TAGS.map((place) => <option key={place.label} value={place.label} />)}
              </datalist>
              <div className="lg-grid">
                {showDiaspora && (
                  <>
                    <div>
                      <label className="lg-label" htmlFor="diaspora-live">I live in</label>
                      <div className="lg-field">
                        <input id="diaspora-live" list="diaspora-places" value={p.diasporaLive} onChange={(e) => updatePreferences('diasporaLive', e.target.value)} placeholder="Search, e.g. United Kingdom" maxLength={120} />
                      </div>
                    </div>
                    <div>
                      <label className="lg-label" htmlFor="diaspora-origin">My origin is</label>
                      <div className="lg-field">
                        <input id="diaspora-origin" list="diaspora-places" value={p.diasporaOrigin} onChange={(e) => updatePreferences('diasporaOrigin', e.target.value)} placeholder="Search, e.g. Ghana" maxLength={120} />
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="lg-label" htmlFor="diaspora-search">I want to connect with</label>
                      <div className="lg-field">
                        <input
                          id="diaspora-search"
                          value={diasporaQuery}
                          onChange={(e) => setDiasporaQuery(e.target.value)}
                          placeholder="Search countries, regions or communities"
                          maxLength={120}
                        />
                      </div>
                      <div className="lg-chips aj-chip-cloud mt-2" role="group" aria-label="Diaspora connection choices">
                        {visibleDiasporaTags.map((tag) => (
                          <Chip
                            key={tag.label}
                            active={diasporaSelected.includes(tag.label)}
                            onClick={() => toggleDiaspora(tag.label)}
                          >
                            <span className="flex items-center gap-1">
                              <DiasporaIcon name={getIconName(tag.label)} size={13} aria-hidden="true" />
                              {tag.label}
                            </span>
                          </Chip>
                        ))}
                        {diasporaSelected.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setDiasporaQuery('')
                              updatePreferences('diasporaConnect', '')
                            }}
                            className="lg-link border-0 bg-transparent px-1 py-1 text-[11px]"
                            aria-label="Clear all selections"
                          >
                            Clear all
                          </button>
                        )}
                      </div>
                      {diasporaSelected.length > 0 && (
                        <p className="mt-1.5 text-[11px] text-[var(--mute)]">
                          Selected: {diasporaSelected.join(', ')}
                        </p>
                      )}
                    </div>
                  </>
                )}
                {showIntercontinental && (
                  <div className="sm:col-span-2">
                    <label className="lg-label" htmlFor="intercontinental-mode">Intercontinental mode</label>
                    <div className="lg-field">
                      <input id="intercontinental-mode" value={p.intercontinentalMode} onChange={(e) => updatePreferences('intercontinentalMode', e.target.value)} placeholder="e.g. Africa ↔ Europe" maxLength={40} />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="rd-step__actions">
        <StepActions onBack={goBack} nextLabel="Next" />
      </div>
    </form>
  )
}
