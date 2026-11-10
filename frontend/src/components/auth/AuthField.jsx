import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'

const base = (d) =>
  d
    ? 'w-full rounded-xl border border-white/10 bg-white/5 text-sm text-white placeholder-[#9CA3AF] transition focus:border-primary focus:bg-white/[0.07] focus:outline-none focus:ring-2 focus:ring-primary/40'
    : 'w-full rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-heading placeholder-mauve/50 transition focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/30'

export default function AuthField({ d, icon, name, value, onChange, placeholder, type = 'text', error, hint, success, autoComplete, inputMode }) {
  const [show, setShow] = useState(false)
  const isPassword = type === 'password'

  return (
    <div>
      <div className="relative group">
        <span
          className={`pointer-events-none absolute inset-y-0 left-0 flex w-12 items-center justify-center rounded-l-xl border-r transition ${
            d
              ? 'border-white/10 bg-white/[0.06] text-primary'
              : 'border-slate-200 bg-slate-100/80 text-primary'
          } group-focus-within:bg-primary/[0.12]`}
        >
          {icon}
        </span>
        <input
          name={name}
          value={value}
          onChange={onChange}
          type={isPassword && show ? 'text' : type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          className={`${base(d)} ${icon ? 'pl-14' : 'px-4'} ${isPassword ? 'pr-12' : 'pr-4'} py-3 ${error ? (d ? '!border-red-500/70' : '!border-red-400') : ''}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Hide password' : 'Show password'}
            className={`absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg transition hover:scale-105 ${
              d ? 'text-[#9CA3AF] hover:text-white' : 'text-slate-400 hover:text-heading'
            }`}
          >
            {show ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
          </button>
        )}
      </div>
      {error ? (
        <p className={`mt-1.5 pl-1 text-xs ${d ? 'text-red-400' : 'text-red-600'}`}>{error}</p>
      ) : success ? (
        <p className={`mt-1.5 pl-1 text-xs ${d ? 'text-emerald-400' : 'text-emerald-600'}`}>{hint}</p>
      ) : hint ? (
        <p className={`mt-1.5 pl-1 text-xs ${d ? 'text-[#9CA3AF]' : 'text-slate-400'}`}>{hint}</p>
      ) : null}
    </div>
  )
}