import { useRef } from 'react'

// Minimal, accessible tab strip with a red active indicator that slides.
// Controlled: parent owns `value` and `onChange`.
export default function Tabs({ tabs = [], value, onChange, className = '', size = 'md' }) {
  const listRef = useRef(null)

  const onKeyDown = (e) => {
    const idx = tabs.findIndex((t) => t.value === value)
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const dir = e.key === 'ArrowRight' ? 1 : -1
      const next = (idx + dir + tabs.length) % tabs.length
      onChange?.(tabs[next].value)
      const nodes = listRef.current?.querySelectorAll('[role="tab"]')
      nodes?.[next]?.focus()
    }
  }

  const pad = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'

  return (
    <div
      ref={listRef}
      role="tablist"
      onKeyDown={onKeyDown}
      className={['flex items-center gap-1 overflow-x-auto', className].join(' ')}
    >
      {tabs.map((t) => {
        const active = t.value === value
        return (
          <button
            key={t.value}
            role="tab"
            type="button"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange?.(t.value)}
            className={[
              'relative shrink-0 rounded-full font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
              pad,
              active ? 'bg-[#0A0A0A] text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-heading',
            ].join(' ')}
          >
            {t.label}
            {typeof t.count === 'number' && (
              <span className={`ml-1.5 ${active ? 'text-white/70' : 'text-slate-400'}`}>{t.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
