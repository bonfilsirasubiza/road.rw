import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import { validateEmail } from '../utils/validation'
import { AuthShell, LoginField, ThreeDCard } from '../components/auth/AuthVisuals'
import { StatusBanner } from '../components/auth/AuthSteps'
import { Mail, KeyRound, ShieldCheck, ArrowLeft, Heart, LoaderCircle } from 'lucide-react'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState(null)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = async (e) => {
    e?.preventDefault()
    const value = email.trim()
    if (!value) {
      setError('Enter the email you signed up with.')
      return
    }
    const emailCheck = validateEmail(value)
    if (!emailCheck.valid) {
      setError(emailCheck.message)
      return
    }
    setError(null)
    setSending(true)
    try {
      await api.post('/auth/forgot-password', { email: value })
    } catch {
      // Generic security behaviour: never reveal whether an account exists.
    } finally {
      setSending(false)
      setSent(true)
    }
  }

  return (
    <AuthShell ariaLabel="Reset your password">
      <ThreeDCard>
        {sent ? (
          <>
            <header className="lg-head">
              <div>
                <h2 className="lg-title">Check your inbox</h2>
                <p className="lg-sub">Reset instructions are headed your way.</p>
              </div>
              <div className="lg-orb success" aria-hidden="true">
                <div className="lg-orb-body"><span className="lg-orb-core"><Heart fill="currentColor" strokeWidth={0} /></span></div>
              </div>
            </header>

            <p className="lg-notice">
              <Mail size={16} aria-hidden="true" />
              If an account exists for <strong>{email.trim()}</strong>, we&apos;ve sent a 6-digit reset code and a reset link to your inbox (it arrives from our Gmail-sending account). It should arrive within a few minutes â€” be sure to check your spam or promotions folder.
            </p>

            <p className="lg-notice">
              <ShieldCheck size={16} aria-hidden="true" />
              Didn&apos;t get an email? Confirm you used the email you signed up with, check spam/junk, then try requesting again in a few minutes.
            </p>

            <button type="button" disabled={sending} onClick={submit} className="lg-submit" style={{ marginTop: 16 }}>
              {sending
                ? <><LoaderCircle size={18} className="lg-spin" aria-hidden="true" /><span>Resendingâ€¦</span></>
                : <><span>Resend reset email</span><Mail size={18} aria-hidden="true" /></>}
            </button>

            <Link to="/login" className="lg-submit" style={{ marginTop: 10, textDecoration: 'none' }}>
              <ArrowLeft size={18} aria-hidden="true" /><span>Back to login</span>
            </Link>
          </>
        ) : (
          <>
            <header className="lg-head">
              <div>
                <h2 className="lg-title">Reset your password</h2>
                <p className="lg-sub">We&apos;ll email you a 6-digit code to set a new one.</p>
              </div>
              <div className={`lg-orb ${error ? 'error' : sending ? 'typing' : ''}`} aria-hidden="true">
                <div className="lg-orb-body"><span className="lg-orb-core"><Heart fill="currentColor" strokeWidth={0} /></span></div>
              </div>
            </header>

            <StatusBanner status="error" message={error} />

            <form onSubmit={submit} noValidate className="lg-form">
              <LoginField
                id="forgot-email" label="Email address" icon={Mail}
                type="email" name="email" autoComplete="email" inputMode="email"
                placeholder="you@example.com" value={email}
                onChange={(e) => { setEmail(e.target.value); setError(null) }}
              />

              <button type="submit" disabled={sending} className="lg-submit">
                {sending
                  ? <><LoaderCircle size={18} className="lg-spin" aria-hidden="true" /><span>Sendingâ€¦</span></>
                  : <><KeyRound size={18} aria-hidden="true" /><span>Send reset code</span></>}
              </button>
            </form>

            <p className="lg-foot">
              Remembered it after all? <Link to="/login" className="lg-link">Back to login</Link>
            </p>
          </>
        )}

        <p className="lg-foot" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
          <ShieldCheck size={14} aria-hidden="true" />
          For security, we never reveal whether an account exists.
          <Link to="/" className="lg-link">â† Back to home</Link>
        </p>
      </ThreeDCard>
    </AuthShell>
  )
}
