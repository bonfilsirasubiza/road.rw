import { useState } from 'react'
import { GENDER_OPTIONS } from '../../data/options'
import { StepActions } from './StepActions'
import { UserRound, Cake, HeartHandshake, PenLine, AlertCircle } from 'lucide-react'

const RELATIONSHIP_OPTIONS = [
  { value: 'SINGLE', label: 'Single' },
  { value: 'SINGLE_MOTHER', label: 'Single Mother' },
  { value: 'SINGLE_FATHER', label: 'Single Father' },
  { value: 'DIVORCED', label: 'Divorced' },
  { value: 'WIDOWED', label: 'Widowed' },
  { value: 'IN_A_RELATIONSHIP', label: 'In a Relationship' },
  { value: 'PREFER_NOT_TO_SAY', label: 'Prefer Not to Say' },
]

export default function PersonalInfoStep({ data, update, goBack, goNext }) {
  const [errors, setErrors] = useState({})

  const validate = () => {
    const e = {}
    if (!data.gender) e.gender = 'Required'
    if (!data.dob) e.dob = 'Required'
    else {
      const age = Math.floor((Date.now() - new Date(data.dob).getTime()) / (365.25 * 24 * 3600 * 1000))
      if (age < 18) e.dob = 'Must be 18+'
    }
    return e
  }

  const submit = (e) => {
    e.preventDefault()
    const v = validate()
    setErrors(v)
    if (Object.keys(v).length) return
    goNext()
  }

  const hasError = !!(errors.gender || errors.dob)
  const age = data.dob
    ? Math.floor((Date.now() - new Date(data.dob).getTime()) / (365.25 * 24 * 3600 * 1000))
    : null

  return (
    <form onSubmit={submit} noValidate>
      {hasError && (
        <div key={Object.values(errors)[0]} className="lg-status error rd-banner" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{Object.values(errors)[0]}</span>
        </div>
      )}

      <div className="rd-step__content aj-section">
        <div className="rd-stagger lg-grid aj-option-grid">
          <div>
            <label className="lg-label" htmlFor="setup-gender">Gender</label>
            <div className={`lg-field ${errors.gender ? 'invalid' : ''}`}>
              <UserRound className="lg-field-icon" aria-hidden="true" />
              <select id="setup-gender" value={data.gender} onChange={(e) => update('gender', e.target.value)}>
                {GENDER_OPTIONS.map((g) => (
                  <option key={g.value} value={g.value}>{g.label}</option>
                ))}
              </select>
            </div>
            {errors.gender && <p className="lg-error"><AlertCircle size={13} aria-hidden="true" /> {errors.gender}</p>}
          </div>

          <div>
            <label className="lg-label" htmlFor="setup-dob">Date of Birth</label>
            <div className={`lg-field ${errors.dob ? 'invalid' : ''}`}>
              <Cake className="lg-field-icon" aria-hidden="true" />
              <input
                id="setup-dob"
                type="date"
                value={data.dob}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => update('dob', e.target.value)}
              />
            </div>
            {errors.dob ? (
              <p className="lg-error"><AlertCircle size={13} aria-hidden="true" /> {errors.dob}</p>
            ) : age !== null ? (
              <p className="mt-1.5 text-[11px] text-[var(--mute)]">Age: {age}</p>
            ) : null}
          </div>

          <div className="sm:col-span-2">
            <label className="lg-label" htmlFor="setup-relationship">Personal Situation</label>
            <div className="lg-field">
              <HeartHandshake className="lg-field-icon" aria-hidden="true" />
              <select
                id="setup-relationship"
                value={data.relationshipStatus || ''}
                onChange={(e) => update('relationshipStatus', e.target.value)}
              >
                <option value="">Select your situation</option>
                {RELATIONSHIP_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="lg-label" htmlFor="setup-bio">Bio <span className="font-normal normal-case tracking-normal text-[var(--mute)]">(optional)</span></label>
            <div className="lg-field lg-textarea">
              <PenLine className="lg-field-icon" aria-hidden="true" />
              <textarea
                id="setup-bio"
                value={data.bio || ''}
                onChange={(e) => update('bio', e.target.value)}
                placeholder="Tell us a little about yourself…"
                maxLength={200}
                rows={3}
              />
            </div>
            <p className="mt-1.5 text-right text-[11px] text-[var(--mute)]">{data.bio ? data.bio.length : 0}/200</p>
          </div>
        </div>
      </div>

      <div className="rd-step__actions">
        <StepActions onBack={goBack} nextLabel="Continue" />
      </div>
    </form>
  )
}
