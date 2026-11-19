import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { AlertCircle, ArrowLeft, ArrowRight, Building2, CalendarDays, CheckCircle2, Lock, Mail, MapPin, ShieldCheck, Sparkles, User } from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { AuthJourneyShell } from '../components/auth/AuthJourneyShell'
import { LoginField } from '../components/auth/AuthVisuals'
import { StatusBanner } from '../components/auth/AuthSteps'
import SocialLoginRow from '../components/SocialLoginRow'
import { fetchCountries } from '../utils/geoApi'
import { validateEmail, validatePassword } from '../utils/validation'
import { intendedDestination, rememberIntended, sanitizeReturnTo } from '../utils/authRedirect'

const GENDERS = [
  { value: 'FEMALE', label: 'Female' },
  { value: 'MALE', label: 'Male' },
  { value: 'NON_BINARY', label: 'Non-binary' },
  { value: 'UNDISCLOSED', label: 'Prefer not to say' }
]

const MODES = [
  { key: 'individual', label: 'Individual', title: 'Create your account', subtitle: 'A few details to start your journey.' },
  { key: 'provider', label: 'Provider', title: 'Become a Provider', subtitle: 'Offer experiences and services on ROAD.NET.' },
  { key: 'organisation', label: 'Organisation', title: 'Join as an Organisation', subtitle: 'Manage providers and listings for your agency.' }
]

const READABLE = { individual: 'individual', provider: 'provider', organisation: 'organisation' }

function FieldError({ children }) {
  if (!children) return null
  return <p className="lg-error"><AlertCircle size={14} aria-hidden="true" /> {children}</p>
}

function SelectField({ id, label, icon: Icon = MapPin, value, onChange, error, children, disabled }) {
  return (
    <div className="lg-field-group">
      <label className="lg-label" htmlFor={id}>{label}</label>
      <div className={`lg-field ${error ? 'invalid' : ''}`}>
        <Icon className="lg-field-icon" aria-hidden="true" />
        <select id={id} value={value} onChange={onChange} disabled={disabled}>{children}</select>
      </div>
      <FieldError>{error}</FieldError>
    </div>
  )
}

function CountryField({ value, onChange, error }) {
  const [countries, setCountries] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let alive = true
    fetchCountries()
      .then((rows) => { if (alive) setCountries(rows) })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])
  return (
    <SelectField id="signup-country" label="Country" icon={MapPin} value={value} onChange={onChange} error={error} disabled={loading}>
      <option value="" disabled>{loading ? 'Loading countries…' : 'Select a country…'}</option>
      {countries.map((c) => (
        <option key={c.id} value={c.name}>{c.flag ? `${c.flag}  ` : ''}{c.name}</option>
      ))}
    </SelectField>
  )
}

