import { useEffect, useState } from 'react'

/**
 * Animated circular progress ring.
 *
 * Draws a ring that fills up as `progress` (0..100) changes. Uses stroke
 * dasharray/dashoffset animated via CSS transition — only transform/opacity
 * adjacent properties, cheap to composite.
 *
 * @param {number}   [progress]   0..100 fill percentage
 * @param {number}   [size]       ring diameter in px (default 60)
 * @param {number}   [stroke]     stroke width in px (default 6)
 * @param {string}   [color]      ring color (default brand)
 * @param {string}   [track]      track color (default light border)
 * @param {boolean}  [counter]    show percentage text in center
 * @param {string}   [suffix]     suffix text (default '%')
 * @param {string}   [className]  extra classes
 */
export default function ProgressRing({
  progress = 0,
  size = 60,
  stroke = 6,
  color = '#E11D2E',
  track = '#E5E7EB',
  counter = false,
  suffix = '%',
  className = '',
}) {
  const r = (size - stroke) / 2
  const circumference = 2 * Math.PI * r
  const offset = circumference - (progress / 100) * circumference

  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  // Only animate on mount; after that the transition handles changes.
  const strokeDasharray = mounted ? `${circumference} ${circumference}` : '0 0'
  const strokeDashoffset = mounted ? offset : circumference

  return (
    <div
      className={`relative flex items-center justify-center ${className}`}
      style={{ width: typeof size === 'number' ? `${size}px` : size, height: typeof size === 'number' ? `${size}px` : size }}
    >
      <svg
        className="transform -rotate-90 transition-all duration-750 ease-out"
        width={size}
        height={size}
        viewBox="0 0 100 100"
        aria-label="Progress"
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={track}
          strokeWidth={stroke}
        />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          style={{ strokeDasharray, strokeDashoffset, transition: 'stroke-dashoffset 750ms ease-out' }}
        />
      </svg>
      {counter && (
        <span className="absolute text-xs font-bold text-slate-700 dark:text-slate-200">
          {Math.round(progress)}{suffix}
        </span>
      )}
    </div>
  )
}

/**
 * Linear progress bar for top-of-page loading or step progress.
 */
export function ProgressBar({
  progress = 0,
  height = 4,
  color = '#E11D2E',
  track = '#E5E7EB',
  className = '',
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-full ${className}`}
      style={{
        backgroundColor: track,
        height: typeof height === 'number' ? `${height}px` : height,
      }}
      role="progressbar"
      aria-valuenow={progress}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full transition-all duration-500 ease-out"
        style={{ backgroundColor: color, width: `${Math.min(100, Math.max(0, progress))}%` }}
      />
    </div>
  )
}
