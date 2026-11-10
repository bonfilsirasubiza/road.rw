import { useTheme } from '../../theme/ThemeContext'

export function useProviderTheme() {
  const { theme } = useTheme()
  const d = theme === 'dark'
  return {
    d,
    page: d ? 'bg-night-950' : 'bg-white',
    card: d ? 'bg-night-900 ring-1 ring-white/10' : 'bg-white shadow-md ring-1 ring-slate-200',
    cardHover: 'hover:shadow-lg',
    text: d ? 'text-white' : 'text-heading',
    sub: d ? 'text-slate-400' : 'text-mauve',
    muted: d ? 'text-slate-400' : 'text-slate-500',
    border: d ? 'border-white/10' : 'border-slate-200',
    input:
      'w-full rounded-xl border px-3.5 py-2.5 text-sm transition focus:outline-none focus:ring-2 ' +
      (d
        ? 'border-white/10 bg-night-800 text-slate-100 placeholder-slate-500 focus:border-primary focus:ring-primary/20'
        : 'border-slate-300 bg-white text-slate-800 placeholder-slate-400 focus:border-primary focus:ring-primary/20'),
    pill: d ? 'bg-white/10 text-slate-300 ring-1 ring-white/10' : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
    primary: 'bg-accent-gradient text-white shadow-lg shadow-primary/25 hover:shadow-primary/40',
    ghost: d ? 'text-slate-300 hover:bg-white/10 ring-1 ring-white/10' : 'text-slate-600 hover:bg-slate-100 ring-1 ring-slate-200',
    btn: d ? 'text-slate-300 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100',
  }
}

export function PageHeader({ eyebrow, title, sub, actions, Icon }) {
  const { d } = useProviderTheme()
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-primary shadow-lg shadow-primary/25">
            <Icon className="h-5 w-5" />
          </span>
        )}
        <div>
          {eyebrow && (
            <p className="text-xs font-bold uppercase tracking-widest text-primary">{eyebrow}</p>
          )}
          <h1 className={`text-2xl font-extrabold tracking-tight ${d ? 'text-white' : 'text-heading'}`}>{title}</h1>
          <p className={`mt-1 text-sm ${d ? 'text-[#9CA3AF]' : 'text-mauve'}`}>{sub}</p>
        </div>
      </div>
      {actions}
    </div>
  )
}

export function MetricCard({ label, value, Icon, accent = 'text-primary', to, onClick }) {
  const { d, card } = useProviderTheme()
  const Comp = to ? 'a' : 'div'
  const extra = to ? { href: to } : onClick ? { onClick } : {}
  return (
    <Comp
      {...extra}
      className={`group rounded-2xl p-5 transition ${card} ${to ? 'cursor-pointer hover:-translate-y-0.5' : ''}`}
    >
      <div className="flex items-center justify-between">
        <p className={`text-xs font-medium ${d ? 'text-[#9CA3AF]' : 'text-mauve'}`}>{label}</p>
        {Icon && (
          <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${d ? 'bg-white/5' : 'bg-primary/5'} ${accent}`}>
            <Icon className="h-4.5 w-4.5" />
          </span>
        )}
      </div>
      <div className={`mt-2 text-3xl font-extrabold tracking-tight ${d ? 'text-white' : 'text-heading'}`}>{value}</div>
    </Comp>
  )
}

export function StatusBadge({ children, tone = 'neutral' }) {
  const colors = {
    green: 'bg-emerald-500/15 text-emerald-600 ring-emerald-400/30',
    amber: 'bg-amber-500/15 text-amber-600 ring-amber-400/30',
    blue: 'bg-red-500/15 text-red-600 ring-red-400/30',
    red: 'bg-red-500/15 text-red-600 ring-red-400/30',
    neutral: 'bg-slate-500/15 text-slate-600 ring-slate-400/30',
  }
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${colors[tone]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  )
}

export function EmptyState({ icon: Icon, title, sub, action }) {
  const { d, card } = useProviderTheme()
  return (
    <div className={`flex flex-col items-center justify-center rounded-2xl px-8 py-12 text-center ${card}`}>
      <span className={`flex h-14 w-14 items-center justify-center rounded-2xl ${d ? 'bg-white/5' : 'bg-primary/5'}`}>
        <Icon className={`h-7 w-7 ${d ? 'text-primary-light' : 'text-primary'}`} />
      </span>
      <h3 className={`mt-4 text-base font-bold ${d ? 'text-white' : 'text-heading'}`}>{title}</h3>
      {sub && <p className={`mt-1 max-w-sm text-sm ${d ? 'text-[#9CA3AF]' : 'text-mauve'}`}>{sub}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorBar({ message }) {
  if (!message) return null
  return (
    <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-700">
      {typeof message === 'string' ? message : JSON.stringify(message)}
    </div>
  )
}

export function NoticeBar({ message }) {
  if (!message) return null
  return (
    <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
      {message}
    </div>
  )
}
