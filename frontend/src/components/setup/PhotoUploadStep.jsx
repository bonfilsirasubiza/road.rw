import { useEffect, useRef, useState } from 'react'
import { StepActions } from './StepActions'
import { Loader2, ScanFace, ShieldCheck, Camera, Lock, X, AlertCircle } from 'lucide-react'
import { detectPersonInImage, warmModel } from '../../utils/personCheck'
import { formatMoney } from '../../utils/money'
import api from '../../api/client'

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']
const MAX_MB = 5

const SLOTS = [
  { key: 'photo1', size: 'h-40 w-40', title: 'Profile photo', required: true, Icon: Camera },
  { key: 'photo2', size: 'h-24 w-24', title: 'Second', required: false, Icon: ScanFace },
]

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = () => reject(new Error('Could not read file'))
    r.readAsDataURL(file)
  })
}

function badgeStyle(status) {
  if (status === 'no-person') return { background: '#B91C1C', color: '#FFFFFF' }
  if (status === 'verified') return undefined
  return { background: 'var(--line)', color: 'var(--mute)' }
}

export default function PhotoUploadStep({ data, update, goBack, goNext }) {
  const photos = data.photos || {}
  const refs = { photo1: useRef(null), photo2: useRef(null) }
  const [busy, setBusy] = useState(null)
  const [slowScan, setSlowScan] = useState(false)
  const [localError, setLocalError] = useState(null)
  const [privacy, setPrivacy] = useState({
    feeRwf: 2000,
    photoHidden: false,
    walletBalance: 0,
  })
  const [privacyBusy, setPrivacyBusy] = useState(false)
  const [privacyMsg, setPrivacyMsg] = useState(null)

  useEffect(() => {
    warmModel()
    api.get('/privacy/photo')
      .then(({ data }) => setPrivacy((p) => ({ ...p, ...data })))
      .catch(() => {})
  }, [])

  const togglePhotoPrivacy = async () => {
    if (privacyBusy) return
    setPrivacyMsg(null)
    setPrivacyBusy(true)
    try {
      if (privacy.photoHidden) {
        const { data } = await api.put('/privacy/photo', { hidden: false })
        setPrivacy((p) => ({ ...p, ...data }))
        setPrivacyMsg({ tone: 'ok', text: 'Your photo is visible to members again.' })
      } else {
        const { data } = await api.post('/privacy/photo/pay-with-wallet')
        setPrivacy((p) => ({ ...p, ...data }))
        setPrivacyMsg({ tone: 'ok', text: 'Paid. Your photo is now hidden from other members.' })
      }
    } catch (err) {
      setPrivacy((p) => ({ ...p, photoHidden: false }))
      setPrivacyMsg({
        tone: 'error',
        text: err?.response?.data?.message || 'We could not change photo privacy. Your photo stays visible.',
      })
    } finally {
      setPrivacyBusy(false)
    }
  }

  const pendingGuard = busy !== null

  const handleFile = async (key) => {
    setLocalError(null)
    const file = refs[key].current?.files?.[0]
    if (!file) return
    if (!ACCEPTED.includes(file.type)) {
      setLocalError('Please choose a JPG, PNG or WebP image.')
      return
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setLocalError(`Image is too large — keep it under ${MAX_MB} MB.`)
      return
    }

    setBusy(key)
    setSlowScan(false)
    const slowTimer = setTimeout(() => setSlowScan(true), 4000)
    update('photos', { ...photos, [key]: { dataUrl: '', status: 'reading' } })
    try {
      const dataUrl = await readFileAsDataUrl(file)
      update('photos', { ...photos, [key]: { dataUrl, status: 'scanning' } })
      const result = await detectPersonInImage(dataUrl)
      if (!result.ok) {
        update('photos', { ...photos, [key]: { dataUrl, status: 'no-person', score: result.score } })
      } else if (!result.modelAvailable) {
        update('photos', { ...photos, [key]: { dataUrl, status: 'unverified', modelAvailable: false } })
      } else {
        update('photos', { ...photos, [key]: { dataUrl, status: 'verified', score: result.score } })
      }
    } catch (err) {
      setLocalError(err.message || 'That photo could not be read.')
      const current = { ...photos }
      delete current[key]
      update('photos', current)
    } finally {
      clearTimeout(slowTimer)
      setBusy(null)
      setSlowScan(false)
    }
  }

  const removePhoto = (key) => {
    const current = { ...photos }
    delete current[key]
    update('photos', current)
    if (refs[key].current) refs[key].current.value = ''
  }

  const submit = (e) => {
    e.preventDefault()
    if (pendingGuard) return
    const p1 = photos.photo1
    if (!p1?.dataUrl) {
      setLocalError('Please add your profile photo to continue.')
      return
    }
    if (p1.status === 'no-person') {
      setLocalError('We couldn\u2019t detect a person in that photo. Please choose a photo where you are clearly visible.')
      return
    }
    goNext()
  }

  return (
    <form onSubmit={submit} noValidate>
      {localError && (
        <div key={localError} className="lg-status error rd-banner" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{localError}</span>
        </div>
      )}

      <div className="rd-step__content aj-section">
        <div className="rd-stagger">
          <div className="lg-photo-grid aj-photo-grid">
            {SLOTS.map((slot) => {
              const cur = photos[slot.key]
              const scanning = busy === slot.key
              const Icon = slot.Icon
              const statusText = cur?.status === 'verified' ? `Verified · ${cur.score}%`
                : cur?.status === 'no-person' ? 'No face'
                  : 'Added'
              return (
                <div key={slot.key} className="lg-photo-col">
                  <input
                    ref={refs[slot.key]}
                    type="file"
                    accept={ACCEPTED.join(',')}
                    className="hidden"
                    onChange={() => handleFile(slot.key)}
                  />
                  <button
                    type="button"
                    onClick={() => refs[slot.key].current?.click()}
                    disabled={busy !== null && !scanning}
                    aria-label={`${cur?.dataUrl ? 'Change' : 'Upload'} ${slot.title}`}
                    className={`lg-photo aj-photo-tile ${slot.size} ${cur?.dataUrl ? 'has' : ''} ${
                      busy !== null && !scanning ? 'cursor-not-allowed opacity-60' : ''
                    }`}
                  >
                    {cur?.dataUrl ? (
                      <img src={cur.dataUrl} alt={`${slot.title} preview`} />
                    ) : (
                      <span className="flex flex-col items-center justify-center gap-1">
                        <Icon className={slot.key === 'photo1' ? 'h-7 w-7' : 'h-5 w-5'} aria-hidden="true" />
                        <small>Add photo</small>
                      </span>
                    )}
                    {cur?.dataUrl && !scanning && (
                      <span className="aj-photo-badge lg-photo-badge" style={badgeStyle(cur.status)}>
                        {statusText}
                      </span>
                    )}
                    {scanning && (
                      <span className="rd-upload__scan absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-full bg-black/70 px-2 text-center text-white">
                        <Loader2 className="rd-spin h-5 w-5" aria-hidden="true" />
                        <span className="text-[10px] font-medium text-white/80">{slowScan ? 'Still checking…' : 'AI checking…'}</span>
                        <span className="aj-upload-progress w-full"><span /></span>
                      </span>
                    )}
                  </button>

                  <div className="lg-photo-meta">
                    <span>
                      {slot.title}{slot.required && <span className="text-[var(--red)]">*</span>}
                    </span>
                    {cur?.dataUrl && (
                      <button
                        type="button"
                        onClick={() => removePhoto(slot.key)}
                        aria-label={`Remove ${slot.title}`}
                        className="grid h-5 w-5 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--red-soft)] hover:text-[var(--red)]"
                      >
                        <X size={13} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="lg-notice">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>
              Each photo is checked by an <strong>AI person-detection model</strong> so people meet the real you.
            </span>
          </div>

          {photos.photo1?.dataUrl && (
            <div className="lg-notice items-start">
              <Lock size={16} className="mt-0.5" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[var(--ink)]">Hide my photo from other members</p>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={privacy.photoHidden}
                    aria-label="Hide my photo from other members"
                    onClick={togglePhotoPrivacy}
                    disabled={privacyBusy}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--red)] disabled:opacity-60 ${
                      privacy.photoHidden ? 'bg-[var(--red)]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
                        privacy.photoHidden ? 'left-[22px]' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--mute)]">
                  A public profile photo is <strong>free</strong>. Hiding it costs{' '}
                  <strong>{formatMoney(privacy.feeRwf)}</strong>, charged once from your Road Wallet
                  (balance {formatMoney(privacy.walletBalance)}). If payment fails, your photo stays visible.
                </p>
                {privacyMsg && (
                  <p
                    role="status"
                    className={`mt-1.5 text-xs ${privacyMsg.tone === 'error' ? 'text-red-600' : 'text-emerald-600'}`}
                  >
                    {privacyMsg.text}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="rd-step__actions">
        <StepActions onBack={goBack} nextLabel={pendingGuard ? 'Checking…' : 'Next'} />
      </div>
    </form>
  )
}
