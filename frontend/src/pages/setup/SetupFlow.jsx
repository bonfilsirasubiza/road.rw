import { useState, useEffect, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import api from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import PhotoUploadStep from '../../components/setup/PhotoUploadStep'
import PersonalInfoStep from '../../components/setup/PersonalInfoStep'
import InterestsStep from '../../components/setup/InterestsStep'
import PreferencesStep from '../../components/setup/PreferencesStep'
import LanguagesStep from '../../components/setup/LanguagesStep'
import FinalReviewStep from '../../components/setup/FinalReviewStep'
import { beginSetupCompletion, consumeIntended, endSetupCompletion, rememberIntended } from '../../utils/authRedirect'
import { Check, Heart, Sparkles, ShieldCheck, Users, Globe2, AlertCircle } from 'lucide-react'
import useReducedMotion from '../../components/motion/useReducedMotion'
import { AuthStyles, SimpleLoveBackground } from '../../components/auth/AuthVisuals'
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
  { title: 'Add your photos', subtitle: 'Two simple photos, AI-checked, so people meet the real you.', label: 'Photos' },
  { title: 'Personal information', subtitle: 'Basic details that help match you with compatible people.', label: 'Personal' },
  { title: 'Interests & intentions', subtitle: 'Select what you love and what brings you here.', label: 'Interests' },
  { title: 'Your preferences', subtitle: 'Tell us what you\u2019re looking for and where you want to connect.', label: 'Matches' },
  { title: 'Languages', subtitle: 'A few languages help others know how to reach you.', label: 'Languages' },
  { title: 'Review & finish', subtitle: 'Take a final look — then unlock Discover.', label: 'Review' },
]

const STEP_MEDIA = [
  { caption: 'Let people meet the real you.' },
  { caption: 'The little details that bring you closer.' },
  { caption: 'Share what lights you up.' },
  { caption: 'Tell us who you hope to meet.' },
  { caption: 'Connect in any voice you love.' },
  { caption: 'You\u2019re all set. Welcome to Discover.' },
]

const TRUST = [
  { Icon: ShieldCheck, label: 'Safe & Secure' },
  { Icon: Users, label: 'Real People' },
  { Icon: Globe2, label: 'Across Rwanda' },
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
    const target = consumeIntended() || '/discover'
    clearTimeout(navTimer.current)
    navigate(target, { replace: true })
  }

  const complete = async () => {
    setFormError(null)
    try {
      const toFile = async (dataUrl, name) => {
        const res = await fetch(dataUrl)
        const blob = await res.blob()
        return new File([blob], name, { type: blob.type || 'image/jpeg' })
      }

      const uploaded = { photo1: null, photo2: null }
      const uploaders = []
      if (data.photos?.photo1?.dataUrl) {
        uploaders.push(
          (async () => {
            try {
              const fd = new FormData()
              fd.append('file', await toFile(data.photos.photo1.dataUrl, 'profile.jpg'))
              await api.post('/me/profile-image', fd)
              uploaded.photo1 = true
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
              uploaded.photo2 = true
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

  const stepProps = { data, update, updatePreferences, goNext, goBack, jumpTo, complete }

  const renderStep = (i) => {
    const Step = STEPS[i]
    return <Step key={`s${i}`} {...stepProps} />
  }

  const activeStep = STEP_TITLES[step]
  const media = STEP_MEDIA[step]

  return (
    <div className="lg-page rd-setup relative isolate min-h-screen w-full overflow-x-hidden">
      <AuthStyles />
      <style>{`
        .rd-setup.lg-page { overflow-y: auto; }
        .rd-setup .rd-setup-card {
          display: flex;
          flex-direction: column;
          max-height: calc(100dvh - 96px);
        }
        @media (max-width: 1000px) {
          .rd-setup .rd-setup-card { max-height: calc(100dvh - 56px); }
        }
        @media (max-width: 760px) {
          .rd-setup .rd-setup-card { max-height: none; }
        }
        /* The setup card is taller than the register card, so let the step body
           scroll instead of clipping it (setup-motion ships a no-scroll contract). */
        .rd-setup.lg-page .rd-step-body { display: block; overflow-y: auto; }
        .rd-setup.lg-page .rd-step-stack { height: auto; }
        .rd-setup.lg-page .rd-step,
        .rd-setup.lg-page .rd-step > form { height: auto; }
        .rd-setup.lg-page .rd-step__content { overflow: visible; }
      `}</style>
      <div className="lg-bg" aria-hidden="true" />
      <SimpleLoveBackground />

      <main className="lg-layout">
        <section className="lg-left" aria-label="Profile setup">
          <Link to="/" className="lg-brand" aria-label="ROAD.rw home">
            <span className="lg-logo" aria-hidden="true"><b>R</b></span>
            <span className="lg-brand-text">Road<i>.rw</i></span>
          </Link>

          <div className="rn-left-body">
            <p className="lg-eyebrow"><Sparkles size={14} aria-hidden="true" /> Profile setup</p>
            <h1 className="lg-headline">Let&rsquo;s make your profile <i>unforgettable.</i></h1>
            <p className="lg-desc">A few thoughtful details help the right people find you — and help you find them.</p>

            <ul className="lg-steps">
              <li><span className="chk"><Check size={13} strokeWidth={3} aria-hidden="true" /></span> Your details stay private until you share</li>
              <li><span className="chk"><Check size={13} strokeWidth={3} aria-hidden="true" /></span> Thoughtful matches, not endless swiping</li>
              <li><span className="chk"><Check size={13} strokeWidth={3} aria-hidden="true" /></span> Change anything later from your profile</li>
            </ul>

            <p className="lg-quote" key={`q-${step}`}>&ldquo;{media.caption}&rdquo;</p>

            <ul className="lg-trust" aria-label="Why members trust Road.rw">
              {TRUST.map(({ Icon, label }) => (
                <li key={label}><Icon size={20} aria-hidden="true" /> {label}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="lg-right" aria-label="Profile setup form">
          <div className="lg-card rd-setup-card">
            <header className="lg-head">
              <div>
                <h2 className="lg-title">{activeStep.title}</h2>
                <p className="lg-subtitle" key={`sub-${step}`}>{activeStep.subtitle}</p>
              </div>
              <div className="lg-orb" aria-hidden="true">
                <div className="lg-orb-body"><span className="lg-orb-core"><Heart fill="currentColor" strokeWidth={0} /></span></div>
              </div>
            </header>

            <ol className="lg-wizard-steps compact" aria-label="Setup progress">
              {STEP_TITLES.map((s, i) => {
                const done = i < step
                const current = i === step
                return (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => jumpTo(i)}
                      disabled={i > step}
                      aria-current={current ? 'step' : undefined}
                      aria-label={done ? `Back to ${s.title}` : `Step ${i + 1}: ${s.title}`}
                      title={s.title}
                      className={`lg-step-dot ${done ? 'done' : current ? 'active' : ''}`}
                      style={{ padding: 0, cursor: i > step ? 'default' : 'pointer' }}
                    >
                      {done ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : i + 1}
                    </button>
                    {i < STEP_TITLES.length - 1 && <span className={`lg-step-line ${done ? 'done' : ''}`} />}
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

            <div ref={bodyRef} className="rd-step-body mt-4 min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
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
          </div>
        </section>
      </main>
    </div>
  )
}
