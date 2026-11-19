import { useEffect, useState } from 'react'
import { autoImageFor } from '../../utils/autoImage'

/**
 * A thin, full-width cross-fading image strip — NOT a hero card. It cycles a
 * handful of travel photos inside a short banner (no title block, no CTA), so
 * the page keeps its warm photographic feel without a full-bleed hero at the
 * top. Respects `prefers-reduced-motion` by holding on the first image.
 */
export default function ImageStrip({ items = [], interval = 4200, className = '' }) {
  const [index, setIndex] = useState(0)
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(mq.matches)
    update()
    mq.addEventListener?.('change', update)
    return () => mq.removeEventListener?.('change', update)
  }, [])

  useEffect(() => {
    if (reduced || items.length < 2) return undefined
    const id = window.setInterval(() => setIndex((i) => (i + 1) % items.length), interval)
    return () => window.clearInterval(id)
  }, [items.length, interval, reduced])

  if (!items.length) return null

  return (
    <div
      data-testid="travel-strip"
      data-card-media
      className={`relative h-36 w-full overflow-hidden rounded-3xl bg-slate-100 sm:h-44 ${className}`}
      aria-hidden="true"
    >
      {items.map((item, i) => (
        <img
          key={item.id}
          src={autoImageFor({ id: item.id, category: 'TRAVEL', title: item.caption })}
          alt=""
          loading="lazy"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-in-out ${
            i === index ? 'opacity-100' : 'opacity-0'
          }`}
          onError={(ev) => {
            const fallback = autoImageFor({ id: item.id, category: 'TRAVEL', title: item.caption })
            if (ev.currentTarget.src !== fallback) ev.currentTarget.src = fallback
          }}
        />
      ))}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/45 via-slate-900/5 to-transparent" />
      <p className="absolute bottom-3 left-4 text-sm font-semibold text-white drop-shadow">
        {items[index]?.caption}
      </p>
    </div>
  )
}
