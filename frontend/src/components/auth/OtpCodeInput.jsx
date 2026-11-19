import { useRef } from 'react'

export default function OtpCodeInput({
  value = '',
  onChange,
  length = 6,
  disabled = false,
  autoFocus = false,
  name = 'code',
  dark = false,
  className = '',
}) {
  const refs = useRef([])
  const digits = (value || '').replace(/\D/g, '').slice(0, length).split('')

  const handleInput = (i) => (e) => {
    const v = e.target.value.replace(/\D/g, '').slice(0, 1)
    const next = digits.slice()
    next[i] = v || ''
    onChange(next.join(''))
    if (v && i < length - 1) refs.current[i + 1]?.focus()
  }

  const handleKeyDown = (i) => (e) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      e.preventDefault()
      const next = digits.slice()
      next[i - 1] = ''
      onChange(next.join(''))
      refs.current[i - 1]?.focus()
    }
  }

  const handlePaste = (e) => {
    e.preventDefault()
    const pasted = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, length)
    onChange(pasted)
    refs.current[Math.min(length - 1, Math.max(0, pasted.length - 1))]?.focus()
  }

  return (
    <div className={`aj-otp flex gap-2${className ? ` ${className}` : ''}`} onPaste={handlePaste}>
      {Array.from({ length }).map((_, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el }}
          name={name}
          inputMode="numeric"
          autoComplete="one-time-code"
          disabled={disabled}
          autoFocus={autoFocus && i === 0}
          value={digits[i] || ''}
          onChange={handleInput(i)}
          onKeyDown={handleKeyDown(i)}
          onFocus={(e) => e.target.select()}
          className={`h-12 w-11 text-center text-lg font-extrabold outline-none transition focus:ring-4 focus:ring-red-100 sm:w-12 ${
            dark
              ? 'rounded-2xl border border-white/10 bg-white/[0.04] text-white focus:border-red-300'
              : 'rounded-2xl border border-black/10 bg-white text-[#111] focus:border-[#d92638] shadow-sm'
          } disabled:opacity-50`}
        />
      ))}
    </div>
  )
}