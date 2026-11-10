import { useId } from 'react'

/**
 * ROAD.rw brand mark — two hearts overlapping on a shared road.
 *
 * The larger heart is the member; the smaller one is the person they connect
 * with. They overlap because connection is not two separate things side by
 * side, it is an overlap. The outer ring is the community, open to everyone.
 *
 * Earlier revisions drew an explicit diagonal "road" stroke running between the
 * two hearts. On a 64px favicon that stroke plus the two hearts read as the
 * letter K, which is exactly the wrong signal for a brand about people. The
 * road is now carried by the dashed centreline inside the big heart, so the
 * mark reads as hearts first at every size while still saying "journey".
 *
 * Inline SVG so it stays crisp from 16px (favicon) to hero size and inherits
 * the brand gradient (docs/DESIGN-SYSTEM.md).
 *
 * This is the single source for the mark; do not copy the SVG per page.
 */

/** Heart outline on a 24x24 grid, centred on its own bounding box. */
const HEART_PATH =
  'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z'

export default function RoadNetLogoSvg({
  className = '',
  title = 'ROAD.rw',
  gradientFrom = '#E11D2E',
  gradientTo = '#B71C2C',
  ...props
}) {
  const uid = useId()
  const gradientId = `roadnet-brand-${uid}`
  const haloId = `roadnet-halo-${uid}`
  const glowId = `roadnet-glow-${uid}`
  const overlapId = `roadnet-overlap-${uid}`

  return (
    <svg
      viewBox="0 0 64 64"
      role="img"
      aria-label={title}
      className={className}
      {...props}
    >
      <title>{title}</title>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={gradientFrom} />
          <stop offset="1" stopColor={gradientTo} />
        </linearGradient>
        <radialGradient id={haloId} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#E11D2E" stopOpacity="0.28" />
          <stop offset="1" stopColor="#E11D2E" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={glowId} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.5" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        {/* The shared slice where the two hearts overlap. */}
        <linearGradient id={overlapId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.18" />
        </linearGradient>
        {/* Clip so the road can be drawn inside the big heart only. */}
        <clipPath id={`roadnet-heartclip-${uid}`}>
          <g transform="translate(8 26) scale(1.35)">
            <path d={HEART_PATH} />
          </g>
        </clipPath>
      </defs>

      {/* Halo behind the whole mark for depth */}
      <circle cx="32" cy="32" r="30" fill={`url(#${haloId})`} />

      {/* Outer ring — the community open to everyone */}
      <circle
        cx="32"
        cy="32"
        r="28.5"
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeOpacity="0.32"
        strokeWidth="1.75"
      />

      {/* The member — the large heart, seated low so the two read as a pair */}
      <circle cx="30" cy="41" r="15" fill={`url(#${glowId})`} />
      <g transform="translate(8 26) scale(1.35)">
        <path d={HEART_PATH} fill={`url(#${gradientId})`} />
      </g>

      {/* The road, drawn as a dashed centreline running through the heart so
          the mark never reads as a letterform. Clipped to the heart above. */}
      <g clipPath={`url(#roadnet-heartclip-${uid})`}>
        <path
          d="M12 58 L 52 14"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.65"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray="3.5 4.5"
        />
      </g>

      {/* The connection — the second heart, overlapping the first */}
      <g transform="translate(30 12) scale(0.95)">
        <path
          d={HEART_PATH}
          fill={gradientFrom}
          fillOpacity="0.92"
          stroke="#FFFFFF"
          strokeOpacity="0.9"
          strokeWidth="1.6"
        />
        {/* The lens of shared space the two hearts create */}
        <path
          d={HEART_PATH}
          fill={`url(#${overlapId})`}
          clipPath="none"
          transform="translate(-3.2 3.6) scale(0.73)"
          opacity="0.9"
        />
      </g>

      {/* Specular highlight keeps the big heart from looking flat at hero size */}
      <path
        d="M17.4 37.6c-1.5 0.5-2.7 1.7-3.3 3.2"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.55"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  )
}