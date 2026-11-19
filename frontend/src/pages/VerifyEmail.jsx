import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import useOtpFlow from '../components/auth/useOtpFlow'
import OtpCodeInput from '../components/auth/OtpCodeInput'
import { AuthJourneyShell } from '../components/auth/AuthJourneyShell'
import { LoginField } from '../components/auth/AuthVisuals'
import { StatusBanner } from '../components/auth/AuthSteps'
import { validateEmail } from '../utils/validation'
import { MEMBER_HOME, postAuthTarget } from '../utils/authRedirect'
import { Mail, ShieldCheck, ArrowRight, CheckCircle2, LoaderCircle, Sparkles } from 'lucide-react'

export default function VerifyEmail() {
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const { user, ready, login } = useAuth()
  const toast = useToast()
  const otp = useOtpFlow({ channel: 'email' })
  const [done, setDone] = useState(false)
  const autoSent = useRef(false)

  const paramEmail = (params.get('email') || '').trim()
  const codeAlreadySent = params.get('sent') === '1'

  useEffect(() => {
    if (!ready) return
    const value = otp.target || paramEmail || user?.email || ''
    if (value) {
      otp.setTarget(value)
      if (!autoSent.current && (paramEmail || user?.email)) {
        autoSent.current = true
        if (codeAlreadySent) {
          otp.markSent({ email: value })
        } else {
          otp.send(value).catch(() => {})
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  const start = async (e) => {
    e?.preventDefault()
    const value = otp.target.trim()
    if (!value) {
      otp.setError('Enter the email you signed up with.')
      return
    }
    if (!validateEmail(value)) {
      otp.setError('Enter a valid email address.')
      return
    }
    otp.send(value).catch(() => {})
  }

  const submit = async (e) => {
    e.preventDefault()
    try {
      const data = await otp.verify()
      if (data && data.token) login(data)
      toast.success('Your email has been verified. Welcome aboard!', { title: 'Email verified' })
      setDone(true)
      navigate(postAuthTarget(data?.user || user, location.state, MEMBER_HOME), { replace: true })
    } catch {
      /* error surfaced by the hook */
    }
  }

  const skipTo = user ? postAuthTarget(user, location.state, MEMBER_HOME, false) : '/login'

  return (
    <AuthJourneyShell
      journey="verify"
      ariaLabel="Verify your email"
      slides={[{
        id: 'verify',
        eyebrow: 'One quick step',
        headline: ['Confirm it’s', 'really you.'],
        description: 'A short code keeps your account safe and makes sure you can always get back in.',
        steps: ['Check your inbox for a 6-digit code', 'Enter it to confirm your email', 'Continue to set up your profile'],
        quote: 'Security, made simple and beautiful.',
        image: '/assets/images/3.png',
      }]}
    >
      {done ? (
        <>
          <div className="aj-head au-card-head" style={{ textAlign: 'center' }}>
            <div className="aj-success-seal" aria-hidden="true"><CheckCircle2 size={28} /></div>
            <h1 className="au-title">Email verified</h1>
            <p className="au-subtitle">Your account is confirmed. Let’s get you where you’re going.</p>
          </div>
          <Link to={skipTo} className="lg-submit" style={{ marginTop: 8, textDecoration: 'none' }}>
            <span>Continue</span><ArrowRight className="lg-arrow" size={18} aria-hidden="true" />
          </Link>
        </>
      ) : (
        <>
          <div className="aj-head au-card-head">
            <span className="au-kicker-card"><Sparkles size={13} aria-hidden="true" /> Verify email</span>
            <h1 className="au-title" style={{ marginTop: 10 }}>Enter your verification code</h1>
            <p className="au-subtitle">We sent a 6-digit code to your inbox. It expires in 15 minutes.</p>
          </div>

          <StatusBanner status="error" message={otp.error} />

          <form onSubmit={otp.target && otp.lastSend ? submit : start} noValidate className="lg-form">
            {!otp.lastSend ? (
              <>
                <LoginField
                  id="verify-email" label="Email address" icon={Mail}
                  type="email" name="email" autoComplete="email" inputMode="email"
                  placeholder="you@example.com" value={otp.target}
                  onChange={(e) => otp.setTarget(e.target.value)}
                />
                <button type="submit" disabled={otp.sending} className="lg-submit">
                  {otp.sending
                    ? <><LoaderCircle size={18} className="lg-spin" aria-hidden="true" /><span>Sending code…</span></>
                    : <><span>Send verification code</span><ArrowRight className="lg-arrow" size={18} aria-hidden="true" /></>}
                </button>
              </>
            ) : (
              <>
                <div className="lg-notice" style={{ marginTop: 0, justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ minWidth: 0 }}>
                    <strong style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>{otp.target}</strong>
                    <span className="aj-count" style={{ fontSize: 11, color: '#7a726f' }}>Code expires in 15 minutes</span>
                  </span>
                  <button type="button" disabled={otp.sending || otp.cooldown > 0} onClick={start} className="lg-back aj-resend" style={{ minHeight: 36, padding: '0 12px', fontSize: 12, flex: 'none' }}>
                    {otp.cooldown > 0 ? <span className="aj-count">Resend in {otp.cooldown}s</span> : 'Resend'}
                  </button>
                </div>

                {otp.lastSend?.generic && (
                  <p className="lg-notice">
                    <ShieldCheck size={16} aria-hidden="true" />
                    If an account exists for this email, a code has been sent. Check spam or promotions if it doesn&apos;t arrive.
                  </p>
                )}

                <div className="aj-otp-wrap">
                  <label className="lg-label" htmlFor="verify-code" style={{ textAlign: 'center', display: 'block' }}>6-digit code</label>
                  <OtpCodeInput className="aj-otp" value={otp.code} onChange={otp.setCode} length={6} disabled={otp.verifying} autoFocus />
                </div>

                <button type="submit" disabled={otp.verifying || otp.code.length === 0} className="lg-submit">
                  {otp.verifying
                    ? <><LoaderCircle size={18} className="lg-spin" aria-hidden="true" /><span>Verifying…</span></>
                    : <><span>Confirm email</span><ArrowRight className="lg-arrow" size={18} aria-hidden="true" /></>}
                </button>

                <div className="lg-options">
                  <button type="button" onClick={() => otp.reset()} className="lg-back" style={{ minHeight: 36, padding: '0 12px', fontSize: 12 }}>
                    Use a different email
                  </button>
                  {user ? <Link to={skipTo} className="lg-link">Do this later</Link> : <Link to="/login" className="lg-link">Back to login</Link>}
                </div>
              </>
            )}
          </form>

          <p className="lg-foot" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
            <ShieldCheck size={14} aria-hidden="true" /> Your email helps recover your account. <Link to="/login" className="lg-link">Back to login</Link>
          </p>
        </>
      )}
    </AuthJourneyShell>
  )
}