export default function Signup() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()

  const wanted = searchParams.get('mode')
  const [mode, setMode] = useState(READABLE[wanted] || 'individual')
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', dob: '', gender: 'FEMALE',
    password: '', confirmPassword: '', agree: false
  })
  const [partner, setPartner] = useState({
    businessName: '', country: '', city: '', email: '', username: '',
    password: '', confirmPassword: '', agree: false
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [generalError, setGeneralError] = useState('')
  const [submitted, setSubmitted] = useState(null)
  const submittingRef = useRef(false)
  const [step, setStep] = useState(0)

  const headline = MODES.find((m) => m.key === mode) || MODES[0]

  useEffect(() => { document.title = `${headline.title} | ROAD.NET` }, [headline.title])

  const update = (name) => (e) => {
    setForm({ ...form, [name]: e.target.value })
    if (fieldErrors[name]) setFieldErrors((p) => ({ ...p, [name]: undefined }))
    if ((name === 'password' || name === 'confirmPassword') && fieldErrors.confirmPassword) setFieldErrors((p) => ({ ...p, confirmPassword: undefined }))
    if (generalError) setGeneralError('')
  }
  const updatePartner = (name) => (e) => {
    setPartner({ ...partner, [name]: e.target.value })
    if (fieldErrors[name]) setFieldErrors((p) => ({ ...p, [name]: undefined }))
    if ((name === 'password' || name === 'confirmPassword') && fieldErrors.confirmPassword) setFieldErrors((p) => ({ ...p, confirmPassword: undefined }))
    if (generalError) setGeneralError('')
  }
  const toggleAgree = (checked) => {
    if (mode === 'individual') setForm({ ...form, agree: checked })
    else setPartner({ ...partner, agree: checked })
    if (fieldErrors.agree) setFieldErrors((p) => ({ ...p, agree: undefined }))
  }
  const switchMode = (next) => { setMode(next); setFieldErrors({}); setGeneralError(''); setStep(0) }

  const validateDetails = () => {
    const errors = {}
    if (mode === 'individual') {
      if (!form.firstName.trim()) errors.firstName = 'First name is required'
      else if (!/^[A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F'\- ]{1,49}$/.test(form.firstName.trim())) errors.firstName = 'First name must contain only letters'
      if (!form.lastName.trim()) errors.lastName = 'Last name is required'
      else if (!/^[A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F'\- ]{1,49}$/.test(form.lastName.trim())) errors.lastName = 'Last name must contain only letters'
      const eq = validateEmail(form.email.trim())
      if (!eq.valid) errors.email = eq.message
      if (!form.dob) errors.dob = 'Date of birth is required'
      else {
        const age = (Date.now() - new Date(form.dob).getTime()) / (365.25 * 24 * 3600 * 1000)
        if (age < 18) errors.dob = 'You must be at least 18 years old'
        else if (age > 120) errors.dob = 'Please check your date of birth'
      }
      if (!form.gender) errors.gender = 'Please choose an option'
    } else {
      if (!partner.businessName.trim()) errors.businessName = 'Business / display name is required'
      else if (partner.businessName.trim().length > 120) errors.businessName = 'Name must be at most 120 characters'
      const eq = validateEmail(partner.email.trim())
      if (!eq.valid) errors.email = eq.message
      if (!partner.username.trim()) errors.username = 'A username is required'
      else if (!/^[a-zA-Z0-9_.]{3,30}$/.test(partner.username.trim())) errors.username = 'Username must be 3-30 characters (letters, numbers, underscores, dots)'
    }
    setFieldErrors(errors)
    if (Object.keys(errors).length) { setGeneralError('Please check the highlighted fields.'); return false }
    setGeneralError('')
    return true
  }

  const nextStep = () => { if (validateDetails()) setStep(1) }
  const backStep = () => { setFieldErrors({}); setGeneralError(''); setStep(0) }

  const submitIndividual = async () => {
    const errors = {}
    const name = `${form.firstName.trim()} ${form.lastName.trim()}`.trim()
    if (!form.firstName.trim()) errors.firstName = 'First name is required'
    else if (!/^[A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F'\- ]{1,49}$/.test(form.firstName.trim())) errors.firstName = 'First name must contain only letters'
    if (!form.lastName.trim()) errors.lastName = 'Last name is required'
    else if (!/^[A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F'\- ]{1,49}$/.test(form.lastName.trim())) errors.lastName = 'Last name must contain only letters'

    const eq = validateEmail(form.email.trim())
    if (!eq.valid) errors.email = eq.message
    if (!form.dob) errors.dob = 'Date of birth is required'
    else {
      const age = (Date.now() - new Date(form.dob).getTime()) / (365.25 * 24 * 3600 * 1000)
      if (age < 18) errors.dob = 'You must be at least 18 years old'
      else if (age > 120) errors.dob = 'Please check your date of birth'
    }
    if (!form.gender) errors.gender = 'Please choose an option'

    const pq = validatePassword(form.password)
    if (!pq.valid) errors.password = pq.message
    if (form.confirmPassword !== form.password) errors.confirmPassword = 'Passwords do not match.'
    if (!name) errors.firstName = 'First name is required'
    if (!form.agree) errors.agree = 'You must accept the Terms of Service to continue.'
    if (Object.keys(errors).length) { setFieldErrors(errors); return }

    if (submittingRef.current) return
    submittingRef.current = true
    setFieldErrors({}); setGeneralError('')
    try {
      const username = form.email.trim().split('@')[0].replace(/[^a-zA-Z0-9_.]/g, '').slice(0, 30) || `user${Date.now()}`
      const { data } = await api.post('/auth/register', {
        username, email: form.email.trim(), password: form.password, confirmPassword: form.confirmPassword,
        accountType: 'INDIVIDUAL', displayName: name, dob: form.dob, gender: form.gender
      })
      login(data)
      rememberIntended(sanitizeReturnTo(searchParams.get('redirect')) || intendedDestination(location.state))
      navigate(`/verify-email?email=${encodeURIComponent(form.email.trim())}&sent=1`)
    } catch (err) {
      const resp = err.response?.data || {}
      if (resp.fieldErrors && typeof resp.fieldErrors === 'object') {
        setFieldErrors(resp.fieldErrors)
        if (['firstName', 'lastName', 'email', 'dob', 'gender'].some((k) => resp.fieldErrors[k])) setStep(0)
      } else {
        setGeneralError(resp.message || 'Unable to create your account. Please try again.')
      }
    } finally { submittingRef.current = false }
  }

  const submitPartner = async () => {
    const errors = {}
    const accountType = mode === 'provider' ? 'PROVIDER' : 'ORGANISATION_AGENCY'
    const eq = validateEmail(partner.email.trim())
    if (!partner.businessName.trim()) errors.businessName = 'Business / display name is required'
    else if (partner.businessName.trim().length > 120) errors.businessName = 'Name must be at most 120 characters'
    if (!eq.valid) errors.email = eq.message

    if (!partner.username.trim()) errors.username = 'A username is required'
    else if (!/^[a-zA-Z0-9_.]{3,30}$/.test(partner.username.trim())) errors.username = 'Username must be 3-30 characters (letters, numbers, underscores, dots)'
    const pq = validatePassword(partner.password)
    if (!pq.valid) errors.password = pq.message
    if (partner.confirmPassword !== partner.password) errors.confirmPassword = 'Passwords do not match.'
    if (!partner.agree) errors.agree = 'You must accept the Terms of Service to continue.'
    if (Object.keys(errors).length) { setFieldErrors(errors); return }

    if (submittingRef.current) return
    submittingRef.current = true
    setFieldErrors({}); setGeneralError('')
    try {
      const { data } = await api.post('/auth/partner-apply', {
        accountType, email: partner.email.trim(), username: partner.username.trim(),
        password: partner.password, confirmPassword: partner.confirmPassword,
        businessName: partner.businessName.trim(), country: partner.country, city: partner.city.trim()
      })
      login(data)
      setSubmitted(accountType)
    } catch (err) {
      const resp = err.response?.data || {}
      if (resp.fieldErrors && typeof resp.fieldErrors === 'object') {
        setFieldErrors(resp.fieldErrors)
        if (['businessName', 'email', 'username', 'country', 'city'].some((k) => resp.fieldErrors[k])) setStep(0)
      } else {
        setGeneralError(resp.message || 'Unable to submit your application. Please try again.')
      }
    } finally { submittingRef.current = false }
  }

  const submit = (e) => {
    e.preventDefault()
    if (step === 0) { nextStep(); return }
    if (!validateDetails()) { setStep(0); return }
    if (mode === 'individual') submitIndividual(); else submitPartner()
  }

  const passwordValue = mode === 'individual' ? form.password : partner.password
  const confirmValue = mode === 'individual' ? form.confirmPassword : partner.confirmPassword
  const agreeValue = mode === 'individual' ? form.agree : partner.agree
  const passwordDots = (() => {
    let dots = 0
    if (passwordValue.length >= 6) dots += 1
    if (passwordValue.length >= 10) dots += 1
    if (/[A-Z]/.test(passwordValue) && /[a-z]/.test(passwordValue)) dots += 1
    if (/[0-9]/.test(passwordValue) || /[^A-Za-z0-9]/.test(passwordValue)) dots += 1
    return dots
  })()

  if (submitted) {
    const isProvider = submitted === 'PROVIDER'
    const dest = isProvider ? '/provider' : '/organization'
    return (
      <AuthJourneyShell journey="signup" ariaLabel="Application received">
        <div className="aj-head au-card-head" style={{ textAlign: 'center' }}>
          <div className="aj-success-seal" aria-hidden="true"><CheckCircle2 size={28} /></div>
          <h1 className="au-title">Application received</h1>
          <p className="au-subtitle">
            Thanks{partner.businessName.trim() ? `, ${partner.businessName.trim()}` : ''}! Your {isProvider ? 'provider' : 'organisation'} account has been created.
          </p>
        </div>
        <p className="lg-notice" style={{ marginTop: 14 }}>
          <ShieldCheck size={16} aria-hidden="true" />
          <span>Your account is pending administrator approval. You can sign in now and prepare your profile, but listings go live once approved.</span>
        </p>
        <button type="button" onClick={() => navigate(dest)} className="lg-submit" style={{ marginTop: 18 }}>
          <span>Go to my dashboard</span><ArrowRight className="lg-arrow" size={18} aria-hidden="true" />
        </button>
        <p className="lg-footer">We’ll email <strong>{partner.email.trim()}</strong> once your account is approved.</p>
      </AuthJourneyShell>
    )
  }

  return (
    <AuthJourneyShell journey="signup" ariaLabel="Create your ROAD.NET account">
      <div className="aj-head au-card-head">
        <span className="au-kicker-card"><Sparkles size={13} aria-hidden="true" /> Join ROAD.NET</span>
        <h1 className="au-title" style={{ marginTop: 10 }}>{headline.title}</h1>
        <p className="au-subtitle">{headline.subtitle}</p>
      </div>

      <div className="rn-mode-tabs" role="tablist" aria-label="Account type">
        {MODES.map((m) => (
          <button key={m.key} type="button" role="tab" aria-selected={mode === m.key} onClick={() => switchMode(m.key)} className={`rn-mode-tab ${mode === m.key ? 'on' : ''}`}>
            {m.label}
          </button>
        ))}
      </div>

      <div className="lg-meter" aria-hidden="true" style={{ margin: '10px 0 4px' }}>
        {[0, 1].map((i) => <span key={i} className={i <= step ? 'hit' : ''} />)}
      </div>

      <StatusBanner status="error" message={generalError} />

      {mode !== 'individual' && (
        <p className="lg-notice" style={{ marginBottom: 4 }}>
          <ShieldCheck size={16} aria-hidden="true" />
          <span>Reviewed by an administrator. You can sign in right away — it goes live once approved.</span>
        </p>
      )}

      <form className="lg-form" onSubmit={submit} noValidate>
        {step === 0 && (
          <>
            {mode === 'individual' ? (
              <>
                <div className="rn-form-grid">
                  <div>
                    <LoginField id="signup-first-name" label="First name" icon={User} name="firstName" autoComplete="given-name" placeholder="Jane" value={form.firstName} onChange={update('firstName')} error={fieldErrors.firstName} />
                  </div>
                  <div>
                    <LoginField id="signup-last-name" label="Last name" icon={User} name="lastName" autoComplete="family-name" placeholder="Doe" value={form.lastName} onChange={update('lastName')} error={fieldErrors.lastName} />
                  </div>
                </div>
                <div>
                  <LoginField id="signup-email" label="Email" icon={Mail} type="email" name="email" autoComplete="email" inputMode="email" placeholder="you@example.com" value={form.email} onChange={update('email')} error={fieldErrors.email} />
                </div>
                <div className="rn-form-grid">
                  <div>
                    <LoginField id="signup-dob" label="Date of birth" icon={CalendarDays} type="date" name="dob" autoComplete="bday" value={form.dob} onChange={update('dob')} error={fieldErrors.dob} />
                  </div>
                  <SelectField id="signup-gender" label="Gender" icon={User} value={form.gender} onChange={update('gender')} error={fieldErrors.gender}>
                    {GENDERS.map((g) => (<option key={g.value} value={g.value}>{g.label}</option>))}
                  </SelectField>
                </div>
              </>
            ) : (
              <>
                <LoginField id="signup-business" label="Business / display name" icon={Building2} name="businessName" autoComplete="organization" placeholder={mode === 'provider' ? 'e.g. Kigali Craft Tours' : 'e.g. Horizon Agency'} value={partner.businessName} onChange={updatePartner('businessName')} error={fieldErrors.businessName} />
                <div className="rn-form-grid">
                  <CountryField value={partner.country} onChange={updatePartner('country')} error={fieldErrors.country} />
                  <LoginField id="signup-city" label="City" icon={MapPin} name="city" autoComplete="address-level2" placeholder="e.g. Kigali" value={partner.city} onChange={updatePartner('city')} error={fieldErrors.city} />
                </div>
                <div className="rn-form-grid">
                  <LoginField id="signup-partner-email" label="Email" icon={Mail} type="email" name="email" autoComplete="email" inputMode="email" placeholder="you@example.com" value={partner.email} onChange={updatePartner('email')} error={fieldErrors.email} />
                  <LoginField id="signup-username" label="Username" icon={User} name="username" autoComplete="username" placeholder="3-30 characters" value={partner.username} onChange={updatePartner('username')} error={fieldErrors.username} />
                </div>
              </>
            )}
            <button type="button" className="lg-submit" onClick={nextStep}>
              <span>Continue</span><ArrowRight className="lg-arrow" size={18} aria-hidden="true" />
            </button>
          </>
        )}

        {step === 1 && (
          <>
            <div>
              <LoginField id="signup-password" label="Password" icon={Lock} type="password" name="password" autoComplete="new-password" placeholder="At least 8 characters" value={passwordValue} onChange={mode === 'individual' ? update('password') : updatePartner('password')} error={fieldErrors.password} />
              <div className="lg-meter" aria-hidden="true" style={{ marginTop: 8 }}>
                {[0, 1, 2, 3].map((i) => <span key={i} className={i < passwordDots ? 'hit' : ''} />)}
              </div>
            </div>
            <LoginField id="signup-confirm" label="Confirm password" icon={Lock} type="password" name="confirmPassword" autoComplete="new-password" placeholder="Repeat your password" value={confirmValue} onChange={mode === 'individual' ? update('confirmPassword') : updatePartner('confirmPassword')} error={fieldErrors.confirmPassword} />

            <div>
              <label className="lg-remember" style={{ alignItems: 'flex-start', fontSize: 13, lineHeight: 1.6 }}>
                <input type="checkbox" checked={agreeValue} onChange={(e) => toggleAgree(e.target.checked)} />
                <span>I agree to the <a href="#" className="lg-link">Terms of Service</a> and <a href="#" className="lg-link">Privacy Policy</a></span>
              </label>
              <FieldError>{fieldErrors.agree}</FieldError>
            </div>

            <div className="lg-row">
              <button type="button" className="lg-back" onClick={backStep}><ArrowLeft size={16} aria-hidden="true" /> Back</button>
              <button type="submit" className="lg-submit">
                <span>{mode === 'individual' ? 'Create account' : mode === 'provider' ? 'Submit provider application' : 'Submit organisation application'}</span><ArrowRight className="lg-arrow" size={18} aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </form>

      <p className="lg-foot" style={{ marginTop: 18 }}>or sign up with</p>
      <SocialLoginRow />

      <p className="lg-foot" style={{ marginTop: 12 }}>
        Already have an account? <Link to="/login" className="lg-link">Sign in</Link>
      </p>
    </AuthJourneyShell>
  )
}
