import { useState } from 'react'
import { UserRound } from 'lucide-react'
import { memberAvatars, imageFor } from '../utils/imageLibrary'

const SIZES = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
  xl: 'h-16 w-16'
}

export default function Avatar({ name = '', src, size = 'md', className = '' }) {
  const [broken, setBroken] = useState(false)
  const idx = (name || '').length
  const fallback = memberAvatars[idx % memberAvatars.length]
  const fallbackImage = imageFor(fallback, { w: 200, h: 200 }).src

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

  // Fallback to high-quality Unsplash portrait based on name hash — never a
  // blank initials circle, so every member looks like a real person.
  return (
    <img
      src={fallbackImage}
      alt={name || 'Profile'}
      className={`${SIZES[size]} ${className} rounded-full object-cover border border-line`}
    />
  )
}
