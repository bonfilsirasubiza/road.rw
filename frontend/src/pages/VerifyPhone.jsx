import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useDark } from '../components/landing/SectionShell'
import useOtpFlow from '../components/auth/useOtpFlow'
import OtpCodeInput from '../components/auth/OtpCodeInput'
import { Phone, ShieldCheck, ArrowRight, ArrowLeft, BadgeCheck } from 'lucide-react'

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

  const card = `rounded-[1.75rem] p-6 shadow-md ring-1 ${d ? 'bg-night-900 ring-night-700' : 'bg-white ring-slate-100'}`

  if (done) {
    return (
      <div className="mx-auto max-w-md px-4 py-10">
        <div className={`${card} rd-anim-pop`}>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600">
              <BadgeCheck className="h-6 w-6" strokeWidth={2} />
            </div>
            <div>
              <h2 className={`text-xl font-extrabold ${d ? 'text-white' : 'text-slate-900'}`}>Phone verified</h2>
              <p className={`text-xs ${d ? 'text-[#9CA3AF]' : 'text-slate-500'}`}>Taking you back to settings…</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <button
        onClick={() => navigate('/settings')}
        className={`mb-4 inline-flex items-center gap-1.5 text-sm font-semibold ${d ? 'text-[#9CA3AF] hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
      >
        <ArrowLeft className="h-4 w-4" /> Back to settings
      </button>

      <div className={card}>
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-lg shadow-primary/25">
            <Phone className="h-5 w-5" strokeWidth={2} />
          </div>
          <div>
            <h1 className={`text-xl font-extrabold ${d ? 'text-white' : 'text-slate-900'}`}>Verify your phone</h1>
            <p className={`text-xs ${d ? 'text-[#9CA3AF]' : 'text-slate-500'}`}>Receiving a one-time code by SMS</p>
          </div>
        </div>

        <form onSubmit={sent ? verify : sendCode} className="space-y-4">
          {otp.error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-600">
              {otp.error}
            </div>
          )}

          {!sent ? (
            <>
              <div>
                <label className={`mb-1.5 block text-xs font-semibold ${d ? 'text-[#9CA3AF]' : 'text-slate-600'}`}>Phone number</label>
                <input
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={otp.target}
                  onChange={(e) => otp.setTarget(e.target.value)}
                  placeholder="e.g. +33612345678"
                  className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:ring-2 focus:ring-primary/25 ${
                    d ? 'border-night-700 bg-white/[0.04] text-white focus:border-primary/50' : 'border-slate-300 bg-white text-slate-900 focus:border-primary'
                  }`}
                />
              </div>
              <button
                type="submit"
                disabled={otp.sending}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent-gradient py-3 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition hover:shadow-primary/40 disabled:opacity-60"
              >
                {otp.sending ? (
                  <><span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white rd-spin" /> Sending code…</>
                ) : (
                  <>Send verification code <ArrowRight className="h-4 w-4" /></>
                )}
              </button>
            </>
          ) : (
            <>
              <div className={`flex items-center justify-between gap-2 rounded-xl px-4 py-3 ring-1 ${d ? 'bg-white/[0.04] ring-night-700' : 'bg-slate-50 ring-slate-100'}`}>
                <div className="min-w-0">
                  <p className={`truncate text-sm font-semibold ${d ? 'text-white' : 'text-slate-900'}`}>{otp.target}</p>
                  <p className={`text-[11px] ${d ? 'text-[#9CA3AF]' : 'text-slate-500'}`}>Code expires in 15 minutes</p>
                </div>
                <button
                  type="button"
                  disabled={otp.sending || otp.cooldown > 0}
                  onClick={() => otp.send().catch(() => {})}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed ${d ? 'text-primary-light hover:bg-white/10 disabled:text-[#9CA3AF]' : 'text-primary hover:bg-slate-100 disabled:text-slate-400'}`}
                >
                  {otp.cooldown > 0 ? `Resend in ${otp.cooldown}s` : 'Resend code'}
                </button>
              </div>

              <div>
                <label className={`mb-1.5 block text-xs font-semibold ${d ? 'text-[#9CA3AF]' : 'text-slate-600'}`}>Enter the 6-digit code</label>
                <OtpCodeInput value={otp.code} onChange={otp.setCode} length={6} disabled={otp.verifying} autoFocus dark={d} />
              </div>

              <button
                type="submit"
                disabled={otp.verifying || otp.code.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent-gradient py-3 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition hover:shadow-primary/40 disabled:opacity-60"
              >
                {otp.verifying ? (
                  <><span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white rd-spin" /> Verifying…</>
                ) : (
                  <><ShieldCheck className="h-4 w-4" /> Confirm phone number</>
                )}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  )
}