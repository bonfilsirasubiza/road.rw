import { useState } from 'react'
import { GENDER_LABELS, BRING_YOU_HERE_LABELS, INTENTION_LABELS, GEO_SCOPE_LABELS } from '../../data/options'
import { StepActions } from './StepActions'
import { Pencil, AlertCircle } from 'lucide-react'

function EditLink({ onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="lg-link inline-flex flex-none items-center gap-1 border-0 bg-transparent p-0 text-[10px] font-bold uppercase tracking-wide"
      aria-label={`Edit ${label}`}
    >
      <Pencil size={11} aria-hidden="true" /> Edit
    </button>
  )
}

function Row({ label, value, onEdit, wrap = false }) {
  return (
    <div className="row aj-review-row">
      <dt>{label}</dt>
      <dd
        className="flex items-center justify-end gap-2"
        style={wrap ? { whiteSpace: 'normal', overflow: 'visible' } : undefined}
      >
        <span className={wrap ? 'min-w-0' : 'min-w-0 truncate'} title={typeof value === 'string' ? value : undefined}>
          {value}
        </span>
        {onEdit && <EditLink onClick={onEdit} label={label} />}
      </dd>
    </div>
  )
}

export default function FinalReviewStep({ data, goBack, complete, jumpTo }) {
  const [completing, setCompleting] = useState(false)
  const [error, setError] = useState(null)
  const p = data.preferences

  const handleComplete = async (e) => {
    e.preventDefault()
    if (completing) return
    setCompleting(true)
    setError(null)
    try {
      await complete()
    } catch (err) {
      const res = err.response?.data
      const fieldErrors = res?.fieldErrors
      setError(
        fieldErrors && Object.keys(fieldErrors).length
          ? Object.values(fieldErrors).join(' ')
          : res?.message || 'Failed to complete your profile.'
      )
    } finally {
      setCompleting(false)
    }
  }

  if (error) {
    return (
      <div className="lg-status error rd-banner" role="alert">
        <AlertCircle size={16} aria-hidden="true" />
        <div>
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setError(null)}
            className="lg-link mt-2 border-0 bg-transparent p-0 text-xs"
          >
            Try again
          </button>
        </div>
      </div>
    )
  }

  const edit = (i) => () => jumpTo?.(i)
  const photos = [data.photos?.photo1, data.photos?.photo2].filter(Boolean)
  const personal = [GENDER_LABELS[data.gender] || data.gender, data.dob].filter(Boolean).join(' · ')
  const interests = data.interests.length ? data.interests.join(', ') : 'None yet'
  const languages = data.chosenLanguages.length ? data.chosenLanguages.join(', ') : 'None yet'
  const intentions = p.intentions.map((v) => INTENTION_LABELS[v] || v).join(', ')
  const scopes = p.geoScopes.map((v) => GEO_SCOPE_LABELS[v] || v).join(', ')

  return (
    <form onSubmit={handleComplete} noValidate>
      <div className="rd-step__content aj-section">
        <div className="rd-stagger">
          <dl className="lg-review aj-review-card">
            <div className="row aj-review-row">
              <dt>Photos</dt>
              <dd className="flex items-center justify-end gap-2">
                {photos.length ? (
                  <span className="flex items-center gap-1.5">
                    {photos.map((ph, i) => (
                      <img
                        key={i}
                        src={ph.dataUrl}
                        alt={i === 0 ? 'Profile photo' : 'Second photo'}
                        className="h-7 w-7 rounded-full border border-[var(--red-line)] object-cover"
                      />
                    ))}
                  </span>
                ) : (
                  <span className="truncate">No photo yet</span>
                )}
                <EditLink onClick={edit(0)} label="photos" />
              </dd>
            </div>

            <Row label="Personal" value={personal || '---'} onEdit={edit(1)} />
            {data.bio && <Row label="Bio" value={data.bio} onEdit={edit(1)} wrap />}
            {BRING_YOU_HERE_LABELS[data.whatBringsYouHere] && (
              <Row label="Here for" value={BRING_YOU_HERE_LABELS[data.whatBringsYouHere]} onEdit={edit(2)} wrap />
            )}

            <Row label="Interests" value={interests} onEdit={edit(2)} />
            <Row label="Looking for" value={intentions || '---'} onEdit={edit(3)} />
            <Row label="Connect" value={scopes || '---'} onEdit={edit(3)} />
            {p.diasporaLive && <Row label="Lives in" value={p.diasporaLive} onEdit={edit(3)} />}
            {p.diasporaOrigin && <Row label="Origin" value={p.diasporaOrigin} onEdit={edit(3)} />}
            {p.diasporaConnect && <Row label="Diaspora" value={p.diasporaConnect} onEdit={edit(3)} wrap />}
            {p.intercontinentalMode && <Row label="Intercontinental" value={p.intercontinentalMode} onEdit={edit(3)} />}

            <Row label="Languages" value={languages} onEdit={edit(4)} />
          </dl>
        </div>
      </div>

      <div className="rd-step__actions">
        <StepActions onBack={goBack} nextLabel="Complete my profile" completing={completing} />
      </div>
    </form>
  )
}
