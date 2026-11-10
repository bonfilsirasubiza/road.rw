// Small status/label chip. Tones are restrained: red accent, black, neutral.
const TONES = {
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200',
  brand: 'bg-brand-50 text-brand-700 ring-brand-200',
  outline: 'bg-white text-heading ring-line',
  dark: 'bg-[#0A0A0A] text-white ring-transparent',
  success: 'bg-green-50 text-green-700 ring-green-200',
  warning: 'bg-amber-50 text-amber-700 ring-amber-200',
  danger: 'bg-red-50 text-red-700 ring-red-200',
}

const SIZES = {
  sm: 'px-2 py-0.5 text-[11px]',
  md: 'px-2.5 py-1 text-xs',
}

export default function Badge({ children, tone = 'neutral', size = 'sm', className = '', dot = false }) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full font-semibold ring-1 ring-inset',
        TONES[tone] ?? TONES.neutral,
        SIZES[size] ?? SIZES.sm,
        className,
      ].join(' ')}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />}
      {children}
    </span>
  )
}
