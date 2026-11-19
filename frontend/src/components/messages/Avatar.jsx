import { useState } from 'react'
import { initialsFor } from '../../config/images'

/**
 * Avatar with a branded initials fallback.
 *
 * Sizes are inline so the same component serves the list (48px), thread
 * header (44px) and details panel (88px) without a class table.
 */
export default function Avatar({ user, size = 48, online = false, className = '', ring = true }) {
  const [failed, setFailed] = useState(false)
  const name = user?.displayName || user?.fullName || user?.name || user?.username || ''
  const src = user?.photoUrl || user?.profileImage || user?.avatarUrl || null
  const dot = Math.max(10, Math.round(size * 0.26))

  return (
    <span
      className={`relative inline-flex shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <span
        className={`flex h-full w-full items-center justify-center rounded-full ${ring ? 'ring-1 ring-black/5' : ''}`}
      >
        {src && !failed ? (
          <img
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="h-full w-full rounded-full object-cover"
          />
        ) : (
          <span
            aria-label={name || 'Profile'}
            className="flex h-full w-full items-center justify-center rounded-full text-[10px] font-semibold"
            style={{ background: 'var(--px-red-soft)', color: 'var(--px-red)' }}
          >
            {initialsFor(name)}
          </span>
        )}
      </span>
      {online && (
        <span
          className="absolute bottom-0 right-0 rounded-full ring-2 ring-[color:var(--c-card)]"
          style={{ width: dot, height: dot, background: 'var(--c-online)' }}
          aria-hidden="true"
        />
      )}
    </span>
  )
}
