import { useState } from 'react'
import { ErrorBanner, inputClass, labelClass } from '../Form'
import { documentTypesFor, verifyIdentityServer, isExpired } from '../../services/idVerification'
import { validateDocumentForCountry } from '../../utils/idCardValidation'
import { StepActions } from './StepActions'
import { ShieldCheck, AlertTriangle, Upload, FileCheck2, X } from 'lucide-react'

// Kept in step with the server: ProfileController#uploadIdentityDocument
// accepts the same types, validates them by magic bytes and caps the scan at
// 10 MB. Checking here first gives a friendly message instead of a 400.
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
const ALLOWED_LABEL = 'JPG, PNG, WEBP or PDF up to 10 MB'

const formatSize = (bytes) => {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const documentHint = (type, country) => {
  if (type === 'PASSPORT') return '5-12 letters or numbers, for example PC1234567.'
  if (type === 'DRIVERS_LICENSE') return '3-20 letters, numbers or dashes, for example DL-123456.'
  if (type === 'STATE_ID') return '3-20 letters, numbers or dashes.'
  if (country === 'Rwanda') return 'Exactly 16 digits, as printed on your National ID.'
  return 'Type the number exactly as it appears on your document.'
}

const fileError = (file) => {
  if (!file) return null
  if (file.size > MAX_UPLOAD_BYTES) return 'That file is larger than 10 MB — choose a smaller one.'
  if (file.type && !ALLOWED_TYPES.includes(file.type)) return `Upload a ${ALLOWED_LABEL}.`
  return null
}

/**
 * Isolated identity-document step.
 *
 * Kept on its own wizard screen so the document capture - the type, the number
 * and the actual scan - reads as a deliberate, private act. OCR is not reliable
 * for every African document, so the number and expiry are typed here rather
 * than guessed from the scan. The server re-validates both authoritatively. The
 * file itself is uploaded by the wizard once the whole profile is submitted.
 */
export default function IdentityStep({ data, update, goBack, goNext }) {
  const [errors, setErrors] = useState({})
  const [idStatus, setIdStatus] = useState(null)
  const [verifying, setVerifying] = useState(false)

  const onPickFile = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    const problem = fileError(f)
    if (problem) {
      update('identityCardDoc', null)
      setErrors((prev) => ({ ...prev, identityCardDoc: problem }))
    } else {
      update('identityCardDoc', { file: f, name: f.name, size: f.size })
      setErrors((prev) => ({ ...prev, identityCardDoc: undefined }))
    }
    setIdStatus(null)
  }

  const validate = () => {
    const e = {}
    if (!data.identityCardType) e.identityCardType = 'Choose the type of document you are uploading.'
    if (!data.identityCardNumber || !String(data.identityCardNumber).trim()) {
      e.identityCardNumber = 'Enter the number printed on your document.'
    } else {
      const number = validateDocumentForCountry(
        data.identityCardNumber, data.country, data.identityCardType)
      if (!number.valid) e.identityCardNumber = number.message
    }
    if (data.identityCardExpiry && isExpired(data.identityCardExpiry)) {
      e.identityCardExpiry = 'This document looks expired. Use a current one.'
    } else if (!data.identityCardExpiry && data.identityCardType !== 'NATIONAL_ID') {
      e.identityCardExpiry = 'Enter the document expiry date.'
    }
    const doc = data.identityCardDoc
    if (!doc?.file) {
      e.identityCardDoc = 'Upload a clear photo or scan of your ID document.'
    } else {
      const problem = fileError(doc.file)
      if (problem) e.identityCardDoc = problem
    }
    return e
  }

  const submit = async (e) => {
    e.preventDefault()
    const v = validate()
    setErrors(v)
    if (Object.keys(v).length) return

    setVerifying(true)
    try {
      // The typed number and expiry are authoritative for the provider and the
      // server; the scan is only uploaded after the profile is submitted.
      const result = await verifyIdentityServer({
        country: data.country,
        idType: data.identityCardType,
        idNumber: data.identityCardNumber,
        expiry: data.identityCardExpiry,
        dob: data.dob,
      })
      setIdStatus(result)
      if (result.status === 'REJECTED') {
        setErrors({ identityCardDoc: result.reasons?.[0] || result.message || 'We could not accept this document.' })
        return
      }
      if (result.lockedOut) {
        setErrors({ identityCardDoc: result.message || 'Too many verification attempts. Please try again later.' })
        return
      }
      // MANUAL_REVIEW or PENDING: allow continuing, document is queued for review.
    } catch {
      // Server unavailable: fall back to manual review rather than blocking.
      setIdStatus({ status: 'MANUAL_REVIEW', message: 'Verification service unavailable — your document will be reviewed manually.' })
    } finally {
      setVerifying(false)
    }
    goNext()
  }

  const firstError = errors.identityCardType || errors.identityCardNumber
    || errors.identityCardExpiry || errors.identityCardDoc
  const hasError = !!firstError

  return (
    <form onSubmit={submit} noValidate>
      {hasError && (
        <div key={firstError} className="rd-banner">
          <ErrorBanner message={firstError} />
        </div>
      )}

      <div className="rd-step__content">
        <div className="rd-stagger grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelClass}>Government-issued ID type</label>
            <select
              value={data.identityCardType}
              onChange={(e) => update('identityCardType', e.target.value)}
              className={`${inputClass(errors.identityCardType)} !rounded-xl border-slate-300`}
            >
              {documentTypesFor(data.country).map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>Document number</label>
            <input
              value={data.identityCardNumber || ''}
              onChange={(e) => update('identityCardNumber', e.target.value.toUpperCase())}
              autoComplete="off"
              spellCheck={false}
              placeholder={data.identityCardType === 'PASSPORT'
                ? 'e.g. PC1234567'
                : data.identityCardType === 'DRIVERS_LICENSE' ? 'e.g. DL-123456' : 'Number on the document'}
              className={`${inputClass(errors.identityCardNumber)} !rounded-xl border-slate-300`}
              aria-describedby="identity-number-hint"
            />
            <p id="identity-number-hint" className="mt-1 text-[11px] leading-snug text-slate-400">
              {documentHint(data.identityCardType, data.country)}
            </p>
          </div>

          <div>
            <label className={labelClass}>
              Expiry date{data.identityCardType === 'NATIONAL_ID' ? ' (if shown)' : ''}
            </label>
            <input
              type="date"
              value={data.identityCardExpiry || ''}
              onChange={(e) => update('identityCardExpiry', e.target.value)}
              className={`${inputClass(errors.identityCardExpiry)} !rounded-xl border-slate-300`}
            />
          </div>

          <div className="sm:col-span-2">
            <label className={labelClass}>Upload ID document</label>
            {data.identityCardDoc?.name ? (
              <div className="flex h-12 items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 text-sm">
                <span className="flex min-w-0 items-center gap-2 text-slate-700">
                  <FileCheck2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="truncate">{data.identityCardDoc.name}</span>
                  {data.identityCardDoc.size ? (
                    <span className="shrink-0 text-xs text-slate-400">{formatSize(data.identityCardDoc.size)}</span>
                  ) : null}
                </span>
                <button type="button" onClick={() => { update('identityCardDoc', null); setIdStatus(null) }} aria-label="Remove scan" className="rounded-full p-1 text-slate-400 hover:bg-white hover:text-red-500">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <label className={`flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed bg-white text-sm font-medium transition ${errors.identityCardDoc ? 'border-red-400 text-red-500' : 'border-slate-300 text-slate-500 hover:border-primary hover:text-primary'}`}>
                <Upload className="h-4 w-4" /> JPG, PNG, WEBP or PDF
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
                  className="hidden"
                  onChange={onPickFile}
                />
              </label>
            )}
          </div>

          <div className="sm:col-span-2">
            <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Encrypted, private and never shown on your profile. GPS and other metadata are stripped before upload.
            </p>
            {idStatus?.status === 'PENDING' && !verifying && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-600">
                <ShieldCheck className="h-3 w-3" /> Document received — pending review
              </p>
            )}
            {idStatus?.status === 'MANUAL_REVIEW' && !verifying && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                <AlertTriangle className="h-3 w-3" /> {idStatus.message || 'Document received — queued for manual review.'}
              </p>
            )}
            {idStatus?.status === 'REJECTED' && !verifying && idStatus.lockedOut && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700">
                <AlertTriangle className="h-3 w-3" /> {idStatus.message || 'Too many attempts — try again in 24 hours.'}
              </p>
            )}
            {hasError && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertTriangle className="h-3.5 w-3.5" /> {firstError}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="rd-step__actions">
        <StepActions onBack={goBack} nextLabel="Continue" busy={verifying} />
      </div>
    </form>
  )
}
