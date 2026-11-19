import { useState } from 'react'
import { initialsFor } from '../config/images'

const SIZES = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
  xl: 'h-16 w-16'
}

export default function Avatar({ name = '', src, size = 'md', className = '' }) {
  const [broken, setBroken] = useState(false)

  if (src && !broken) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setBroken(true)}
        className={`${SIZES[size]} ${className} rounded-full object-cover border border-line`}
      />
    )
  }

  return (
    <span
      aria-label={name || 'Profile'}
      className={`${SIZES[size]} ${className} inline-flex items-center justify-center rounded-full border border-line text-[10px] font-semibold`}
      style={{ background: 'var(--px-red-soft)', color: 'var(--px-red)' }}
    >
      {initialsFor(name)}
    </span>
  )
}
