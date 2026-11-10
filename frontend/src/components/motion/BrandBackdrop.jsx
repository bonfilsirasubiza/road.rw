/**
 * ROAD.rw ambient backdrop.
 *
 * The platform's purpose is people meeting safely and warmly across distance and
 * culture, so the background art is built from the brand ideas rather than
 * generic decoration:
 *   - a road      -> the journey, and the hub-to-hub movement
 *   - a globe grid -> many cities, no borders between members
 *
 * The heart layers are deliberately absent. Every decorative heart here was
 * animated (a slow bob behind content, plus an earlier rising marquee) and both
 * were removed on request: the motion competed with the page it sat behind.
 * The logo mark itself is untouched — only the decorative, moving hearts are
 * gone.
 *
 * Everything is inline SVG so it is crisp at any resolution, costs no extra
 * request, and recolours cleanly with the theme. Layers move on long offset
 * loops so the composite does not visibly repeat.
 *
 * Decorative by contract: `aria-hidden`, `pointer-events-none`, and the caller
 * places it behind real content rather than wrapping it.
 */

/**
 * @param {object} props
 * @param {'light'|'dark'} props.theme  current theme, so art recolours with the UI
 * @param {'landing'|'portal'|'profile'|'subtle'} props.density
 */
export default function BrandBackdrop({ theme = 'light', density = 'soft', parallax = true }) {
  const dark = theme === 'dark'

  const heartColor = dark ? '#E11D2E' : '#B71C2C'
  const roadColor = dark ? '#9CA3AF' : '#8A5747'

  return (
    <div className="rd-ambient" aria-hidden="true">
      {/* Soft brand washes -- the base warmth of the page */}
      <div className="rd-ambient-slow absolute -left-32 -top-32 h-[30rem] w-[30rem] rounded-full bg-accent-gradient blur-[110px] opacity-[0.10] dark:opacity-[0.16]" />
      <div
        className="rd-ambient-mid absolute -right-24 top-1/3 h-[26rem] w-[26rem] rounded-full blur-[100px]"
        style={{ background: dark ? 'rgba(217, 38, 56,0.16)' : 'rgba(217, 38, 56,0.09)' }}
      />

      {/* Globe grid: a dotted sphere, the "no borders" half of the idea */}
      <svg
        className={`absolute -right-40 top-16 h-[34rem] w-[34rem] opacity-100 ${parallax ? 'rd-parallax' : ''}`}
        style={{ '--rd-par-amp': parallax ? '38px' : '0px' }}
        viewBox="0 0 400 400"
        fill="none"
      >
        <defs>
          <clipPath id="rd-globe-clip">
            <circle cx="200" cy="200" r="150" />
          </clipPath>
        </defs>
        <g clipPath="url(#rd-globe-clip)" stroke={roadColor} strokeWidth="0.7" opacity={dark ? 0.22 : 0.14}>
          {/* Latitudes */}
          {[80, 130, 200, 270, 320].map((y) => (
            <ellipse key={`lat-${y}`} cx="200" cy={y} rx="150" ry={(y === 200 ? 150 : 52) / 1} />
          ))}
          {/* Longitudes */}
          {[110, 155, 200, 245, 290].map((x) => (
            <ellipse key={`lon-${x}`} cx={x} cy="200" rx={(x === 200 ? 150 : 54) / 1} ry="150" />
          ))}
          {/* Road: a dashed lane crossing the sphere, crawling forward */}
          <path
            className="rd-road-dash"
            d="M50 260 C110 200 150 300 210 240 S320 180 370 220"
            stroke={heartColor}
            strokeWidth="2"
            opacity={dark ? 0.5 : 0.34}
            strokeLinecap="round"
          />
        </g>
        <circle cx="200" cy="200" r="150" stroke={roadColor} strokeWidth="1" opacity={dark ? 0.3 : 0.2} />
      </svg>

      {/* Fine texture so large flat areas never band on a gradient-heavy page */}
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(138,87,71,0.16) 1px, transparent 0)',
          backgroundSize: '28px 28px',
          maskImage: 'radial-gradient(ellipse at 50% 40%, #000 20%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 50% 40%, #000 20%, transparent 78%)',
        }}
      />
    </div>
  )
}