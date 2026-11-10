import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../api/client'
import { useToast } from '../context/ToastContext'
import { AuthShell, LoginField, ThreeDCard } from '../components/auth/AuthVisuals'
import { StatusBanner } from '../components/auth/AuthSteps'
import { validateEmail, PASSWORD_RULES, passwordStrength, validatePassword } from '../utils/validation'
import { KeyRound, Lock, ArrowRight, CheckCircle2, ShieldCheck, Check, Heart, Mail, Hash, LoaderCircle } from 'lucide-react'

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
      if (!useEmail) {
        setError('Enter the email you signed up with.')
        return
      }
      const emailCheck = validateEmail(useEmail)
      if (!emailCheck.valid) {
        setError(emailCheck.message)
        return
      }
      if (!useToken) {
        setError('Enter the 6-digit reset code from the email.')
        return
      }
      if (!/^\d{6}$/.test(useToken)) {
        setError('The reset code is the 6-digit number we emailed to you.')
        return
      }
    }

    const v = validatePassword(newPassword)
    if (!v.valid) {
      setError(v.message)
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      await api.post('/auth/reset-password', {
        email: useEmail,
        token: useToken,
        newPassword,
        confirmPassword,
      })
      toast.success('Your password has been updated. You can now sign in.')
      setDone(true)
    } catch (err) {
      setError(err.message || 'Could not reset your password. The code may have expired â€” request a new one.')
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <AuthShell ariaLabel="Password updated" background="login">
        <ThreeDCard>
          <header className="lg-head">
            <div>
              <h2 className="lg-title">Password updated</h2>
              <p className="lg-sub">You can now sign in with your new password.</p>
            </div>
            <div className="lg-orb success" aria-hidden="true">
              <div className="lg-orb-body"><span className="lg-orb-core"><Heart fill="currentColor" strokeWidth={0} /></span></div>
            </div>
          </header>

          <p className="lg-notice">
            <CheckCircle2 size={16} aria-hidden="true" />
            Your password has been changed successfully.
          </p>

          <Link to="/login" className="lg-submit" style={{ marginTop: 20, textDecoration: 'none' }}>
            <span>Go to login</span><ArrowRight className="lg-arrow" size={18} aria-hidden="true" />
          </Link>
        </ThreeDCard>
      </AuthShell>
    )
  }

  return (
    <AuthShell ariaLabel="Reset your password" background="login">
      <ThreeDCard>
        <header className="lg-head">
          <div>
            <h2 className="lg-title">{fromLink ? 'Choose a new password' : 'Enter your reset code'}</h2>
            <p className="lg-sub">
              {fromLink ? `For ${email}` : 'Check your inbox (and spam) for the code we sent.'}
            </p>
          </div>
          <div className={`lg-orb ${error ? 'error' : submitting ? 'typing' : ''}`} aria-hidden="true">
            <div className="lg-orb-body"><span className="lg-orb-core"><Heart fill="currentColor" strokeWidth={0} /></span></div>
          </div>
        </header>

        <StatusBanner status="error" message={error} />

        <form onSubmit={submit} noValidate className="lg-form">
          {!fromLink && (
            <>
              <LoginField
                id="reset-email" label="Email address" icon={Mail}
                type="email" name="email" autoComplete="email" inputMode="email"
                placeholder="you@example.com" value={manualEmail}
                onChange={(e) => { setManualEmail(e.target.value); setError(null) }}
              />
              <LoginField
                id="reset-code" label="Reset code" icon={Hash}
                name="code" inputMode="numeric" maxLength={6}
                placeholder="6-digit code from your email" value={manualCode}
                onChange={(e) => { setManualCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(null) }}
              />
            </>
          )}

          <LoginField
            id="reset-password" label="New password" icon={Lock}
            type="password" name="newPassword" autoComplete="new-password"
            placeholder="New password (at least 8 characters)" value={newPassword}
            onChange={(e) => { setNewPassword(e.target.value); setError(null) }}
          />

          <LoginField
            id="reset-confirm" label="Confirm new password" icon={Lock}
            type="password" name="confirmPassword" autoComplete="new-password"
            placeholder="Confirm new password" value={confirmPassword}
            onChange={(e) => { setConfirmPassword(e.target.value); setError(null) }}
          />

          {newPassword && (
            <>
              <div className="lg-strength" aria-hidden="true">
                {PASSWORD_RULES.map((r, i) => (
                  <span key={i} className={`bar ${r.check(newPassword) ? 'ok' : ''}`} />
                ))}
                <span className={`score ${strength >= 4 ? 'hi' : ''}`}>{strength}/4</span>
              </div>
              <div className="lg-rules">
                {PASSWORD_RULES.map((r) => {
                  const ok = r.check(newPassword)
                  return (
                    <span key={r.label} className={ok ? 'ok' : ''}>
                      <Check size={12} aria-hidden="true" /> {r.label}
                    </span>
                  )
                })}
              </div>
            </>
          )}

          <button type="submit" disabled={submitting} className="lg-submit">
            {submitting
              ? <><LoaderCircle size={18} className="lg-spin" aria-hidden="true" /><span>Updating passwordâ€¦</span></>
              : <><KeyRound size={18} aria-hidden="true" /><span>Update password</span><ArrowRight className="lg-arrow" size={18} aria-hidden="true" /></>}
          </button>
        </form>

        {!fromLink && (
          <p className="lg-foot">
            Didn&apos;t get a code? <Link to="/forgot-password" className="lg-link">Resend it</Link>
          </p>
        )}

        <p className="lg-foot" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
          <ShieldCheck size={14} aria-hidden="true" />
          {fromLink
            ? <>Your new password is stored securely hashed. For {email}</>
            : 'Enter the 6-digit code we emailed to your Gmail inbox.'}
          <Link to="/login" className="lg-link">â† Back to login</Link>
        </p>
      </ThreeDCard>
    </AuthShell>
  )
}
