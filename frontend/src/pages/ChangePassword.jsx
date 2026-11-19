import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { KeyRound, ShieldAlert, Loader2, Check, Lock, ArrowRight } from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { portalDashboard } from '../utils/portalRedirect'
import { AuthJourneyShell } from '../components/auth/AuthJourneyShell'
import { LoginField } from '../components/auth/AuthVisuals'
import { StatusBanner } from '../components/auth/AuthSteps'

export default function ChangePassword() {
  const navigate = useNavigate()
  const { user, refreshUser, setUserData } = useAuth()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  const validate = () => {
    const errs = {}
    if (!currentPassword) errs.currentPassword = 'Enter the password you signed in with.'
    if (!newPassword) errs.newPassword = 'Choose a password.'
    else if (newPassword.length < 8) errs.newPassword = 'Use at least 8 characters.'
    if (newPassword !== confirmPassword) errs.confirmPassword = 'The two passwords do not match.'
    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  const submit = async (e) => {
    e.preventDefault()
    setError(null)
    if (!validate()) return
    setSubmitting(true)
    try {
      const res = await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
        confirmPassword,
      })

      const rotated = res.data?.token
      if (typeof rotated === 'string' && rotated.trim()) {
        localStorage.setItem('roadnet_token', rotated)
      }

      if (user) setUserData({ ...user, mustChangePassword: false })
      let latest = null
      try {
        latest = (await refreshUser?.()) || null
      } catch {
        // Keep the locally cleared flag; the next mount re-syncs anyway.
      }

      const destination = portalDashboard(latest || user)
      setDone(true)
      setTimeout(() => navigate(destination, { replace: true }), 1200)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not change your password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthJourneyShell journey="password" ariaLabel="Set your own password">
      <div className="aj-head au-card-head">
        <span className="au-kicker-card">Account security</span>
        <div
          className={done ? 'aj-success-seal' : 'au-success-icon'}
          aria-hidden="true"
          style={done ? undefined : { background: 'var(--au-neutral)', color: 'var(--au-red-deep)', boxShadow: 'none', border: '1px solid rgba(217,38,56,0.15)' }}
        >
          {done ? <Check size={28} /> : <KeyRound size={28} />}
        </div>
        <h1 className="au-title" style={{ textAlign: 'center' }}>{done ? 'Password updated' : 'Set your own password'}</h1>
        <p className="au-subtitle" style={{ textAlign: 'center' }}>
          {done ? 'Taking you to your workspace…' : 'Replace your temporary password with one only you know.'}
        </p>
      </div>

      {!done ? (
        <>
          <div className="lg-notice" style={{ marginTop: 12 }}>
            <ShieldAlert size={16} aria-hidden="true" />
            <span>
              {user?.displayName ? `${user.displayName}, your` : 'Your'} account was created with a temporary password. Choose your own before continuing.
            </span>
          </div>

          <StatusBanner status="error" message={error} />

          <form onSubmit={submit} className="lg-form" style={{ marginTop: 14 }} noValidate>
            <LoginField
              id="cp-current"
              label="Temporary password"
              icon={Lock}
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              error={fieldErrors.currentPassword}
              placeholder="Password you signed in with"
            />
            <LoginField
              id="cp-new"
              label="New password"
              icon={Lock}
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              error={fieldErrors.newPassword}
              placeholder="At least 8 characters"
            />
            <LoginField
              id="cp-confirm"
              label="Confirm new password"
              icon={Lock}
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={fieldErrors.confirmPassword}
              placeholder="Re-enter new password"
            />

            <button type="submit" disabled={submitting} className="lg-submit">
              {submitting ? <><Loader2 size={18} className="lg-spin" aria-hidden="true" /><span>Saving…</span></> : <><span>Save and continue</span><ArrowRight size={18} className="lg-arrow" aria-hidden="true" /></>}
            </button>
          </form>
        </>
      ) : (
        <p className="lg-notice" style={{ marginTop: 12, justifyContent: 'center' }}>
          <Check size={16} aria-hidden="true" /> Your password has been changed.
        </p>
      )}
    </AuthJourneyShell>
  )
}
