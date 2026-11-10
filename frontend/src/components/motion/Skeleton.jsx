import { useEffect, useState } from 'react'

/**
 * Skeleton loading placeholder with shimmer.
 *
 * Renders a gray placeholder that shimmers (animated background position)
 * until the real content arrives, then cross-fades out via opacity.
 *
 * Use in place of content that hasn't loaded yet so the page never reads
 * empty. When `loaded` flips true the skeleton fades out over 200ms so the
 * real content can cross-fade in.
 *
 * @param {boolean}   [loaded]   true when real content is ready to show
 * @param {boolean}   [circle]   circular skeleton (avatars) vs rounded rect
 * @param {number}    [width]    explicit width in px or CSS string
 * @param {number}    [height]   explicit height in px or CSS string
 * @param {number}    [rows]     number of text-line skeletons (for blocks)
 * @param {string}    [className] extra classes
 */
export default function Skeleton({
  loaded = false,
  circle = false,
  width,
  height,
  rows = 1,
  className = '',
}) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Cross-fade out once content is ready.
  const opacity = loaded ? 0 : 1
  const visibility = loaded || !mounted ? 'hidden' : 'visible'

  const base = `relative overflow-hidden rounded-full bg-[#E5E7EB] dark:bg-[#1F2937]`
  const circleCls = 'aspect-square'
  const rectCls = 'h-4'

  const shimmer = `
    @keyframes skeleton-shimmer {
      0% { background-position: -200% 0; }
      100% { background-position: 200% 0; }
    }
  `

  return (
    <>
      {typeof document !== 'undefined' && (
        <style
          dangerouslySetInnerHTML={{ __html: shimmer }}
          nonce={typeof process !== 'undefined' ? process.env.NONCE : undefined}
        />
      )}
      <div
        className={`animate-pulse ${base} ${circle ? circleCls : rectCls} ${className}`}
        style={{
          width: width ? (typeof width === 'number' ? `${width}px` : width) : undefined,
          height: height ? (typeof height === 'number' ? `${height}px` : height) : undefined,
          opacity,
          visibility,
          transition: 'opacity 200ms ease',
        }}
        aria-hidden={loaded || !mounted}
      >
        {rows > 1 && !circle && (
          <div className="flex flex-col gap-2 p-3">
            {Array.from({ length: rows }).map((_, i) => (
              <div
                key={i}
                className="h-4 bg-[#E5E7EB] dark:bg-[#1F2937] rounded"
                style={{
                  width: i === rows - 1 ? '60%' : '100%',
                  opacity,
                  visibility,
                  transition: 'opacity 200ms ease',
                }}
              />
            ))}
          </div>
        )}
      </div>
    </>
  )
}

/**
 * Skeleton text line — a single horizontal shimmer bar for inline loading.
 */
export function SkeletonLine({ width = '100%', height = '16px', className = '' }) {
  return (
    <div
      className={`relative overflow-hidden rounded bg-[#E5E7EB] dark:bg-[#1F2937] animate-pulse ${className}`}
      style={{ width: typeof width === 'number' ? `${width}px` : width, height }}
      aria-hidden="true"
    />
  )
}

/**
 * Skeleton avatar — circular shimmer for profile pictures.
 */
export function SkeletonAvatar({ size = 40, className = '' }) {
  return (
    <div
      className={`relative overflow-hidden rounded-full bg-[#E5E7EB] dark:bg-[#1F2937] animate-pulse ${className}`}
      style={{ width: typeof size === 'number' ? `${size}px` : size, height: typeof size === 'number' ? `${size}px` : size }}
      aria-hidden="true"
    />
  )
}
