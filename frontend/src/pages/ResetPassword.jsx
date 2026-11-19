import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../api/client'
import { useToast } from '../context/ToastContext'
import { AuthJourneyShell } from '../components/auth/AuthJourneyShell'
import { LoginField } from '../components/auth/AuthVisuals'
import { StatusBanner } from '../components/auth/AuthSteps'
import { validateEmail, PASSWORD_RULES, passwordStrength, validatePassword } from '../utils/validation'
import { KeyRound, Lock, ArrowRight, CheckCircle2, ShieldCheck, Check, Mail, Hash, LoaderCircle } from 'lucide-react'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const toast = useToast()
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  const [manualEmail, setManualEmail] = useState('')
  const [manualCode, setManualCode] = useState('')

  const email = (params.get('email') || '').trim()
  const token = (params.get('token') || '').trim()
  const fromLink = Boolean(email && token)
  const strength = passwordStrength(newPassword)

  const submit = async (e) => {
    e.preventDefault()
    const useEmail = (fromLink ? email : manualEmail.trim()).toLowerCase()
    const useToken = fromLink ? token : manualCode.trim()

    if (!fromLink) {
      if (!useEmail) { setError('Enter the email you signed up with.'); return }
      const emailCheck = validateEmail(useEmail)
      if (!emailCheck.valid) { setError(emailCheck.message); return }
      if (!useToken) { setError('Enter the 6-digit reset code from the email.'); return }
      if (!/^\d{6}$/.test(useToken)) { setError('The reset code is the 6-digit number we emailed to you.'); return }
    }

    const v = validatePassword(newPassword)
    if (!v.valid) { setError(v.message); return }
    if (newPassword !== confirmPassword) { setError('Passwords do not match.'); return }
    setError(null)
    setSubmitting(true)
    try {
      await api.post('/auth/reset-password', { email: useEmail, token: useToken, newPassword, confirmPassword })
      toast.success('Your password has been updated. You can now sign in.')
      setDone(true)
    } catch (err) {
      setError(err.message || 'Could not reset your password. The code may have expired — request a new one.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthJourneyShell
      journey="password"
      ariaLabel={done ? 'Password updated' : 'Reset your password'}
      slides={[{
        id: 'reset',
        eyebrow: 'Secure reset',
        headline: ['Choose a', 'fresh start.'],
        description: 'Set a strong new password to protect your conversations and connections.',
        steps: ['Confirm your code or reset link', 'Create a strong new password', 'Sign in and continue'],
        quote: 'Strong passwords, simple steps.',
        image: '/assets/images/5.png',
      }]}
    >
      {done ? (
        <>
          <div className="aj-head au-card-head" style={{ textAlign: 'center' }}>
            <div className="aj-success-seal" aria-hidden="true"><CheckCircle2 size={28} /></div>
            <h1 className="au-title">Password updated</h1>
            <p className="au-subtitle">You can now sign in with your new password.</p>
          </div>
          <p className="lg-notice"><ShieldCheck size={16} aria-hidden="true" /> Your password has been changed successfully.</p>
          <Link to="/login" className="lg-submit" style={{ marginTop: 8, textDecoration: 'none' }}>
            <span>Go to login</span><ArrowRight className="lg-arrow" size={18} aria-hidden="true" />
          </Link>
        </>
      ) : (
        <>
          <div className="aj-head au-card-head">
            <span className="au-kicker-card"><KeyRound size={13} aria-hidden="true" /> Reset password</span>
            <h1 className="au-title" style={{ marginTop: 10 }}>{fromLink ? 'Choose a new password' : 'Enter your reset code'}</h1>
            <p className="au-subtitle">{fromLink ? `For ${email}` : 'Use the 6-digit code we emailed to you.'}</p>
          </div>

          <StatusBanner status="error" message={error} />

          <form onSubmit={submit} noValidate className="lg-form">
            {!fromLink && (
              <div className="rn-form-grid" style={{ gridTemplateColumns: '1fr' }}>
                <LoginField id="reset-email" label="Email address" icon={Mail} type="email" name="email" autoComplete="email" inputMode="email" placeholder="you@example.com" value={manualEmail} onChange={(e) => { setManualEmail(e.target.value); setError(null) }} />
                <div>
                  <label className="lg-label" htmlFor="reset-code">Reset code</label>
                  <div className={`lg-field ${!fromLink && manualCode && !/^\d{6}$/.test(manualCode) ? '' : ''}`}>
                    <Hash className="lg-field-icon" aria-hidden="true" />
                    <input id="reset-code" name="code" inputMode="numeric" maxLength={6} placeholder="6-digit code" value={manualCode} onChange={(e) => { setManualCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(null) }} autoComplete="one-time-code" />
                  </div>
                </div>
              </div>
            )}

            <LoginField id="reset-password" label="New password" icon={Lock} type="password" name="newPassword" autoComplete="new-password" placeholder="New password (at least 8 characters)" value={newPassword} onChange={(e) => { setNewPassword(e.target.value); setError(null) }} />
            <LoginField id="reset-confirm" label="Confirm new password" icon={Lock} type="password" name="confirmPassword" autoComplete="new-password" placeholder="Confirm new password" value={confirmPassword} onChange={(e) => { setConfirmPassword(e.target.value); setError(null) }} />

            {newPassword && (
              <>
                <div className="lg-strength" aria-hidden="true">
                  {PASSWORD_RULES.map((r, i) => (<span key={i} className={`bar ${r.check(newPassword) ? 'ok' : ''}`} />))}
                  <span className={`score ${strength >= 4 ? 'hi' : ''}`}>{strength}/4</span>
                </div>
                <div className="lg-rules">
                  {PASSWORD_RULES.map((r) => {
                    const ok = r.check(newPassword)
                    return <span key={r.label} className={ok ? 'ok' : ''}><Check size={12} aria-hidden="true" /> {r.label}</span>
                  })}
                </div>
              </>
            )}

            <button type="submit" disabled={submitting} className="lg-submit">
              {submitting ? <><LoaderCircle size={18} className="lg-spin" aria-hidden="true" /><span>Updating password…</span></> : <><KeyRound size={18} aria-hidden="true" /><span>Update password</span><ArrowRight className="lg-arrow" size={18} aria-hidden="true" /></>}
            </button>
          </form>

          {!fromLink && <p className="lg-foot">Didn’t get a code? <Link to="/forgot-password" className="lg-link">Resend it</Link></p>}

          <p className="lg-foot" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
            <ShieldCheck size={14} aria-hidden="true" /> {fromLink ? `Secure reset for ${email}` : 'Enter the code we emailed you.'} <Link to="/login" className="lg-link">Back to login</Link>
          </p>
        </>
      )}
    </AuthJourneyShell>
  )
}
