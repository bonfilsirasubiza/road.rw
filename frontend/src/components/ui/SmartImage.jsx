import { useMemo, useState } from 'react'
import { Mountain } from 'lucide-react'
import { imageUrl, imageSrcset, initialsFor } from '../../config/images'

function TileFallback({ kind, name }) {
  if (kind === 'person') {
    return (
      <span
        role="img"
        aria-label={name ? `${name} (no photo)` : 'No photo'}
        title={name}
        className="flex h-full w-full select-none items-center justify-center rounded-[inherit] bg-gradient-to-br from-portal-accent/30 to-portal-rose-500/30 font-bold text-portal-structure-600 dark:text-portal-structure-300"
      >
        {initialsFor(name)}
      </span>
    )
  }
  return (
    <span
      role="img"
      aria-label="Image unavailable"
      className="flex h-full w-full select-none items-center justify-center rounded-[inherit] bg-gradient-to-br from-portal-accent/20 to-portal-structure-300/30 text-portal-structure-400 dark:text-portal-structure-700"
    >
      <Mountain size={24} strokeWidth={1.75} aria-hidden="true" />
    </span>
  )
}

export default function SmartImage({
  id,
  fallbackId,
  src,
  alt = '',
  w,
  h,
  priority = false,
  eager = false,
  kind = 'place',
  name = '',
  className = '',
  imgClassName = '',
  objectPosition = 'center',
}) {
  const candidates = useMemo(() => {
    if (src) return [src]
    if (!id) return []
    const list = [imageUrl(id, { w, h })]
    if (fallbackId) list.push(imageUrl(fallbackId, { w, h }))
    return list
  }, [src, id, fallbackId, w, h])

  const [attempt, setAttempt] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const current = candidates[attempt]
  const failed = !current || attempt >= candidates.length

  const style = h && w ? { aspectRatio: `${w} / ${h}` } : undefined
  const srcset = id ? imageSrcset(id, { w, h }) : undefined

  if (failed) {
    return (
      <div style={style} className={`overflow-hidden ${className}`}>
        <TileFallback kind={kind} name={name} />
      </div>
    )
  }

  return (
    <div
      style={style}
      className={`relative overflow-hidden bg-slate-100 dark:bg-portal-surface-muted-dark ${className}`}
    >
      <img
        src={current}
        srcSet={srcset}
        width={w}
        height={h}
        alt={alt}
        loading={priority || eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => {
          setLoaded(false)
          setAttempt((a) => a + 1)
        }}
        style={{ objectPosition }}
        className={`h-full w-full object-cover transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${imgClassName}`}
      />
    </div>
  )
}