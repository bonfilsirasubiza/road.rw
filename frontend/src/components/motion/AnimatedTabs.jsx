import { useState } from 'react'

export default function AnimatedTabs({ tabs = [], defaultIndex = 0, onChange, className = '' }) {
  const [active, setActive] = useState(defaultIndex)
  const handle = (idx) => {
    setActive(idx)
    onChange?.(idx)
  }

  return (
    <div className={`relative flex ${className}`}>
      {tabs.map((tab, idx) => (
        <button
          key={idx}
          onClick={() => handle(idx)}
          className={`relative px-4 py-2 text-sm transition ${
            idx === active ? 'text-primary font-medium' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {tab.label}
          {idx === active && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-gradient" />
          )}
        </button>
      ))}
    </div>
  )
}
