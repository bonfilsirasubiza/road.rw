/**
 * Road Status as a progression graph rather than a bar chart: seven circles
 * joined by a path, each one a stop on the route. Circles were chosen because
 * the tiers are discrete states, not magnitudes — a partially filled bar implies
 * a continuous quantity where there is none.
 *
 * The connecting path is the "road"; the current tier is a filled node with a
 * marker, reached tiers are solid, locked tiers are hollow and dashed.
 */

const fmt = (v) => Number(v || 0).toLocaleString('en-US')

const TIERS = [
  { label: 'Rookie', threshold: 0 },
  { label: 'Explorer', threshold: 100 },
  { label: 'Connector', threshold: 250 },
  { label: 'Social', threshold: 500 },
  { label: 'Adventurer', threshold: 1000 },
  { label: 'Influencer', threshold: 2500 },
  { label: 'Road Star', threshold: 5000 },
]

const COLORS = {
  lockedFill: '#FFFFFF',
  lockedStroke: '#D4D4D8',
  reachedFill: '#111827',
  reachedStroke: '#000000',
  nowFill: '#E11D2E',
  nowStroke: '#B71C2C',
  roadDone: '#111827',
  roadLocked: '#E5E7EB',
}

// A gentle arc across the viewBox so the nodes read as a route, not a table row.
const W = 760
const H = 300
const PAD = 56
const ARC_CY = 250
const ARC_STEP = 22 // vertical rise at the midpoint of the route
const R = 26

function nodeCentre(i) {
  const t = TIERS.length === 1 ? 0.5 : i / (TIERS.length - 1)
  return {
    x: PAD + t * (W - PAD * 2),
    y: ARC_CY - ARC_STEP * Math.sin(Math.PI * t),
  }
}

export default function RoadStatusLadder({ status }) {
  if (!status) return null

  const points = Number(status.points || 0)
  const currentIndex = Math.max(
    0,
    TIERS.findIndex((t) => t.label === status.label)
  )
  const current = TIERS[currentIndex]
  const next = TIERS[currentIndex + 1] || null
  const span = next ? Math.max(1, next.threshold - current.threshold) : 1
  const progress = next ? Math.min(1, Math.max(0, (points - current.threshold) / span)) : 1

  const centres = TIERS.map((_, i) => nodeCentre(i))

  // The "road": a smooth curve through every node centre.
  const roadPath = centres.reduce((acc, c, i) => {
    if (i === 0) return `M ${c.x} ${c.y}`
    const prev = centres[i - 1]
    const midX = (prev.x + c.x) / 2
    return `${acc} C ${midX} ${prev.y}, ${midX} ${c.y}, ${c.x} ${c.y}`
  }, '')

  const reachedPath = centres.slice(0, currentIndex + 1).reduce((acc, c, i) => {
    if (i === 0) return `M ${c.x} ${c.y}`
    const prev = centres[i - 1]
    const midX = (prev.x + c.x) / 2
    return `${acc} C ${midX} ${prev.y}, ${midX} ${c.y}, ${c.x} ${c.y}`
  }, '')

  return (
    <div className="mt-5">
      <div className="overflow-x-auto pb-1">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full min-w-[640px]"
          role="img"
          aria-label={`Road Status path. You are ${status.label} with ${fmt(points)} points. ${
            next ? `${fmt(status.toNext)} points to ${next.label}.` : 'Top level reached.'
          }`}
        >
          <defs>
            <linearGradient id="rs-road-done" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#9A1522" />
              <stop offset="100%" stopColor="#E11D2E" />
            </linearGradient>
            <radialGradient id="rs-now-glow" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0%" stopColor="#E11D2E" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#E11D2E" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Road: the full route, then the travelled part drawn over it. */}
          <path d={roadPath} fill="none" stroke={COLORS.roadLocked} strokeWidth="6" strokeLinecap="round" />
          {currentIndex > 0 && (
            <path d={reachedPath} fill="none" stroke="url(#rs-road-done)" strokeWidth="6" strokeLinecap="round" />
          )}

          {TIERS.map((tier, i) => {
            const { x, y } = centres[i]
            const reached = i < currentIndex
            const isCurrent = i === currentIndex
            const locked = !reached && !isCurrent

            return (
              <g key={tier.label}>
                {isCurrent && <circle cx={x} cy={y} r={R + 16} fill="url(#rs-now-glow)" />}

                <circle
                  cx={x}
                  cy={y}
                  r={R}
                  fill={isCurrent ? COLORS.nowFill : reached ? COLORS.reachedFill : COLORS.lockedFill}
                  stroke={isCurrent ? COLORS.nowStroke : reached ? COLORS.reachedStroke : COLORS.lockedStroke}
                  strokeWidth={isCurrent ? 3 : 1.5}
                  strokeDasharray={locked ? '5 4' : undefined}
                />

                {/* Threshold inside the node; the label sits underneath. */}
                <text
                  x={x}
                  y={y + 1}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className={`text-[10px] font-bold ${
                    locked ? 'fill-[#9CA3AF]' : 'fill-white'
                  }`}
                >
                  {fmt(tier.threshold)}
                </text>

                {isCurrent && (
                  <g>
                    <circle
                      cx={x + R - 4}
                      cy={y - R + 4}
                      r="9"
                      fill="#E11D2E"
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                    />
                    <text
                      x={x + R - 4}
                      y={y - R + 5}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="fill-white text-[9px] font-black"
                    >
                      ★
                    </text>
                  </g>
                )}

                <text
                  x={x}
                  y={y + R + 18}
                  textAnchor="middle"
                  className={`text-[11px] font-semibold ${
                    isCurrent ? 'fill-[#B71C2C]' : reached ? 'fill-[#111827]' : 'fill-[#9CA3AF]'
                  }`}
                >
                  {tier.label}
                </text>
              </g>
            )
          })}

          {/* Progress toward the next stop, drawn as a labelled arc segment. */}
          {next && progress > 0 && (
            <g>
              {(() => {
                const from = centres[currentIndex]
                const to = centres[currentIndex + 1]
                const midX = (from.x + to.x) / 2
                const seg = `M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x} ${to.y}`
                const len = Math.hypot(to.x - from.x, to.y - from.y) * 1.1
                return (
                  <path
                    d={seg}
                    fill="none"
                    stroke="#E11D2E"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={`${len * progress} ${len}`}
                  />
                )
              })()}
            </g>
          )}
        </svg>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full" style={{ background: COLORS.reachedFill }} /> Reached
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full" style={{ background: COLORS.nowFill }} /> You are here
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-full border border-dashed bg-slate-50"
              style={{ borderColor: COLORS.lockedStroke }}
            />{' '}
            Locked
          </span>
        </div>

        <div className="text-xs font-semibold text-slate-600">
          {next ? (
            <>
              <span className="font-bold text-slate-900">{fmt(status.toNext)} pts</span> to{' '}
              <span className="font-bold text-primary">{next.label}</span>
              <span className="ml-2 text-slate-400">
                ({Math.round(progress * 100)}% of the way there)
              </span>
            </>
          ) : (
            <span className="font-bold text-primary">Top level reached — Road Star</span>
          )}
        </div>
      </div>
    </div>
  )
}
