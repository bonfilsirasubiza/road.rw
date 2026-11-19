import { useEffect, useRef } from 'react'
import { Sparkles } from 'lucide-react'

export function usePortalStageMotion(deps = []) {
  const ref = useRef(null)
  const routeKey = deps.join('|')

  useEffect(() => {
    const root = ref.current
    if (!root) return undefined
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return undefined

    let frame = 0
    const onPointerMove = (event) => {
      const rect = root.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const x = (event.clientX - rect.left) / rect.width - 0.5
      const y = (event.clientY - rect.top) / rect.height - 0.5
      if (frame) cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        root.style.setProperty('--px-pointer-x', x.toFixed(3))
        root.style.setProperty('--px-pointer-y', y.toFixed(3))
      })
    }
    const onPointerLeave = () => {
      root.style.setProperty('--px-pointer-x', '0')
      root.style.setProperty('--px-pointer-y', '0')
    }

    root.addEventListener('pointermove', onPointerMove)
    root.addEventListener('pointerleave', onPointerLeave)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      root.removeEventListener('pointermove', onPointerMove)
      root.removeEventListener('pointerleave', onPointerLeave)
    }
  }, [routeKey])

  return ref
}

export function PortalAmbient({ page }) {
  return (
    <div className="px-ambient" data-ambient-page={page} aria-hidden="true">
      <span className="px-ambient-grid" />
      <span className="px-ambient-orb px-ambient-orb--one" />
      <span className="px-ambient-orb px-ambient-orb--two" />
      <span className="px-ambient-arc" />
      <span className="px-ambient-mote px-ambient-mote--one" />
      <span className="px-ambient-mote px-ambient-mote--two" />
      <span className="px-ambient-mote px-ambient-mote--three" />
    </div>
  )
}

export function PortalRouteStrip({ section, title, subtitle }) {
  return (
    <div className="px-route-strip" data-px-reveal>
      <span className="px-route-strip-mark">
        <Sparkles size={14} strokeWidth={2} aria-hidden="true" />
      </span>
      <span className="px-route-strip-section">{section}</span>
      <span className="px-route-strip-divider" aria-hidden="true" />
      <span className="px-route-strip-title">{title}</span>
      <span className="px-route-strip-subtitle">{subtitle}</span>
    </div>
  )
}
