import { useEffect, useRef } from 'react'

/**
 * Shared page chrome for every authenticated surface.
 *
 * `PageShell` reveals its children as the member scrolls, so every portal page
 * inherits content animation without each page opting in. Opt out per page with
 * `animate={false}` — used where the child manages its own transitions.
 */
export default function PageShell({ children, className = '', animate = true, size = '5xl' }) {
  const ref = useRef(null)

  const widths = {
    '5xl': 'max-w-5xl px-3 sm:px-4',
    wide: 'max-w-[1120px] px-4 sm:px-8',
  }

  // Scroll reveal is driven by an observer on a single wrapper rather than on
  // every card, so a dense page costs one observation point, not one per block.
  useEffect(() => {
    if (!animate || !ref.current) return undefined
    const node = ref.current
    const show = () => node.classList.add('is-in')

    if (typeof IntersectionObserver === 'undefined') {
      show()
      return undefined
    }

    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          show()
          io.unobserve(node)
        }
      }),
      { rootMargin: '0px 0px -8% 0px', threshold: 0.01 },
    )
    io.observe(node)

    // Safety net. The stagger hides children via CSS until `is-in` lands, so a
    // missed callback (odd overflow context, an element that never intersects)
    // would leave real content permanently invisible. This guarantees it is
    // shown regardless; the animation simply plays immediately when observed.
    const failsafe = window.setTimeout(() => {
      show()
      io.disconnect()
    }, 2500)

    return () => {
      window.clearTimeout(failsafe)
      io.disconnect()
    }
  }, [animate])

  return (
    <div
      ref={ref}
      className={`mx-auto w-full ${widths[size]} pb-8 overflow-x-hidden ${animate ? 'rd-stagger-children' : ''} ${className}`}
    >
      {children}
    </div>
  )
}

