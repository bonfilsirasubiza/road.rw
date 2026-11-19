import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import PhotoUploadStep from '../../components/setup/PhotoUploadStep'
import PersonalInfoStep from '../../components/setup/PersonalInfoStep'
import InterestsStep from '../../components/setup/InterestsStep'
import PreferencesStep from '../../components/setup/PreferencesStep'
import LanguagesStep from '../../components/setup/LanguagesStep'
import FinalReviewStep from '../../components/setup/FinalReviewStep'
import { AuthJourneyShell } from '../../components/auth/AuthJourneyShell'
import { beginSetupCompletion, consumeIntended, endSetupCompletion, MEMBER_HOME, rememberIntended } from '../../utils/authRedirect'
import { Check, Heart, Sparkles, AlertCircle, Camera, UserRound, Compass, Languages, ClipboardCheck } from 'lucide-react'
import useReducedMotion from '../../components/motion/useReducedMotion'
import '../../styles/setup-motion.css'

const STEP_COUNT = 6
const DRAFT_KEY = 'roadnet_setup_draft'
const IDEMPOTENCY_KEY = 'roadnet_setup_idem'
const LEAVE_HOLD = 560

const STEPS = [PhotoUploadStep, PersonalInfoStep, InterestsStep, PreferencesStep, LanguagesStep, FinalReviewStep]

const DEFAULT_DATA = {
  bio: '',
  gender: 'FEMALE',
  dob: '',
  country: '',
  relationshipStatus: '',

  whatBringsYouHere: '',
  interests: [],
  newInterest: '',
  preferences: {
    intentions: [],
    geoScopes: [],
    diasporaLive: '',
    diasporaOrigin: '',
    diasporaConnect: '',
    intercontinentalMode: ''
  },
  chosenLanguages: [],
  photos: {}
}

const sanitizeDraft = (value) => {
  const photos = {}
  for (const [key, entry] of Object.entries(value.photos || {})) {
    photos[key] = entry ? { ...entry, dataUrl: undefined } : entry
  }
  return { ...value, photos }

}

const STEP_TITLES = [
  { title: 'Add your photos', subtitle: 'Two simple photos, AI-checked, so people meet the real you.', label: 'Photos', icon: Camera },
  { title: 'Personal information', subtitle: 'Basic details that help match you with compatible people.', label: 'Personal', icon: UserRound },
  { title: 'Interests & intentions', subtitle: 'Select what you love and what brings you here.', label: 'Interests', icon: Compass },
  { title: 'Your preferences', subtitle: 'Tell us what you’re looking for and where you want to connect.', label: 'Matches', icon: Heart },
  { title: 'Languages', subtitle: 'A few languages help others know how to reach you.', label: 'Languages', icon: Languages },
  { title: 'Review & finish', subtitle: 'Take a final look — then unlock Discover.', label: 'Review', icon: ClipboardCheck },
]

