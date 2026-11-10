import { useState } from 'react'
import { memberAvatars, imageFor } from '../../utils/imageLibrary'

export default function Avatar({ name = '', src, size = 40, className = '' }) {
  const [broken, setBroken] = useState(false)
  const idx = (name || '').length
  const fallback = memberAvatars[idx % memberAvatars.length]
  const fallbackImage = imageFor(fallback, { w: Math.max(size, 200), h: Math.max(size, 200) }).src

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
    <img
      src={fallbackImage}
      alt={name || 'Profile'}
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-full object-cover ring-1 ring-slate-200 dark:ring-portal-line-dark ${className}`}
    />
  )
}
