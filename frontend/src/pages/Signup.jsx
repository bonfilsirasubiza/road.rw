import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { AlertCircle, ArrowRight, Building2, CalendarDays, CheckCircle2, Eye, EyeOff, Heart, Lock, Mail, MapPin, ShieldCheck, Sparkles, User } from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { AuthStyles, LoginField, LoveBackground, ThreeDCard, TRUST, useMedia } from '../components/auth/AuthVisuals'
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
  { key: 'individual', label: 'Individual', title: 'Create your account', subtitle: 'It only takes a minute.' },
  { key: 'provider', label: 'Provider', title: 'Become a Provider', subtitle: 'Offer experiences and services in minutes.' },
  { key: 'organisation', label: 'Organisation', title: 'Join as an Organisation', subtitle: 'Manage providers and listings for your agency.' }
]

const READABLE = { individual: 'individual', provider: 'provider', organisation: 'organisation' }

const SIGNUP_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=Inter:wght@400;500;600;700&display=swap');

.lg-page{
  --red:#D80F45; --red-d:#B8002F; --red-soft:#FFF0F4; --red-line:#F6C4D1;
  --ink:#111; --mute:#555; --line:#EDEDED; --white:#fff;
  --ease:cubic-bezier(.2,.8,.2,1);
  --sh:0 12px 28px -10px rgba(216,15,69,.55);
  --sh-h:0 24px 46px -16px rgba(216,15,69,.4);
  position:relative; isolation:isolate; min-height:100dvh; overflow:hidden;
  background:var(--white); color:var(--ink);
  font-family:'Inter','Plus Jakarta Sans',system-ui,sans-serif;
  -webkit-font-smoothing:antialiased; line-height:1.6;
}
.lg-page *,.lg-page *::before,.lg-page *::after{box-sizing:border-box}
.lg-page :focus-visible{outline:3px solid var(--ink);outline-offset:3px;border-radius:8px}

