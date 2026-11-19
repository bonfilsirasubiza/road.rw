import { useState } from 'react'
import { BRING_OPTIONS } from '../../data/options'
import InterestPicker from '../InterestPicker'
import { StepActions } from './StepActions'
import { Check, Sparkles, Compass, AlertCircle } from 'lucide-react'

export default function InterestsStep({ data, update, goBack, goNext }) {
  const [error, setError] = useState(null)

  const submit = (e) => {
    e.preventDefault()
    if (data.interests.length < 3) return setError('Choose at least 3 interests so we can match you well.')
    if (!data.whatBringsYouHere) return setError('Select what brings you here.')
    setError(null)
    goNext()
  }

  return (
    <form onSubmit={submit} noValidate>
      {error && (
        <div key={error} className="lg-status error rd-banner" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="rd-step__content aj-section">
        <div className="rd-stagger">
          <p className="lg-label flex items-center gap-1.5">
            <Sparkles size={13} aria-hidden="true" /> Your interests
            <span className="font-normal normal-case tracking-normal text-[var(--mute)]">(choose at least 3)</span>
          </p>
          <div className="aj-interest-picker">
            <InterestPicker value={data.interests} onChange={(v) => update('interests', v)} collapseAfter={10} />
          </div>

          <p className="lg-label aj-interest-label flex items-center gap-1.5">
            <Compass size={13} aria-hidden="true" /> What brings you here?
            <span className="font-normal normal-case tracking-normal text-[var(--mute)]">(one)</span>
          </p>
          <div className="lg-chips aj-chip-cloud">
            {BRING_OPTIONS.map((o) => {
              const on = data.whatBringsYouHere === o.value
              return (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => update('whatBringsYouHere', o.value)}
                  aria-pressed={on}
                  className={`lg-chip aj-chip ${on ? 'on' : ''}`}
                >
                  {on && <Check size={13} strokeWidth={3} aria-hidden="true" />}
                  {o.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="rd-step__actions">
        <StepActions onBack={goBack} nextLabel="Next" />
      </div>
    </form>
  )
}
