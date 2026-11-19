import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useDark } from '../components/landing/SectionShell'
import useOtpFlow from '../components/auth/useOtpFlow'
import OtpCodeInput from '../components/auth/OtpCodeInput'
import { LoginField } from '../components/auth/AuthVisuals'
import { Phone, ShieldCheck, ArrowRight, ArrowLeft, BadgeCheck, LoaderCircle } from 'lucide-react'

export default function VerifyPhone() {
  const d = useDark()
  const navigate = useNavigate()
  const { user, refreshUser } = useAuth()
  const toast = useToast()
  const otp = useOtpFlow({ channel: 'phone' })
  const [sent, setSent] = useState(false)
  const [done, setDone] = useState(false)

  const prefill = user?.phoneNumber || ''
  if (!otp.target && prefill) otp.setTarget(prefill)

  const sendCode = async (e) => {
    e?.preventDefault()
    const value = otp.target.trim()
    if (!value) {
      otp.setError('Enter the phone number you want to verify.')
      return
    }
    try {
      await otp.send(value)
      setSent(true)
    } catch {
      /* error surfaced by the hook */
    }
  }

  const verify = async (e) => {
    e.preventDefault()
    try {
      await otp.verify()
      toast.success('Your phone number is verified.', { title: 'Phone verified' })
      setDone(true)
      refreshUser().catch(() => {})
      setTimeout(() => navigate('/settings'), 1200)
    } catch {
      /* error surfaced by the hook */
    }
  }

  if (done) {
    return (
      <div className="aj-embedded aj--verify">
        <section className="aj-card" aria-label="Phone verification complete">
          <div className="aj-card-shine" aria-hidden="true" />
          <div className="aj-card-content">
            <div className="aj-head au-card-head" style={{ textAlign: 'center' }}>
              <div className="aj-success-seal" aria-hidden="true"><BadgeCheck size={28} /></div>
              <span className="au-kicker-card">Verified</span>
              <h1 className="au-title">Phone verified</h1>
              <p className="au-subtitle">Taking you back to settings…</p>
            </div>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="aj-embedded aj--verify">
      <section className="aj-card" aria-label="Verify your phone">
        <div className="aj-card-shine" aria-hidden="true" />
        <div className="aj-card-content">
          <div className="aj-head au-card-head">
            <span className="au-kicker-card"><Phone size={13} aria-hidden="true" /> Secure verification</span>
            <h1 className="au-title">Verify your phone</h1>
            <p className="au-subtitle">Receive a one-time code by SMS</p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="lg-back"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Back to settings
          </button>

          <form onSubmit={sent ? verify : sendCode} className="lg-form">
            {otp.error && (
              <div className="lg-status error" role="alert">
                {otp.error}
              </div>
            )}

            {!sent ? (
              <>
                <LoginField
                  id="verify-phone"
                  label="Phone number"
                  icon={Phone}
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={otp.target}
                  onChange={(e) => otp.setTarget(e.target.value)}
                  placeholder="e.g. +2507XXXXXXXX"
                />
                <p className="au-subtitle">We’ll send a 6-digit code to confirm it’s you.</p>
                <button type="submit" disabled={otp.sending} className="lg-submit">
                  {otp.sending ? <><LoaderCircle size={18} className="lg-spin" aria-hidden="true" /><span>Sending code…</span></> : <><span>Send verification code</span><ArrowRight size={18} className="lg-arrow" aria-hidden="true" /></>}
                </button>
              </>
            ) : (
              <>
                <div className="lg-notice" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ minWidth: 0 }}>
                    <strong style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>{otp.target}</strong>
                    <span className="aj-count">Code expires in 15 minutes</span>
                  </span>
                  <button type="button" disabled={otp.sending || otp.cooldown > 0} onClick={() => otp.send().catch(() => {})} className="lg-back aj-resend" style={{ minHeight: 36, padding: '0 12px', fontSize: 12, flex: 'none' }}>
                    {otp.cooldown > 0 ? <span className="aj-count">Resend in {otp.cooldown}s</span> : otp.sending ? 'Sending…' : 'Resend code'}
                  </button>
                </div>

                <div className="aj-otp-wrap">
                  <label className="lg-label" style={{ textAlign: 'center', display: 'block' }}>Enter the 6-digit code</label>
                  <OtpCodeInput className="aj-otp" value={otp.code} onChange={otp.setCode} length={6} disabled={otp.verifying} autoFocus dark={d} />
                </div>

                <button type="submit" disabled={otp.verifying || otp.code.length === 0} className="lg-submit">
                  {otp.verifying ? <><LoaderCircle size={18} className="lg-spin" aria-hidden="true" /><span>Verifying…</span></> : <><ShieldCheck size={18} aria-hidden="true" /><span>Confirm phone number</span></>}
                </button>
              </>
            )}
          </form>
        </div>
      </section>
    </div>
  )
}
