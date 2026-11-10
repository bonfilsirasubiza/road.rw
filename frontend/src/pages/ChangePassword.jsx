import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { KeyRound, ShieldAlert, Loader2, Check } from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { portalDashboard } from '../utils/portalRedirect'

/**
 * Forced password change for an account created by a Road Manager.
 *
 * The temporary password was emailed in plaintext, so it is treated as a
 * one-time bearer secret: this screen discharges the obligation created when the
 * account was provisioned. It asks for the current (temporary) password as well as
 * the new one, because that is what proves the person completing the flow is the
 * recipient of the email rather than anyone who later found an open session.
 *
 * The current password is required even though the server already knows the
 * account is on a temporary one — see AccountTrustService.changePassword.
 */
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

      // Changing the password bumps tokenVersion server-side, which invalidates
      // the very token that made this request. The server therefore returns a
      // replacement; adopting it is what keeps the user signed in. Without this
      // the next API call 401s and the forced-change screen reappears.
      const rotated = res.data?.token
      if (typeof rotated === 'string' && rotated.trim()) {
        localStorage.setItem('roadnet_token', rotated)
      }

      // Clear the flag locally first so the guard cannot bounce us back here, then
      // re-sync from the server. A failed refresh must not surface as a failed
      // password change — the password is already changed at this point.
      if (user) setUserData({ ...user, mustChangePassword: false })
      let latest = null
      try {
        latest = (await refreshUser?.()) || null
      } catch {
        // Keep the locally cleared flag; the next mount re-syncs anyway.
      }

      // Role-aware destination. A forced change is reachable by every portal,
      // so a hardcoded '/discover' dropped Providers, Organisations and
      // SuperAdmins into the member portal and relied on ProtectedRoute to
      // bounce them out again.
      const destination = portalDashboard(latest || user)
      setDone(true)
      setTimeout(() => navigate(destination, { replace: true }), 1200)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not change your password.')
    } finally {
      setSubmitting(false)
    }
  }

  const field =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20'

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-xl shadow-slate-200/60 ring-1 ring-slate-100">
        <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          {done ? <Check className="h-6 w-6" /> : <KeyRound className="h-6 w-6" />}
        </span>

        <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
          {done ? 'Password updated' : 'Set your own password'}
        </h1>

        {!done ? (
          <>
            <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-amber-50 px-3.5 py-3 text-xs text-amber-800 ring-1 ring-amber-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                {user?.displayName ? `${user.displayName}, your` : 'Your'} account was created by a Road
                Manager and is still using the temporary password that was emailed to you. Choose your own
                before continuing — the temporary one is not safe to keep.
              </p>
            </div>

            {error && (
              <div role="alert" className="mt-4 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-700 ring-1 ring-red-200">
                {error}
              </div>
            )}

            <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
              <div>
                <label htmlFor="cp-current" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Temporary password
                </label>
                <input
                  id="cp-current"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className={field}
                  aria-invalid={Boolean(fieldErrors.currentPassword)}
                />
                {fieldErrors.currentPassword && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.currentPassword}</p>
                )}
              </div>

              <div>
                <label htmlFor="cp-new" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  New password
                </label>
                <input
                  id="cp-new"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={field}
                  aria-invalid={Boolean(fieldErrors.newPassword)}
                />
                {fieldErrors.newPassword && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.newPassword}</p>
                )}
              </div>

              <div>
                <label htmlFor="cp-confirm" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Confirm new password
                </label>
                <input
                  id="cp-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={field}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                />
                {fieldErrors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.confirmPassword}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent-gradient px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition hover:shadow-primary/40 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Save and continue
              </button>
            </form>
          </>
        ) : (
          <p className="mt-3 text-sm text-slate-600">
            Your password has been changed. Taking you to your feed…
          </p>
        )}
      </div>
    </div>
  )
}