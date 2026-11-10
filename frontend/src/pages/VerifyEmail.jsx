import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import useOtpFlow from '../components/auth/useOtpFlow'
import OtpCodeInput from '../components/auth/OtpCodeInput'
import { AuthShell, LoginField, ThreeDCard } from '../components/auth/AuthVisuals'
import { StatusBanner } from '../components/auth/AuthSteps'
import { validateEmail } from '../utils/validation'
import { consumeIntended } from '../utils/authRedirect'
import { Mail, ShieldCheck, ArrowRight, CheckCircle2, Heart, LoaderCircle } from 'lucide-react'

export default function VerifyEmail() {
  const navigate = useNavigate()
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
      navigate(data?.user?.profileCompleted ? consumeIntended() || '/discover' : '/setup')
    } catch {
      /* error surfaced by the hook */
    }
  }

  const skipTo = user?.profileCompleted ? '/discover' : '/setup'

  return (
    <AuthShell ariaLabel="Verify your email">
      <ThreeDCard>
        {done ? (
          <>
            <header className="lg-head">
              <div>
                <h2 className="lg-title">You&apos;re verified</h2>
                <p className="lg-sub">Email confirmed â€” redirecting you now.</p>
              </div>
              <div className="lg-orb success" aria-hidden="true">
                <div className="lg-orb-body"><span className="lg-orb-core"><Heart fill="currentColor" strokeWidth={0} /></span></div>
              </div>
            </header>

            <p className="lg-notice">
              <CheckCircle2 size={16} aria-hidden="true" />
              Thank you! Your email is verified and your account is fully confirmed. Let&apos;s get you where you&apos;re going.
            </p>

            <Link to={skipTo} className="lg-submit" style={{ marginTop: 20, textDecoration: 'none' }}>
              <span>Continue</span><ArrowRight className="lg-arrow" size={18} aria-hidden="true" />
            </Link>
          </>
        ) : (
          <>
            <header className="lg-head">
              <div>
                <h2 className="lg-title">Verify your email</h2>
                <p className="lg-sub">We sent a 6-digit code to your inbox.</p>
              </div>
              <div className={`lg-orb ${otp.error ? 'error' : (otp.sending || otp.verifying) ? 'typing' : ''}`} aria-hidden="true">
                <div className="lg-orb-body"><span className="lg-orb-core"><Heart fill="currentColor" strokeWidth={0} /></span></div>
              </div>
            </header>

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
                      ? <><LoaderCircle size={18} className="lg-spin" aria-hidden="true" /><span>Sending codeâ€¦</span></>
                      : <><span>Send verification code</span><ArrowRight className="lg-arrow" size={18} aria-hidden="true" /></>}
                  </button>
                </>
              ) : (
                <>
                  <div className="lg-notice" style={{ marginTop: 0, justifyContent: 'space-between' }}>
                    <span style={{ minWidth: 0 }}>
                      <strong style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>{otp.target}</strong>
                      <span style={{ fontSize: 11 }}>Code expires in 15 minutes</span>
                    </span>
                    <button
                      type="button"
                      disabled={otp.sending || otp.cooldown > 0}
                      onClick={start}
                      className="lg-back"
                      style={{ minHeight: 34, padding: '0 12px', fontSize: 12, flex: 'none' }}
                    >
                      {otp.cooldown > 0 ? `Resend in ${otp.cooldown}s` : 'Resend code'}
                    </button>
                  </div>

                  {otp.lastSend?.generic && (
                    <p className="lg-notice">
                      <ShieldCheck size={16} aria-hidden="true" />
                      If an account exists for this email, a code has been sent. Check spam or promotions if it doesn&apos;t arrive.
                    </p>
                  )}

                  <div>
                    <label className="lg-label" htmlFor="verify-code">Enter the 6-digit code</label>
                    <div className="lg-field" style={{ height: 'auto', padding: '10px 12px', justifyContent: 'center' }}>
                      <OtpCodeInput value={otp.code} onChange={otp.setCode} length={6} disabled={otp.verifying} autoFocus />
                    </div>
                  </div>

                  <button type="submit" disabled={otp.verifying || otp.code.length === 0} className="lg-submit">
                    {otp.verifying
                      ? <><LoaderCircle size={18} className="lg-spin" aria-hidden="true" /><span>Verifyingâ€¦</span></>
                      : <><span>Confirm email</span><ArrowRight className="lg-arrow" size={18} aria-hidden="true" /></>}
                  </button>

                  <div className="lg-options">
                    <button type="button" onClick={() => otp.reset()} className="lg-back" style={{ minHeight: 36, padding: '0 12px', fontSize: 12 }}>
                      Use a different email
                    </button>
                    {user ? (
                      <Link to={skipTo} className="lg-link">Do this later</Link>
                    ) : (
                      <Link to="/login" className="lg-link">Back to login</Link>
                    )}
                  </div>
                </>
              )}
            </form>

            <p className="lg-foot" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
              <ShieldCheck size={14} aria-hidden="true" />
              Your email is used to recover your account and send important updates.
              <Link to="/login" className="lg-link">Back to login</Link>
            </p>
          </>
        )}
      </ThreeDCard>
    </AuthShell>
  )
}
