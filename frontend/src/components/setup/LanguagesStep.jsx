import { useState } from 'react'
import LanguagePicker from '../LanguagePicker'
import { StepActions } from './StepActions'
import { AlertCircle } from 'lucide-react'

export default function LanguagesStep({ data, update, goBack, goNext }) {
  const [error, setError] = useState(null)

  const submit = (e) => {
    e.preventDefault()
    if (data.chosenLanguages.length === 0) return setError('Add at least one language.')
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
      <div className="rd-step__content">
        <div className="rd-stagger">
          <p className="lg-label">Languages you speak</p>
          <div className="lg-location">
            <LanguagePicker value={data.chosenLanguages} onChange={(v) => update('chosenLanguages', v)} />
          </div>
        </div>
      </div>

      <div className="rd-step__actions">
        <StepActions onBack={goBack} nextLabel="Next" />
      </div>
    </form>
  )
}