export function PageHeader({ 
  icon: Icon, 
  title, 
  subtitle, 
  description,
  actions, 
  className = ''
}) {
  return (
    <header className={`relative overflow-hidden rounded-3xl bg-white px-5 py-6 shadow-sm ring-1 ring-slate-200 sm:px-7 sm:py-7 ${className}`}>
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {Icon && (
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-portal-accent shadow-lg shadow-portal-glow ring-1 ring-slate-200">
              <Icon className="h-6 w-6" />
            </span>
          )}
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 lg:text-2xl">{title}</h1>
            {subtitle && <p className="mt-0.5 max-w-prose text-sm text-slate-500">{subtitle}</p>}
            {description && <p className="mt-1.5 max-w-prose text-xs text-slate-500">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      </div>
    </header>
  )
}

export function SectionCard({ children, className = '', noPad }) {
  return (
    <div className={`${noPad ? '' : 'p-6 sm:p-7'} rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 ${className}`}>
      {children}
    </div>
  )
}

export function TabBar({ tabs, activeTab, onChange, className = '' }) {
  return (
    <div className={`mb-8 flex gap-1.5 overflow-x-auto rounded-2xl bg-white/80 p-1.5 ring-1 ring-slate-200 shadow-sm ${className}`}>
      {tabs.map((t) => {
        const active = activeTab === t.id
        return (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              active
                ? 'bg-accent-gradient text-white shadow-lg shadow-primary/25'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
            }`}
          >
            {t.Icon && <t.Icon className="h-4 w-4" />}
            {t.label}
            {t.badge && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-portal-accent px-1.5 text-[10px] font-extrabold text-white">{t.badge}</span>}
          </button>
        )
      })}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action, className = '' }) {
  return (
    <div className={`rounded-3xl bg-white px-6 py-16 text-center shadow-sm ring-1 ring-slate-200 ${className}`}>
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-50 text-portal-accent ring-1 ring-slate-100">
        <Icon className="h-8 w-8" strokeWidth={1.5} aria-hidden="true" />
      </div>
      <h3 className="mt-5 text-lg font-extrabold text-slate-900">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function LoadingSkeleton({ count = 3, className = '' }) {
  return (
    <div className={`grid gap-4 sm:grid-cols-2 xl:grid-cols-3 ${className}`} role="status" aria-label="Loading...">
      {[...Array(count)].map((_, i) => (
        <div key={i} className="card-interactive h-full overflow-hidden" aria-hidden="true">
          <div className="h-28 w-full bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 bg-[length:200%_100%] animate-skeleton" />
          <div className="p-5 pt-6">
            <div className="flex items-end gap-3">
              <div className="h-16 w-16 rounded-full bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 bg-[length:200%_100%] animate-skeleton" />
              <div className="w-full space-y-2 pb-1">
                <div className="h-4 w-2/3 rounded-full bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 bg-[length:200%_100%] animate-skeleton" />
                <div className="h-3 w-1/2 rounded-full bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 bg-[length:200%_100%] animate-skeleton" />
              </div>
            </div>
            <div className="mt-4 h-16 rounded-2xl bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 bg-[length:200%_100%] animate-skeleton" />
            <div className="mt-4 h-4 w-1/3 rounded-full bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 bg-[length:200%_100%] animate-skeleton" />
            <div className="mt-4 h-11 rounded-xl bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 bg-[length:200%_100%] animate-skeleton" />
          </div>
        </div>
      ))}
      <span className="sr-only">Loading content…</span>
    </div>
  )
}

export function StatCard({ label, value, icon: Icon, accent }) {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-3.5 shadow-sm transition hover:shadow-md">
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${accent} text-white shadow-md`}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="text-lg font-extrabold leading-none text-slate-900">{value}</span>
      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</span>
    </div>
  )
}

export function StatusBadge({ label, variant = 'default', icon: Icon }) {
  const variants = {
    default: 'bg-slate-50 text-slate-600 ring-slate-200',
    success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    warning: 'bg-amber-50 text-amber-700 ring-amber-200',
    error: 'bg-red-50 text-red-600 ring-red-200',
    active: 'bg-portal-accent/10 text-portal-accent ring-portal-accent/25',
    verified: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ring-1 ${variants[variant] || variants.default}`}>
      {Icon && <Icon className="h-3 w-3" aria-hidden="true" />}
      {label}
    </span>
  )
}

export function InfoItem({ label, value, locked, icon: Icon }) {
  return (
    <div className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3.5 transition hover:border-slate-300 hover:shadow-md">
      <div className="flex items-center gap-3">
        {Icon && (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-transparent transition group-hover:bg-accent-gradient group-hover:text-white">
            <Icon className="h-4 w-4" />
          </span>
        )}
        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{label}</p>
          <p className="mt-0.5 text-sm font-medium text-slate-700">{value || '—'}</p>
        </div>
      </div>
      {locked && <span className="text-slate-300" aria-hidden="true">🔒</span>}
    </div>
  )
}

export function Tags({ items, className = '' }) {
  if (!items || items.length === 0) return <p className="text-sm text-slate-400">None</p>
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {items.map((i, idx) => (
        <span key={idx} className="rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">{i}</span>
      ))}
    </div>
  )
}

export function ResponsiveGrid({ children, className = '', cols = { base: 1, sm: 2, xl: 3 } }) {
  return (
    <div className={`grid gap-4 ${className} ${cols.base ? 'grid-cols-1' : ''} ${cols.sm ? 'sm:grid-cols-2' : ''} ${cols.xl ? 'xl:grid-cols-3' : ''}`}>
      {children}
    </div>
  )
}

export function Card({ children, noPad, className = '' }) {
  return (
    <div className={`${noPad ? '' : 'p-6 sm:p-7'} rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 ${className}`}>
      {children}
    </div>
  )
}

export function LockedSection({ title, Icon, note, items, loading, footer, error, children }) {
  if (loading) return <Card><p className="text-sm text-slate-400">Loading...</p></Card>
  if (error) return <Card><p className="text-sm text-red-600">{error}</p></Card>
  return (
    <Card>
      {Icon && (
        <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-primary shadow-lg shadow-primary/25">
          <Icon className="h-4 w-4" />
        </div>
      )}
      {title && <p className="mb-1 text-xs font-bold text-slate-400 uppercase tracking-wide">{title}</p>}
      {note && <p className="mb-3 text-xs text-slate-400">{note}</p>}
      {items && <Tags items={items} />}
      {children}
      {footer}
    </Card>
  )
}

export function QuickLink({ to, Icon, title, sub }) {
  return (
    <a href={to} className="group flex items-center gap-3 rounded-2xl px-4 py-3 ring-1 ring-transparent transition hover:bg-slate-50 hover:ring-slate-200">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition group-hover:bg-accent-gradient group-hover:text-white">
        <Icon className="h-4.5 w-4.5" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-bold text-slate-900">{title}</span>
        <span className="block truncate text-xs text-slate-500">{sub}</span>
      </span>
    </a>
  )
}