/* Background - matched to Login */
.lg-bg{position:fixed;inset:0;z-index:-3;background:radial-gradient(70% 65% at 62% 45%,#fff 0%,#fff 52%,var(--red-soft) 100%)}
.lg-bg::after{content:'';position:absolute;inset:0;background:
  radial-gradient(38% 40% at 92% 100%,rgba(216,15,69,.09),transparent 70%),
  radial-gradient(30% 30% at 8% 5%,rgba(216,15,69,.06),transparent 70%)}
.lg-fade{position:fixed;inset:0;z-index:-1;pointer-events:none;
  background:linear-gradient(90deg,rgba(255,255,255,.95) 0%,rgba(255,255,255,.8) 32%,rgba(255,255,255,0) 62%)}

/* Layout - EXACT MATCH TO LOGIN */
.lg-layout{position:relative;z-index:1;width:min(1700px,100%);min-height:100dvh;margin:0 auto;
  padding:32px clamp(16px,4vw,64px);display:grid;
  grid-template-columns:1.5fr minmax(380px,460px);align-items:center;gap:clamp(32px,6vw,100px)}
.lg-left{max-width:850px;animation:lg-left .9s var(--ease) both;position:relative}
@keyframes lg-left{from{opacity:0;transform:translateX(-24px)}to{opacity:1;transform:none}}

/* Brand wordmark */
.lg-brand{display:inline-flex;align-items:center;gap:14px;color:var(--ink);text-decoration:none}
.lg-brand:focus-visible{outline:2px solid var(--red);outline-offset:4px;border-radius:10px}
.lg-logo{position:relative;width:54px;height:54px;display:grid;place-items:center;flex:none;border-radius:50%;
  background:var(--red-soft);color:var(--red);border:1.5px solid var(--red-line);
  transition:transform .3s var(--ease)}
.lg-brand:hover .lg-logo{transform:scale(1.06) rotate(-4deg)}
.lg-logo b{font:700 26px/1 Fraunces,Georgia,serif;color:var(--red)}
.lg-brand-text{font:700 30px/1 Fraunces,Georgia,serif;letter-spacing:-.02em;color:var(--ink)}
.lg-brand-text i{font-style:normal;color:var(--red);border-bottom:3px solid var(--red)}

/* Left content */
.rn-left-body{margin-top:42px;max-width:720px}
.lg-eyebrow{display:inline-flex;align-items:center;gap:8px;background:var(--red-soft);color:var(--red);
  padding:6px 14px;border-radius:999px;font-size:.72rem;font-weight:800;letter-spacing:.18em;
  text-transform:uppercase;margin:0 0 16px;border:1.5px solid var(--red-line)}
.lg-eyebrow svg{flex:none}
.lg-headline{margin:0 0 18px;font-family:Fraunces,Georgia,'Times New Roman',serif;font-weight:700;
  line-height:1.05;letter-spacing:-.028em;font-size:clamp(2.4rem,5vw,4.2rem);color:var(--ink);text-wrap:balance}
.lg-headline i{font-style:italic;color:var(--red)}
.lg-desc{max-width:720px;margin:0;font-size:1.1rem;line-height:1.7;color:#444}
.lg-steps{list-style:none;margin:26px 0 0;padding:0;display:grid;gap:14px}
.lg-steps li{display:flex;align-items:center;gap:12px;font-size:1rem;font-weight:600;line-height:1.4;color:var(--ink)}
.lg-steps .chk{display:grid;place-items:center;width:26px;height:26px;flex:none;border-radius:50%;
  background:linear-gradient(145deg,#fff,#FFE6EC);color:var(--red);border:1.5px solid var(--red-line);
  box-shadow:0 6px 12px -6px rgba(216,15,69,.4);transition:transform .3s var(--ease)}
.lg-steps li:hover .chk{transform:scale(1.14) rotate(-6deg)}
.lg-quote{margin:28px 0 0;padding-left:16px;border-left:4px solid var(--red);
  font:italic 500 1.25rem/1.5 Georgia,serif;color:var(--ink)}

/* Trust row */
.lg-trust{display:flex;flex-wrap:wrap;align-items:center;gap:8px 0;margin:32px 0 0;padding:0;list-style:none;
  font-size:.85rem;font-weight:600;color:#333}
.lg-trust li{display:flex;align-items:center;gap:8px}
.lg-trust li+li{margin-left:20px;padding-left:20px;border-left:1px solid #F0C9D3}
.lg-trust svg{color:var(--red)}

/* Reveal animations */
.rn-reveal{opacity:0;animation:lg-rise .9s var(--ease) both;animation-delay:calc(var(--i,0)*.13s + .15s)}
@keyframes lg-rise{from{opacity:0;transform:translateY(18px);filter:blur(5px)}to{opacity:1;transform:none;filter:none}}

/* Right card */
.lg-right{display:flex;justify-content:center;width:100%;perspective:1200px;
  animation:lg-in .95s var(--ease) .15s both}
@keyframes lg-in{from{opacity:0;transform:translateY(30px) scale(.96)}to{opacity:1;transform:none}}
.lg-card{position:relative;isolation:isolate;width:100%;max-width:460px;padding:36px 34px 28px;
  border-radius:28px;color:var(--ink);background:#fff;
  border:1.5px solid var(--red-line);
  box-shadow:0 1px 3px rgba(0,0,0,.04),0 30px 60px -36px rgba(216,15,69,.45);
  transition:transform .3s var(--ease),box-shadow .35s var(--ease),border-color .3s;
  overflow:hidden}
.lg-card:hover{box-shadow:0 24px 50px -18px rgba(216,15,69,.35),0 1px 3px rgba(0,0,0,.04)}
.lg-card:focus-within{border-color:var(--red)}

/* Head */
.lg-head{display:flex;align-items:center;justify-content:space-between;gap:16px}
.lg-head>div:first-child{min-width:0}
.lg-title{margin:0;font-family:var(--serif);font-weight:700;font-size:2rem;
  line-height:1.12;letter-spacing:-.02em;color:var(--ink);text-wrap:balance}
.lg-sub{margin:8px 0 0;font-size:.95rem;line-height:1.6;color:var(--mute);animation:lg-fade .45s ease both}

/* Fields */
.lg-label{display:block;margin:0 0 6px 3px;font-size:.72rem;font-weight:800;color:var(--ink);
  letter-spacing:.06em;text-transform:uppercase;transition:color .2s}
.lg-field{position:relative;display:flex;align-items:center;gap:11px;height:56px;padding:0 14px;
  border-radius:16px;background:#fff;border:1.5px solid var(--red-line);
  transition:border-color .25s,box-shadow .3s,background .25s,transform .2s}
.lg-field:hover{border-color:var(--red)}
.lg-field:focus-within{border-color:var(--red);box-shadow:0 0 0 4px rgba(216,15,69,.14);transform:translateY(-1px)}
.lg-field.invalid{border-color:var(--red);background:var(--red-soft);animation:lg-shake .35s}
@keyframes lg-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.lg-field-icon{width:18px;height:18px;flex:none;color:var(--mute);transition:color .25s,transform .3s var(--ease)}
.lg-field:focus-within .lg-field-icon{color:var(--red);transform:rotate(-6deg) scale(1.1)}

.lg-field input,
.lg-field select,
.lg-field textarea{
  -webkit-appearance:none;appearance:none;display:block;flex:1 1 auto;width:100%;min-width:0;height:100%;margin:0;padding:0;
  border:0 !important;border-radius:0 !important;outline:0 !important;box-shadow:none !important;
  background:transparent !important;color:var(--ink);
  font:500 1rem Inter,sans-serif;letter-spacing:.01em}
.lg-field input::placeholder,
.lg-field select::placeholder,
.lg-field textarea::placeholder{color:#9a9a9a;opacity:1}
.lg-field input:disabled,
.lg-field select:disabled,
.lg-field textarea:disabled{opacity:.6;cursor:not-allowed}
.lg-textarea{min-height:120px;padding:14px 13px;align-items:flex-start;height:auto}

/* Eye toggle */
.lg-eye{display:grid;place-items:center;width:34px;height:34px;flex:none;border:0;border-radius:50%;
  background:transparent;color:var(--mute);cursor:pointer;transition:background .2s,color .2s,transform .3s var(--ease)}
.lg-eye:hover{background:var(--red-soft);color:var(--red)}
.lg-eye:focus-visible{outline:2px solid var(--red);outline-offset:2px}

/* Error */
.lg-error{display:flex;align-items:flex-start;gap:6px;margin:6px 0 0 4px;font-size:.78rem;font-weight:600;
  color:var(--red-d);animation:lg-fade .2s ease both}
.lg-error svg{flex:none;margin-top:1px}

/* Password meter */
.lg-meter{display:flex;gap:4px;margin:8px 0 0 4px;height:4px}
.lg-meter span{flex:1;height:4px;border-radius:99px;background:var(--line);transition:background .3s}
.lg-meter span.hit{background:var(--red)}

/* Options + remember */
.lg-options{display:flex;align-items:center;justify-content:space-between;gap:12px;
  font-size:.88rem;font-weight:500;color:var(--mute)}
.lg-remember{display:inline-flex;align-items:center;gap:8px;cursor:pointer;color:var(--ink)}
.lg-remember input{width:16px;height:16px;margin:0;accent-color:var(--red);cursor:pointer}
.lg-remember input:focus-visible{outline:2px solid var(--red);outline-offset:2px}

/* Link */
.lg-link{color:var(--red);font-weight:700;text-decoration:none;border-radius:3px;transition:color .2s}
.lg-link:hover{color:var(--red-d);text-decoration:underline;text-underline-offset:3px}
.lg-link:focus-visible{outline:2px solid var(--red);outline-offset:3px}

/* Submit */
.lg-submit{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;width:100%;
  min-height:56px;margin-top:4px;border:0;border-radius:999px;overflow:hidden;color:#fff;cursor:pointer;
  font:700 1rem Inter,sans-serif;background:linear-gradient(135deg,#E0123F,var(--red-d));
  box-shadow:var(--sh);transition:transform .2s var(--ease),box-shadow .3s,filter .3s}
.lg-submit::before{content:'';position:absolute;top:-70%;left:-35%;width:25%;height:240%;background:rgba(255,255,255,.35);
  transform:rotate(24deg);transition:transform .7s;pointer-events:none}
.lg-submit:hover:not(:disabled){transform:translateY(-2px);box-shadow:var(--sh-h);filter:brightness(1.03)}
.lg-submit:hover:not(:disabled)::before{transform:translateX(520%) rotate(24deg)}
.lg-submit:active:not(:disabled){transform:scale(.985)}
.lg-submit:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.lg-submit:disabled{cursor:wait;opacity:.85}
.lg-submit>*{position:relative;z-index:1}
.lg-arrow{transition:transform .2s}
.lg-submit:hover:not(:disabled) .lg-arrow{transform:translateX(4px)}
.lg-spin{animation:lg-spin 1s linear infinite}
@keyframes lg-spin{to{transform:rotate(360deg)}}

/* Footer */
.lg-foot{margin:18px 0 0;text-align:center;font-size:.9rem;color:var(--mute)}

/* Status banner */
.lg-status{display:flex;align-items:flex-start;gap:9px;margin-top:16px;padding:11px 13px;border-radius:13px;
  font-size:.85rem;line-height:1.5;animation:lg-fade .3s ease both;border:1.5px solid}
.lg-status svg{flex:none;margin-top:2px}
.lg-status.error{background:var(--red-soft);border-color:var(--red-line);color:var(--red-d)}
.lg-status.success{background:var(--red-soft);border-color:var(--red-line);color:var(--ink)}
.lg-status.success svg{color:var(--red)}
@keyframes lg-fade{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}

/* Mode tabs */
.rn-mode-tabs{display:flex;gap:6px;margin-top:20px}
.rn-mode-tab{flex:1;min-height:40px;padding:0 8px;border-radius:999px;border:1.5px solid var(--red-line);background:#fff;color:var(--mute);font:700 .75rem 'Inter',system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;cursor:pointer;transition:background .2s,color .2s,border-color .2s,transform .2s}
.rn-mode-tab:hover{background:var(--red-soft);color:var(--red);border-color:var(--red)}
.rn-mode-tab.on{background:var(--red-soft);border-color:var(--red);color:var(--red)}

/* Notice */
.lg-notice{display:flex;align-items:flex-start;gap:8px;margin-top:16px;padding:11px 13px;border-radius:13px;
  font-size:13px;line-height:1.55;background:var(--red-soft);border:1.5px solid var(--red-line);color:var(--ink)}
.lg-notice svg{flex:none;margin-top:1px;color:var(--red)}

/* Form grid */
.rn-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}

/* Form */
.lg-form{display:grid;gap:18px;margin-top:24px}

/* Social row wrapper */
.rn-social{margin-top:24px}

/* Responsive */
@media (max-width:1000px){
  .lg-layout{grid-template-columns:1.2fr minmax(360px,440px);gap:40px;padding:32px}
  .lg-headline{font-size:clamp(2.2rem,4.4vw,3rem)}
}
@media (max-width:980px){
  .lg-layout{grid-template-columns:1fr;gap:22px;padding:40px 24px;align-content:center}
  .lg-left{text-align:center;max-width:100%;margin:0 auto}
  .lg-steps{justify-items:center}
  .lg-quote{text-align:left}
  .lg-trust{justify-content:center}
  .lg-headline{font-size:clamp(2.2rem,8vw,3rem)}
  .lg-right{justify-content:center;max-width:480px;margin:0 auto}
  .lg-card{padding:32px 28px 24px;border-radius:24px}
  .lg-title{font-size:1.8rem}
  .lg-logo{width:46px;height:46px}.lg-logo b{font-size:22px}.lg-brand-text{font-size:26px}
}
@media (max-width:560px){
  .rn-form-grid{grid-template-columns:1fr}
  .rn-mode-tabs{flex-wrap:wrap}
  .rn-mode-tab{flex:1 1 30%}
}

@media (prefers-reduced-motion:reduce){
  .lg-page *,.lg-page *::before,.lg-page *::after{
    animation-duration:.001ms !important;animation-iteration-count:1 !important;
    transition-duration:.001ms !important;transition-delay:0s !important;
  }
  .rn-reveal{opacity:1}
  .lg-field.invalid{animation:none}
}
`

function FieldError({ children }) {
  if (!children) return null
  return <p className="lg-error"><AlertCircle size={14} aria-hidden="true" /> {children}</p>
}

function SelectField({ id, label, icon: Icon = MapPin, value, onChange, error, children, disabled }) {
  return (
    <div>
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
    <SelectField
      id="signup-country" label="Country" icon={MapPin}
      value={value} onChange={onChange} error={error} disabled={loading}
    >
      <option value="" disabled>{loading ? 'Loading countriesâ€¦' : 'Select a countryâ€¦'}</option>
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
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const mobile = useMedia('(max-width: 760px)')
  const finePointer = useMedia('(hover: hover) and (pointer: fine)')

  const wanted = searchParams.get('mode')

  const [mode, setMode] = useState(READABLE[wanted] || 'individual')

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    dob: '',
    gender: 'FEMALE',
    password: '',
    confirmPassword: '',
    agree: false
  })

  const [partner, setPartner] = useState({
    businessName: '',
    country: '',
    city: '',
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
    agree: false
  })

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [generalError, setGeneralError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(null)
  const [step, setStep] = useState(0)

  const update = (name) => (e) => {
    setForm({ ...form, [name]: e.target.value })
    if (fieldErrors[name]) setFieldErrors((p) => ({ ...p, [name]: undefined }))
    if (name === 'password' || name === 'confirmPassword') {
      if (fieldErrors.confirmPassword) setFieldErrors((p) => ({ ...p, confirmPassword: undefined }))
    }
    if (generalError) setGeneralError('')
  }

  const updatePartner = (name) => (e) => {
    setPartner({ ...partner, [name]: e.target.value })
    if (fieldErrors[name]) setFieldErrors((p) => ({ ...p, [name]: undefined }))
    if (name === 'password' || name === 'confirmPassword') {
      if (fieldErrors.confirmPassword) setFieldErrors((p) => ({ ...p, confirmPassword: undefined }))
    }
    if (generalError) setGeneralError('')
  }

  const toggleAgree = (checked) => {
    if (mode === 'individual') setForm({ ...form, agree: checked })
    else setPartner({ ...partner, agree: checked })
    if (fieldErrors.agree) setFieldErrors((p) => ({ ...p, agree: undefined }))
  }

  const switchMode = (next) => {
    setMode(next)
    setFieldErrors({})
    setGeneralError('')
    setStep(0)
  }

  const validateDetails = () => {
    const errors = {}
    if (mode === 'individual') {
      if (!form.firstName.trim()) errors.firstName = 'First name is required'
      else if (!/^[A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F'\- ]{1,49}$/.test(form.firstName.trim()))
        errors.firstName = 'First name must contain only letters'
      if (!form.lastName.trim()) errors.lastName = 'Last name is required'
      else if (!/^[A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F'\- ]{1,49}$/.test(form.lastName.trim()))
        errors.lastName = 'Last name must contain only letters'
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
      else if (!/^[a-zA-Z0-9_.]{3,30}$/.test(partner.username.trim()))
        errors.username = 'Username must be 3-30 characters (letters, numbers, underscores, dots)'
    }
    setFieldErrors(errors)
    if (Object.keys(errors).length) {
      setGeneralError('Please check the highlighted fields.')
      return false
    }
    setGeneralError('')
    return true
  }

  const nextStep = () => {
    if (validateDetails()) setStep(1)
  }

  const backStep = () => {
    setFieldErrors({})
    setGeneralError('')
    setStep(0)
  }

  const submitIndividual = async () => {
    const errors = {}
    const name = `${form.firstName.trim()} ${form.lastName.trim()}`.trim()
    if (!form.firstName.trim()) errors.firstName = 'First name is required'
    else if (!/^[A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F'\- ]{1,49}$/.test(form.firstName.trim()))
      errors.firstName = 'First name must contain only letters'
    if (!form.lastName.trim()) errors.lastName = 'Last name is required'
    else if (!/^[A-Za-z\u00C0-\u024F][A-Za-z\u00C0-\u024F'\- ]{1,49}$/.test(form.lastName.trim()))
      errors.lastName = 'Last name must contain only letters'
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
    if (Object.keys(errors).length) {
      setFieldErrors(errors)
      return
    }

    setSubmitting(true)
    setFieldErrors({})
    setGeneralError('')
    try {
      const username = form.email.trim().split('@')[0]
        .replace(/[^a-zA-Z0-9_.]/g, '')
        .slice(0, 30) || `user${Date.now()}`
      const { data } = await api.post('/auth/register', {
        username,
        email: form.email.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        accountType: 'INDIVIDUAL',
        displayName: name,
        dob: form.dob,
        gender: form.gender
      })
      login(data)
      rememberIntended(
        sanitizeReturnTo(searchParams.get('redirect')) || intendedDestination(location.state)
      )
      navigate(`/verify-email?email=${encodeURIComponent(form.email.trim())}&sent=1`)
    } catch (err) {
      const resp = err.response?.data || {}
      if (resp.fieldErrors && typeof resp.fieldErrors === 'object') {
        setFieldErrors(resp.fieldErrors)
        if (['firstName', 'lastName', 'email', 'dob', 'gender'].some((k) => resp.fieldErrors[k])) setStep(0)
      } else if (resp.message) {
        setGeneralError(resp.message)
      } else {
        setGeneralError('Unable to create your account. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const submitPartner = async () => {
    const errors = {}
    const accountType = mode === 'provider' ? 'PROVIDER' : 'ORGANISATION_AGENCY'
    const eq = validateEmail(partner.email.trim())
    if (!partner.businessName.trim()) errors.businessName = 'Business / display name is required'
    else if (partner.businessName.trim().length > 120) errors.businessName = 'Name must be at most 120 characters'
    if (!eq.valid) errors.email = eq.message
    if (!partner.username.trim()) errors.username = 'A username is required'
    else if (!/^[a-zA-Z0-9_.]{3,30}$/.test(partner.username.trim()))
      errors.username = 'Username must be 3-30 characters (letters, numbers, underscores, dots)'
    const pq = validatePassword(partner.password)
    if (!pq.valid) errors.password = pq.message
    if (partner.confirmPassword !== partner.password) errors.confirmPassword = 'Passwords do not match.'
    if (!partner.agree) errors.agree = 'You must accept the Terms of Service to continue.'
    if (Object.keys(errors).length) {
      setFieldErrors(errors)
      return
    }

    setSubmitting(true)
    setFieldErrors({})
    setGeneralError('')
    try {
      const { data } = await api.post('/auth/partner-apply', {
        accountType,
        email: partner.email.trim(),
        username: partner.username.trim(),
        password: partner.password,
        confirmPassword: partner.confirmPassword,
        businessName: partner.businessName.trim(),
        country: partner.country,
        city: partner.city.trim()
      })
      login(data)
      setSubmitted(accountType)
    } catch (err) {
      const resp = err.response?.data || {}
      if (resp.fieldErrors && typeof resp.fieldErrors === 'object') {
        setFieldErrors(resp.fieldErrors)
        if (['businessName', 'email', 'username', 'country', 'city'].some((k) => resp.fieldErrors[k])) setStep(0)
      } else if (resp.message) {
        setGeneralError(resp.message)
      } else {
        setGeneralError('Unable to submit your application. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const submit = (e) => {
    e.preventDefault()
    if (step === 0) {
      nextStep()
      return
    }
    if (!validateDetails()) {
      setStep(0)
      return
    }
    if (mode === 'individual') submitIndividual()
    else submitPartner()
  }

  const headline = { ...MODES.find((m) => m.key === mode) }

  if (submitted) {
    const isProvider = submitted === 'PROVIDER'
    const dest = isProvider ? '/provider' : '/organization'
    return (
      <div className="lg-page">
        <style>{SIGNUP_CSS}</style>
        <AuthStyles />
        <div className="lg-bg" aria-hidden="true" />
        <LoveBackground reduced={reduced} mobile={mobile} finePointer={finePointer} />
        <div className="lg-fade" aria-hidden="true" />
        <main className="lg-layout">
          <section className="lg-right" aria-label="Application received">
            <ThreeDCard>
              <header className="lg-head">
                <div>
                  <h2 className="lg-title">Application received</h2>
                  <p className="lg-sub">
                    Thanks{partner.businessName.trim() ? `, ${partner.businessName.trim()}` : ''}! Your{' '}
                    {isProvider ? 'provider' : 'organisation'} account has been created.
                  </p>
                </div>
                <div className="lg-orb success" aria-hidden="true">
                  <div className="lg-orb-body"><span className="lg-orb-core"><Heart fill="currentColor" strokeWidth={0} /></span></div>
                </div>
              </header>

              <p className="lg-notice" style={{ marginTop: 20 }}>
                <ShieldCheck size={16} aria-hidden="true" />
                Your account is pending administrator approval. You can sign in now and start preparing your profile, but your listings go live only once an admin confirms your application.
              </p>

              <button type="button" onClick={() => navigate(dest)} className="lg-submit" style={{ marginTop: 20 }}>
                <span>Go to my dashboard</span><ArrowRight className="lg-arrow" size={18} aria-hidden="true" />
              </button>

              <p className="lg-foot">
                You are already signed in. We will email <strong>{partner.email.trim()}</strong> once your account is approved.
              </p>
            </ThreeDCard>
          </section>
        </main>
      </div>
    )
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

  return (
    <div className="lg-page">
      <style>{SIGNUP_CSS}</style>
      <AuthStyles />
      <div className="lg-bg" aria-hidden="true" />
      <LoveBackground reduced={reduced} mobile={mobile} finePointer={finePointer} />
      <div className="lg-fade" aria-hidden="true" />
      <main className="lg-layout">
        <section className="lg-left" aria-label="Join ROAD">
          <svg className="lg-heartline" viewBox="0 0 140 110" aria-hidden="true">
            <path pathLength="1" d="M70 90 C28 62 10 42 10 26 C10 12 22 4 36 4 C50 4 62 12 70 26 C78 12 90 4 104 4 C118 4 130 12 130 26 C130 42 112 62 70 90 Z" />
            <path pathLength="1" d="M2 104 C30 92 52 106 70 90 C90 72 118 86 138 80" />
          </svg>
          <Link to="/" className="lg-brand" aria-label="ROAD.rw home">
            <span className="lg-logo" aria-hidden="true"><b>R</b></span>
            <span className="lg-brand-text">Road<i>.rw</i></span>
          </Link>
          <div className="rn-left-body">
            <p className="lg-eyebrow rn-reveal" style={{ '--i': 0 }}>
              <Sparkles size={14} aria-hidden="true" /> Create your account
            </p>
            <h1 className="lg-headline rn-reveal" style={{ '--i': 1 }}>
              Join ROAD and find your <i>people</i>
            </h1>
            <p className="lg-desc rn-reveal" style={{ '--i': 2 }}>
              Meet people who match your energy, discover places worth showing up for, and keep every plan in one calm place.
            </p>
            <ul className="lg-steps rn-reveal" style={{ '--i': 3 }}>
              <li><span className="chk"><CheckCircle2 size={13} strokeWidth={3} aria-hidden="true" /></span> Thoughtful matches, not endless swiping</li>
              <li><span className="chk"><CheckCircle2 size={13} strokeWidth={3} aria-hidden="true" /></span> Plans, messages and moments together</li>
              <li><span className="chk"><CheckCircle2 size={13} strokeWidth={3} aria-hidden="true" /></span> Your details stay private until you share</li>
            </ul>
            <p className="lg-quote rn-reveal" style={{ '--i': 4 }}>
              â€œThe right people are already on ROAD. This is where you meet them.â€
            </p>
            <ul className="lg-trust rn-reveal" style={{ '--i': 5 }} aria-label="Why members trust Road.rw">
              {TRUST.map(({ Icon, label }) => (
                <li key={label}><Icon size={20} aria-hidden="true" /> {label}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="lg-right" aria-label="Create your account">
          <ThreeDCard>
            <header className="lg-head">
              <div>
                <h2 className="lg-title">{headline.title}</h2>
                <p className="lg-sub">{headline.subtitle}</p>
              </div>
              <div className={`lg-orb ${submitting ? 'typing' : generalError ? 'error' : ''}`} aria-hidden="true">
                <div className="lg-orb-body"><span className="lg-orb-core"><Heart fill="currentColor" strokeWidth={0} /></span></div>
              </div>
            </header>

            <div className="rn-mode-tabs">
              {MODES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => switchMode(m.key)}
                  className={`rn-mode-tab ${mode === m.key ? 'on' : ''}`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <StatusBanner status="error" message={generalError} className="lg-status" />

        {mode !== 'individual' && (
          <p className="lg-notice">
            <ShieldCheck size={16} aria-hidden="true" />
            Reviewed by a ROAD.rw administrator. You can sign in right away to set up your profile â€” it goes live once approved.
          </p>
        )}

        <form className="lg-form" onSubmit={submit} noValidate aria-busy={submitting ? 'true' : undefined}>
          <div className="lg-meter" aria-hidden="true" style={{ margin: '0 4px 18px' }}>
            {[0, 1].map((i) => <span key={i} className={i <= step ? 'hit' : ''} />)}
          </div>

          {step === 0 && (
            <>
              {mode === 'individual' ? (
            <>
              <div className="rn-form-grid">
                <div>
                  <LoginField
                    id="signup-first-name" label="First name" icon={User}
                    name="firstName" autoComplete="given-name" placeholder="Jane"
                    value={form.firstName} onChange={update('firstName')} disabled={submitting}
                  />
                  <FieldError>{fieldErrors.firstName}</FieldError>
                </div>
                <div>
                  <LoginField
                    id="signup-last-name" label="Last name" icon={User}
                    name="lastName" autoComplete="family-name" placeholder="Doe"
                    value={form.lastName} onChange={update('lastName')} disabled={submitting}
                  />
                  <FieldError>{fieldErrors.lastName}</FieldError>
                </div>
              </div>

              <div>
                <LoginField
                  id="signup-email" label="Email" icon={Mail}
                  type="email" name="email" autoComplete="email" inputMode="email"
                  placeholder="you@example.com" value={form.email}
                  onChange={update('email')} disabled={submitting}
                />
                <FieldError>{fieldErrors.email}</FieldError>
              </div>

              <div className="rn-form-grid">
                <div>
                  <LoginField
                    id="signup-dob" label="Date of birth" icon={CalendarDays}
                    type="date" name="dob" autoComplete="bday"
                    value={form.dob} onChange={update('dob')} disabled={submitting}
                  />
                  <FieldError>{fieldErrors.dob}</FieldError>
                </div>
                <div>
                  <SelectField
                    id="signup-gender" label="Gender" icon={User}
                    value={form.gender} onChange={update('gender')} error={fieldErrors.gender}
                    disabled={submitting}
                  >
                    {GENDERS.map((g) => (
                      <option key={g.value} value={g.value}>{g.label}</option>
                    ))}
                  </SelectField>
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <LoginField
                  id="signup-business" label="Business / display name" icon={Building2}
                  name="businessName" autoComplete="organization"
                  placeholder={mode === 'provider' ? 'e.g. Kigali Craft Tours' : 'e.g. ACB Dating Agency'}
                  value={partner.businessName} onChange={updatePartner('businessName')} disabled={submitting}
                />
                <FieldError>{fieldErrors.businessName}</FieldError>
              </div>

              <div className="rn-form-grid">
                <div>
                  <CountryField value={partner.country} onChange={updatePartner('country')} error={fieldErrors.country} />
                </div>
                <div>
                  <LoginField
                    id="signup-city" label="City" icon={MapPin}
                    name="city" autoComplete="address-level2" placeholder="e.g. Kigali"
                    value={partner.city} onChange={updatePartner('city')} disabled={submitting}
                  />
                  <FieldError>{fieldErrors.city}</FieldError>
                </div>
              </div>

              <div className="rn-form-grid">
                <div>
                  <LoginField
                    id="signup-partner-email" label="Email" icon={Mail}
                    type="email" name="email" autoComplete="email" inputMode="email"
                    placeholder="you@example.com" value={partner.email}
                    onChange={updatePartner('email')} disabled={submitting}
                  />
                  <FieldError>{fieldErrors.email}</FieldError>
                </div>
                <div>
                  <LoginField
                    id="signup-username" label="Username" icon={User}
                    name="username" autoComplete="username" placeholder="3-30 characters"
                    value={partner.username} onChange={updatePartner('username')} disabled={submitting}
                  />
                  <FieldError>{fieldErrors.username}</FieldError>
                </div>
              </div>
            </>
              )}
            </>
          )}

          {step === 0 && (
            <button type="button" className="lg-submit" onClick={nextStep}>
              Continue
              <ArrowRight className="lg-arrow" size={18} aria-hidden="true" />
            </button>
          )}

          {step === 1 && (
            <>
              <div>
                <LoginField
                  id="signup-password" label="Password" icon={Lock}
              type={showPassword ? 'text' : 'password'} name="password" autoComplete="new-password"
              placeholder="At least 8 characters" value={passwordValue}
              onChange={mode === 'individual' ? update('password') : updatePartner('password')}
              disabled={submitting}
              right={(
                <button type="button" className="lg-eye" onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword} aria-controls="signup-password">
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              )}
            />
            <FieldError>{fieldErrors.password}</FieldError>
            <div className="lg-meter" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => <span key={i} className={i < passwordDots ? 'hit' : ''} />)}
            </div>
          </div>

          <div>
            <LoginField
              id="signup-confirm" label="Confirm password" icon={Lock}
              type={showConfirm ? 'text' : 'password'} name="confirmPassword" autoComplete="new-password"
              placeholder="Repeat your password" value={confirmValue}
              onChange={mode === 'individual' ? update('confirmPassword') : updatePartner('confirmPassword')}
              disabled={submitting}
              right={(
                <button type="button" className="lg-eye" onClick={() => setShowConfirm((s) => !s)}
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                  aria-pressed={showConfirm} aria-controls="signup-confirm">
                  {showConfirm ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              )}
            />
            <FieldError>{fieldErrors.confirmPassword}</FieldError>
          </div>

          <div>
            <label className="lg-remember" style={{ alignItems: 'flex-start', fontSize: 13, lineHeight: 1.6 }}>
              <input
                type="checkbox"
                checked={agreeValue}
                onChange={(e) => toggleAgree(e.target.checked)}
              />
              <span>
                I agree to the{' '}
                <a href="#" className="lg-link">Terms of Service</a>{' '}
                and{' '}
                <a href="#" className="lg-link">Privacy Policy</a>
              </span>
            </label>
            <FieldError>{fieldErrors.agree}</FieldError>
          </div>

              <div className="lg-row">
                <button type="button" className="lg-back" onClick={backStep} disabled={submitting}>Back</button>
                <button type="submit" disabled={submitting} className="lg-submit">
                  {submitting
                    ? 'Submittingâ€¦'
                    : mode === 'individual'
                      ? 'Create account and continue'
                      : mode === 'provider'
                        ? 'Submit Provider Application'
                        : 'Submit Organisation Application'}
                  {!submitting && <ArrowRight className="lg-arrow" size={18} aria-hidden="true" />}
                </button>
              </div>
            </>
          )}
        </form>

        <p className="lg-foot rn-social">or sign up with</p>
        <SocialLoginRow />

        <p className="lg-foot">
          Already have an account? <Link to="/login" className="lg-link">Sign in</Link>
        </p>
          </ThreeDCard>
        </section>
      </main>
    </div>
  )
}
