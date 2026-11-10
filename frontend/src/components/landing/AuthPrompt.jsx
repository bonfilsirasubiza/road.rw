import { useEffect } from 'react'
import { X, ArrowRight, UserPlus, LogIn, Lock } from 'lucide-react'
import { useDark } from './SectionShell'

/**
 * "This needs an account" prompt shown when an anonymous visitor clicks
 * something on the landing page that lives behind a login.
 *
 * The point is to be explicit about *why* they are being asked to sign in and
 * to promise they will end up where they were going. Sign-up is offered first,
 * because a visitor who has just discovered the product is a new member far
 * more often than a returning one.
 *
 * Renders nothing when there is no pending destination.
 */
export default function AuthPrompt({ target, onChoose, onCancel }) {
  const d = useDark()

  // Escape closes the prompt: a visitor who changed their mind should not be
  // trapped behind a modal they never asked for.
  useEffect(() => {
    if (!target) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [target, onCancel])

  if (!target) return null

  // The in-app destination, made readable: "/rewards/cards" -> "rewards/cards".
  const label = String(target).replace(/^\//, '').split('?')[0].replace(/[-_]/g, ' ')

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-prompt-title"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onCancel}
        className="absolute inset-0 bg-[#3F1220]/45 backdrop-blur-md"
      />

      <div
        className="glass-card rnet-glass-strong relative w-full max-w-md overflow-hidden rounded-3xl p-7 shadow-2xl"
      >
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close"
          className={`absolute right-4 top-4 rounded-full p-1.5 transition ${
            d ? 'text-slate-400 hover:bg-white/10 hover:text-white' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
          }`}
        >
          <X className="h-4 w-4" />
        </button>

        <span
          className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${
            d ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-900'
          }`}
        >
          <Lock className="h-6 w-6" strokeWidth={1.9} aria-hidden="true" />
        </span>

        <h2
          id="auth-prompt-title"
          className={`mt-5 text-xl font-extrabold tracking-tight ${d ? 'text-white' : 'text-heading'}`}
        >
          Join ROAD.rw to keep going
        </h2>

        <p className={`mt-2 text-sm leading-relaxed ${d ? 'text-slate-400' : 'text-slate-500'}`}>
          <span className="font-semibold">{label}</span> is part of your member area. Create an
          account to open it â€” you will come straight back here afterwards.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => onChoose('/register')}
            className="rnet-ripple rnet-shine group inline-flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 transition hover:-translate-y-0.5 hover:bg-slate-800"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Create my account
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onChoose('/login')}
            className={`rnet-ripple inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition ${
              d
                ? 'border border-white/10 text-slate-200 hover:bg-white/10 hover:text-white'
                : 'border border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            I already have an account
          </button>
        </div>

        <p className={`mt-5 text-center text-xs ${d ? 'text-slate-500' : 'text-slate-400'}`}>
          You will be returned to this page after signing in.
        </p>
      </div>
    </div>
  )
}
