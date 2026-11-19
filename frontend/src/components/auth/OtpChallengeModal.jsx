import { useEffect, useState } from 'react'
import Modal from '../Modal'
import OtpCodeInput from './OtpCodeInput'
import useOtpFlow from './useOtpFlow'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { Mail, Phone, Clock, ShieldCheck, Send } from 'lucide-react'

function fmt(secs) {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/**
 * Two-step OTP challenge for an account owner verifying their email or phone,
 * then marking the corresponding profile tier. The first step verifies the
 * owner's personal channel through the trust API (creating an approved proof
 * record); the second step calls `onMark[channel]` so the provider/org-level
 * tier is recorded. `onComplete` runs once everything succeeded.
 */
export default function OtpChallengeModal({ open, channel = 'email', email = '', phone = '', onMark = {}, onComplete, onClose }) {
  const { user, login } = useAuth()
  const toast = useToast()
  const otp = useOtpFlow({ channel })
  const [sentPhone, setSentPhone] = useState(false)

  useEffect(() => {
    if (!open) return
    const prefill = channel === 'email' ? email || user?.email || '' : phone || user?.phoneNumber || ''
    otp.reset()
    otp.setTarget(prefill)
    otp.setCode('')
    setSentPhone(false)
    setTimeout(() => {
      if (channel === 'email' && prefill) otp.send(prefill).catch(() => {})
    }, 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, channel])

  const sendPhone = () =>
    otp.send().then(() => setSentPhone(true)).catch(() => {})

  const submit = async (e) => {
    e?.preventDefault()
    try {
      const data = await otp.verify()
      if (data && data.token) login(data)
      if (onMark && onMark[channel]) await onMark[channel]()
      toast.success(channel === 'email' ? 'Your email is verified.' : 'Your phone number is verified.')
      onComplete?.()
      onClose?.()
    } catch {
      /* error surfaced by the hook */
    }
  }

  const isEmail = channel === 'email'
  const Icon = isEmail ? Mail : Phone
  const codeSent = isEmail ? true : sentPhone

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={isEmail ? 'Verify your email' : 'Verify your phone number'}
      description={isEmail ? 'Confirm your account email to unlock this tier.' : 'A one-time code will be sent by SMS.'}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            Not now
          </button>
          <button
            type="button"
            disabled={otp.verifying || !codeSent || otp.code.length === 0}
            onClick={submit}
            className="inline-flex items-center gap-2 rounded-xl bg-accent-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition hover:shadow-primary/40 disabled:opacity-60"
          >
            {otp.verifying ? <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white rd-spin" /> : <ShieldCheck className="h-4 w-4" />}
            {otp.verifying ? 'Verifying…' : 'Verify'}
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-100">
          <Icon className="h-5 w-5 text-primary" />
          <div className="min-w-0 flex-1">
            {isEmail ? (
              <p className="truncate text-sm font-semibold text-slate-900">{otp.target || '—'}</p>
            ) : (
              <input
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                disabled={sentPhone}
                value={otp.target}
                onChange={(e) => otp.setTarget(e.target.value)}
                placeholder="Your phone number, e.g. +33612345678"
                className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 disabled:text-slate-500"
              />
            )}
            <p className="aj-count flex items-center gap-1 text-[11px] text-slate-500">
              <Clock className="h-3 w-3" /> Code expires in 15 min
            </p>
          </div>
          {!isEmail && (
            <button
              type="button"
              disabled={otp.sending || otp.cooldown > 0 || !otp.target.trim()}
              onClick={sendPhone}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-accent-gradient px-3 py-2 text-[11px] font-semibold text-white shadow disabled:opacity-50"
            >
              {otp.sending ? <span className="h-3 w-3 rounded-full border-2 border-white/40 border-t-white rd-spin" /> : <Send className="h-3 w-3" />}
              {otp.cooldown > 0 ? fmt(otp.cooldown) : otp.sending ? 'Sending' : 'Send code'}
            </button>
          )}
        </div>

        {otp.error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-600">
            {otp.error}
          </div>
        )}

        {codeSent && (
          <div className="aj-otp-wrap">
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">Enter the 6-digit code</label>
            <OtpCodeInput className="aj-otp" value={otp.code} onChange={otp.setCode} length={6} disabled={otp.verifying} autoFocus />
            {otp.cooldown > 0 && (
              <button
                type="button"
                disabled={otp.sending || otp.cooldown > 0}
                onClick={sendPhone}
                className="aj-resend mt-2 text-xs font-semibold text-primary hover:underline disabled:cursor-not-allowed disabled:text-slate-400"
              >
                Resend code {otp.cooldown > 0 ? `in ${fmt(otp.cooldown)}` : ''}
              </button>
            )}
          </div>
        )}
      </form>
    </Modal>
  )
}