export default function SetupFlow() {
  const navigate = useNavigate()
  const { refreshUser } = useAuth()
  const reduced = useReducedMotion()
  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState('forward')
  const [leaving, setLeaving] = useState(null)
  const [formError, setFormError] = useState(null)

  const [data, setData] = useState({ ...DEFAULT_DATA, preferences: { ...DEFAULT_DATA.preferences }, photos: {} })

  const bodyRef = useRef(null)
  const stepRef = useRef(null)
  const leaveTimer = useRef(null)
  const navTimer = useRef(null)
  const hydrated = useRef(false)
  const completionRef = useRef(false)

  useEffect(() => {
    if (hydrated.current) return
    hydrated.current = true
    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      if (raw) {
        const saved = JSON.parse(raw)
        if (saved && typeof saved === 'object') {
          setData((prev) => ({
            ...prev,
            ...saved,
            preferences: { ...prev.preferences, ...(saved.preferences || {}) },
            photos: saved.photos || {}
          }))
        }
        return
      }
      const intent = localStorage.getItem('roadnet_register_intent')
      if (intent) {
        localStorage.removeItem('roadnet_register_intent')
        setData((prev) => ({ ...prev, whatBringsYouHere: intent }))
      }
    } catch { /* invalid or unreadable draft - start fresh */ }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(sanitizeDraft(data)))
    } catch { /* storage full or unavailable - draft persists in memory only */ }
  }, [data])

  useEffect(() => {
    if (!leaving) return undefined
    leaveTimer.current = setTimeout(() => setLeaving(null), LEAVE_HOLD)
    return () => clearTimeout(leaveTimer.current)
  }, [leaving])

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0
    if (stepRef.current) stepRef.current.focus({ preventScroll: true })
  }, [step])

  useEffect(() => () => {
    clearTimeout(leaveTimer.current)
    clearTimeout(navTimer.current)
  }, [])

  const update = (field, value) => {
    setData((prev) => ({ ...prev, [field]: value }))
  }

  const updatePreferences = (field, value) => {
    setData((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, [field]: value }
    }))
  }

  const goTo = (next, dir) => {
    if (next === step || next < 0 || next >= STEP_COUNT) return
    setFormError(null)
    setDirection(dir)
    setLeaving(reduced ? null : { step, direction: dir })
    setStep(next)
  }

  const goNext = () => goTo(step + 1, 'forward')

  const goBack = () => {
    if (step === 0) {
      navigate('/')
      return
    }
    goTo(step - 1, 'back')
  }

  const jumpTo = (i) => {
    if (i < step) goTo(i, 'back')
  }

  const finish = () => {
    beginSetupCompletion()
    setTimeout(endSetupCompletion, 5000)
    consumeIntended()
    clearTimeout(navTimer.current)
    navigate(MEMBER_HOME, { replace: true })
  }

  const complete = async () => {
    setFormError(null)
    try {
      const toFile = async (dataUrl, name) => {
        const res = await fetch(dataUrl)
        const blob = await res.blob()
        return new File([blob], name, { type: blob.type || 'image/jpeg' })
      }

      const uploaders = []
      if (data.photos?.photo1?.dataUrl) {
        uploaders.push(
          (async () => {
            try {
              const fd = new FormData()
              fd.append('file', await toFile(data.photos.photo1.dataUrl, 'profile.jpg'))
              await api.post('/me/profile-image', fd)
            } catch (err) {
              console.warn('Profile photo upload skipped:', err?.message)
            }
          })()
        )
      }
      if (data.photos?.photo2?.dataUrl) {
        uploaders.push(
          (async () => {
            try {
              const fd = new FormData()
              fd.append('file', await toFile(data.photos.photo2.dataUrl, 'background.jpg'))
              await api.post('/me/background-image', fd)
            } catch (err) {
              console.warn('Background photo upload skipped:', err?.message)
            }
          })()
        )
      }
      await Promise.all(uploaders)

      const idemKey = localStorage.getItem(IDEMPOTENCY_KEY) || crypto.randomUUID()
      try { localStorage.setItem(IDEMPOTENCY_KEY, idemKey) } catch { /* ignore */ }

      await api.post('/me/profile/complete', {
        bio: data.bio || '',
        gender: data.gender,
        dob: data.dob,
        country: data.country,
        whatBringsYouHere: data.whatBringsYouHere,

        interests: data.interests,
        geoScopes: data.preferences.geoScopes,
        intentions: data.preferences.intentions,
        languages: data.chosenLanguages,
        diasporaLive: data.preferences.diasporaLive || null,
        diasporaOrigin: data.preferences.diasporaOrigin || null,
        diasporaConnect: data.preferences.diasporaConnect || null,
        intercontinentalMode: data.preferences.intercontinentalMode || null
      }, {
        headers: { 'Idempotency-Key': idemKey },
      })
      await refreshUser()
      try {
        localStorage.removeItem(DRAFT_KEY)
      } catch { /* ignore */ }
      finish()
    } catch (err) {
      const status = err.response?.status
      const message = err.response?.data?.message || err.response?.data?.error || 'Failed to save your profile. Please try again.'
      if (status === 401 || status === 403) {
        try {
          localStorage.removeItem('roadnet_token')
          localStorage.removeItem('roadnet_user')
        } catch { /* ignore */ }
        rememberIntended('/setup')
        navigate('/login', { replace: true })
        return
      }
      if (/already complet|already saved/i.test(message)) {
        try { await refreshUser() } catch { /* ignore */ }
        try { localStorage.removeItem(DRAFT_KEY) } catch { /* ignore */ }
        finish()
        return
      }
      setFormError(message)
      throw err
    }
  }

  const submitComplete = () => {
    if (completionRef.current) return Promise.resolve()
    completionRef.current = true
    Promise.resolve(complete())
      .catch(() => {})
      .finally(() => { completionRef.current = false })
    return Promise.resolve()
  }

  const stepProps = { data, update, updatePreferences, goNext, goBack, jumpTo, complete: submitComplete }

  const renderStep = (i) => {
    const Step = STEPS[i]
    return <Step key={`s${i}`} {...stepProps} />
  }

  const activeStep = STEP_TITLES[step]
  const progress = Math.round(((step + 1) / STEP_COUNT) * 100)
  const StepIcon = activeStep.icon || Sparkles

  return (
    <AuthJourneyShell
      journey="setup"
      ariaLabel="Profile setup"
      className="rd-setup au-setup"
      cardClassName="au-setup-card rd-setup-card"
      visualProps={{ active: step, autoPlay: false, showControls: false }}
    >
      <header className="au-setup-head rd-step-head">
        <div className="au-setup-head-top">
          <div>
            <p className="au-kicker au-kicker-card"><StepIcon size={13} aria-hidden="true" /> Step {step + 1} of {STEP_COUNT}</p>
            <h1 className="au-title" style={{ marginTop: 10 }}>{activeStep.title}</h1>
            <p className="au-subtitle" key={`sub-${step}`}>{activeStep.subtitle}</p>
          </div>
          <div className="au-setup-orb" aria-hidden="true"><StepIcon size={22} /></div>
        </div>

        <div className="au-setup-progress-meta">
          <span>{progress}% complete</span>
          <span>{STEP_COUNT - step - 1} step{STEP_COUNT - step - 1 === 1 ? '' : 's'} to go</span>
        </div>
        <div className="au-setup-progress" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>
      </header>

      <ol className="au-setup-steps" aria-label="Setup progress">
        {STEP_TITLES.map((s, i) => {
          const done = i < step
          const current = i === step
          const Icon = s.icon || Sparkles
          return (
            <li key={s.label}>
              <button
                type="button"
                onClick={() => jumpTo(i)}
                disabled={i > step}
                aria-current={current ? 'step' : undefined}
                aria-label={done ? `Back to ${s.title}` : `Step ${i + 1}: ${s.title}`}
                title={s.title}
                className={`au-setup-step ${done ? 'done' : current ? 'active' : ''}`.trim()}
              >
                <span className="au-setup-step-dot">{done ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : <Icon size={13} aria-hidden="true" />}</span>
                <span className="au-setup-step-label">{s.label}</span>
              </button>
              {i < STEP_TITLES.length - 1 && <span className={`au-setup-step-line ${done ? 'done' : ''}`} />}
            </li>
          )
        })}
      </ol>

      {formError && (
        <div key={formError} className="lg-status error rd-banner" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <div ref={bodyRef} className="rd-step-body au-setup-body min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <div className="rd-step-stack">
          <div
            key={`step-${step}`}
            ref={(el) => {
              if (el) el.inert = false
              stepRef.current = el
            }}
            tabIndex={-1}
            data-dir={direction}
            className="rd-step rd-step--in"
          >
            {renderStep(step)}
          </div>
          {leaving && (
            <div
              key={`step-${leaving.step}`}
              ref={(el) => {
                if (el) el.inert = true
              }}
              aria-hidden="true"
              data-dir={leaving.direction}
              className="rd-step rd-step--out"
            >
              {renderStep(leaving.step)}
            </div>
          )}
        </div>
      </div>
    </AuthJourneyShell>
  )
}
