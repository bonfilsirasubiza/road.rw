import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import { validateEmail } from '../utils/validation'
import { AuthJourneyShell } from '../components/auth/AuthJourneyShell'
import { LoginField } from '../components/auth/AuthVisuals'
import { StatusBanner } from '../components/auth/AuthSteps'
import { Mail, KeyRound, ShieldCheck, ArrowLeft, LoaderCircle, CheckCircle2 } from 'lucide-react'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState(null)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = async (e) => {
    e?.preventDefault()
    const value = email.trim()
    if (!value) { setError('Enter the email you signed up with.'); return }
    const emailCheck = validateEmail(value)
    if (!emailCheck.valid) { setError(emailCheck.message); return }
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
    <AuthJourneyShell
      journey="recover"
      ariaLabel="Reset your password"
      slides={[{
        id: 'recover',
        eyebrow: 'Account recovery',
        headline: ['Back in,', 'safely.'],
        description: 'We’ll help you reset your password with a secure code sent to your email.',
        steps: ['Enter the email on your account', 'Check your inbox for a reset code', 'Choose a new password you’ll remember'],
        quote: 'A calm path back to your account.',
        image: '/assets/images/4.png',
      }]}
    >
      {sent ? (
        <>
          <div className="aj-head au-card-head" style={{ textAlign: 'center' }}>
            <div className="aj-success-seal" aria-hidden="true"><CheckCircle2 size={28} /></div>
            <h1 className="au-title">Check your inbox</h1>
            <p className="au-subtitle">If an account exists for <strong>{email.trim()}</strong>, we’ve sent reset instructions.</p>
          </div>

          <p className="lg-notice"><Mail size={16} aria-hidden="true" /> Look for a 6-digit code or reset link. It may take a few minutes — check spam or promotions too.</p>
          <p className="lg-notice"><ShieldCheck size={16} aria-hidden="true" /> Didn’t get it? Confirm the email is correct and you can request another.</p>

          <button type="button" disabled={sending} onClick={submit} className="lg-submit" style={{ marginTop: 8 }}>
            {sending ? <><LoaderCircle size={18} className="lg-spin" aria-hidden="true" /><span>Resending…</span></> : <><Mail size={18} aria-hidden="true" /><span>Resend reset email</span></>}
          </button>

          <Link to="/login" className="lg-back" style={{ marginTop: 10, width: '100%', textDecoration: 'none' }}>
            <ArrowLeft size={16} aria-hidden="true" /> Back to login
          </Link>
          <p className="lg-foot"><Link to="/" className="lg-link">Back to home</Link></p>
        </>

      ) : (
        <>
          <div className="aj-head au-card-head">
            <span className="au-kicker-card"><KeyRound size={13} aria-hidden="true" /> Password recovery</span>
            <h1 className="au-title" style={{ marginTop: 10 }}>Forgot your password?</h1>
            <p className="au-subtitle">Enter your email and we’ll send a 6-digit code to reset it.</p>
          </div>

          <StatusBanner status="error" message={error} />

          <form onSubmit={submit} noValidate className="lg-form">
            <LoginField
              id="forgot-email" label="Email address" icon={Mail}
              type="email" name="email" autoComplete="email" inputMode="email"
              placeholder="you@example.com" value={email}
              onChange={(e) => { setEmail(e.target.value); setError(null) }}
            />
            <button type="submit" disabled={sending} className="lg-submit">
              {sending ? <><LoaderCircle size={18} className="lg-spin" aria-hidden="true" /><span>Sending…</span></> : <><KeyRound size={18} aria-hidden="true" /><span>Send reset code</span></>}
            </button>
          </form>

          <p className="lg-foot">Remembered it? <Link to="/login" className="lg-link">Back to login</Link></p>
        </>
      )}

      <p className="lg-foot" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
        <ShieldCheck size={14} aria-hidden="true" /> For security, we never reveal whether an account exists.
      </p>
    </AuthJourneyShell>
  )
}
