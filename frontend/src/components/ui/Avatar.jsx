import { useState } from 'react'
import { initialsFor } from '../../config/images'

export default function Avatar({ name = '', src, size = 40, className = '' }) {
  const [broken, setBroken] = useState(false)

  if (src && !broken) {
    return (
      <img
        src={src}
        alt={name}
        loading="lazy"
        decoding="async"
        onError={() => setBroken(true)}
        style={{ width: size, height: size }}
        className={`shrink-0 rounded-full object-cover ring-1 ring-slate-200 dark:ring-portal-line-dark ${className}`}
      />
    )
  }

  return (
    <span
      role="img"
      aria-label={`${name || 'Profile'} (no photo)`}
      style={{ width: size, height: size, background: 'var(--px-red-soft)', color: 'var(--px-red)' }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ring-1 ring-slate-200 dark:ring-portal-line-dark ${className}`}
    >
      {initialsFor(name)}
    </span>
  )
}
