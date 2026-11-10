const DEFAULT_COLORS = ['#E11D2E', '#B71C2C', '#9A1522', '#5C5C5C', '#8A8A8A', '#BDBDBD']

export default function DonutChart({
  data = [],
  size = 200,
  thickness = 24,
  centerLabel,
  centerValue,
  className = ''
}) {
  const total = data.reduce((sum, d) => sum + (Number(d.value) || 0), 0)
  const radius = (size - thickness) / 2
  const circumference = 2 * Math.PI * radius
  const gap = total > 0 ? Math.min(2, (circumference / total) * 0.6) : 0

  let acc = 0

  return (
    <div className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#2A2140"
            strokeWidth={thickness}
          />
          {total > 0 &&
            data.map((d, i) => {
              const frac = Number(d.value) / total
              const len = Math.max(frac * circumference - gap, 0.5)
              const seg = (
                <circle
                  key={i}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={d.color || DEFAULT_COLORS[i % DEFAULT_COLORS.length]}
                  strokeWidth={thickness}
                  strokeDasharray={`${len} ${circumference - len}`}
                  strokeDashoffset={-acc}
                  strokeLinecap="round"
                />
              )
              acc += frac * circumference
              return seg
            })}
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {centerValue && <span className="text-2xl font-bold text-slate-900 tabular-nums">{centerValue}</span>}
        {centerLabel && <span className="text-xs text-slate-400 mt-0.5">{centerLabel}</span>}
      </div>
      {!centerValue && <span className="absolute text-2xl font-bold text-slate-900">{total}</span>}
    </div>
  )
}