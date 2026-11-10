export default function LineChart({
  data = [],
  height = 220,
  color = '#E84A3D',
  fillFrom = 0.18,
  showDots = true,
  showGrid = true,
  className = ''
}) {
  const width = 720
  const padX = 12
  const padY = 16
  const values = data.map((d) => Number(d.value) || 0)
  const max = Math.max(...values, 1) * 1.1
  const min = Math.min(...values, 0)
  const range = max - min || 1

  const px = (i) => (data.length <= 1 ? width / 2 : padX + (i / (data.length - 1)) * (width - padX * 2))
  const py = (v) => height - padY - ((v - min) / range) * (height - padY * 2)

  const points = data.map((d, i) => `${px(i).toFixed(1)},${py(Number(d.value)).toFixed(1)}`)
  const linePath = data.length ? `M${points.join(' L')}` : ''
  const areaPath = data.length
    ? `${linePath} L${px(data.length - 1).toFixed(1)},${height - padY} L${px(0).toFixed(1)},${height - padY} Z`
    : ''

  const gridLines = [0, 0.25, 0.5, 0.75, 1]
  const id = `lg-${color.replace('#', 'hex')}`

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={`w-full ${className}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={fillFrom} />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      {showGrid &&
        gridLines.map((f) => {
          const y = padY + f * (height - padY * 2)
          return (
            <line
              key={f}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#2A2140"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
          )
        })}

      {data.length > 0 && (
        <>
          <path d={areaPath} fill={`url(#${id})`} />
          <path d={linePath} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {showDots &&
        data.map((d, i) => (
          <circle key={i} cx={px(i)} cy={py(Number(d.value))} r="3.5" fill="#120C1E" stroke={color} strokeWidth="2" />
        ))}
    </svg>
  )
}