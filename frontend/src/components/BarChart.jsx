export default function BarChart({
  data = [],
  height = 220,
  color = '#E84A3D',
  colorTop = '#E84A3D',
  showValue = true,
  horizontal = false,
  className = ''
}) {
  const width = 720
  const padX = 12
  const padY = 20
  const values = data.map((d) => Number(d.value) || 0)
  const max = Math.max(...values, 1)

  const id = `bar-${gradId(color, colorTop)}`

  if (!horizontal) {
    const innerW = width - padX * 2
    const slot = innerW / data.length
    const barW = Math.min(slot * 0.55, 48)

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className={`w-full ${className}`}>
        <defs>
          <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor={colorTop} />
          </linearGradient>
        </defs>
        <line x1={padX} x2={width - padX} y1={height - padY} y2={height - padY} stroke="#2A2140" strokeWidth="1" />
        {data.map((d, i) => {
          const h = (Number(d.value) / max) * (height - padY - 8)
          const x = padX + slot * i + (slot - barW) / 2
          const y = height - padY - h
          return (
            <g key={i}>
              <rect x={x} y={y} width={barW} height={Math.max(h, 2)} rx="6" fill={`url(#${id})`} />
              {showValue && (
                <text x={x + barW / 2} y={y - 6} textAnchor="middle" fontSize="10" fill="#9CA3AF" className="tabular-nums">
                  {d.value}
                </text>
              )}
              <text
                x={x + barW / 2}
                y={height - 6}
                textAnchor="middle"
                fontSize="9"
                fill="#8A5747"
              >
                {d.label}
              </text>
            </g>
          )
        })}
      </svg>
    )
  }

  // Horizontal variant
  const innerH = height - padY * 2
  const slot = innerH / data.length
  const barH = Math.min(slot * 0.5, 22)

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={`w-full ${className}`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={color} />
          <stop offset="100%" stopColor={colorTop} />
        </linearGradient>
      </defs>
      <line x1={padX} x2={width - padX} y1={height - padY} y2={height - padY} stroke="#2A2140" strokeWidth="1" />
      {data.map((d, i) => {
        const w = (Number(d.value) / max) * (width - padX * 2 - 40)
        const y = padY + slot * i + (slot - barH) / 2
        return (
          <g key={i}>
            <rect x={padX} y={y} width={w} height={barH} rx="5" fill={`url(#${id})`} />
            {showValue && (
              <text x={padX + w + 6} y={y + barH / 2 + 3} fontSize="10" fill="#9CA3AF" className="tabular-nums">
                {d.value}
              </text>
            )}
            <text x={padX - 6} y={y + barH / 2 + 3} textAnchor="end" fontSize="9" fill="#8A5747">
              {d.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function gradId(c1, c2) {
  return (c1 + c2).replace(/[^a-zA-Z0-9]/g, '')
}