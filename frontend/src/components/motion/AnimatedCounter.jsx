import { useEffect, useRef, useState } from 'react'

export default function AnimatedCounter({
  value = 0,
  duration = 1400,
  prefix = '',
  suffix = '',
  format = (n) => n.toLocaleString(),
  className = '',
}) {
  const ref = useRef(null)
  const [count, setCount] = useState(0)
  const startTime = useRef(null)
  const startValue = useRef(0)
  const endValue = useRef(typeof value === 'number' ? value : 0)
  const raf = useRef(null)

  useEffect(() => {
    endValue.current = typeof value === 'number' ? value : 0
    startValue.current = count
    startTime.current = null

    const animate = (timestamp) => {
      if (startTime.current === null) startTime.current = timestamp
      const progress = Math.min((timestamp - startTime.current) / duration, 1)
      const easeOut = 1 - Math.pow(1 - progress, 3)
      const current = Math.floor(startValue.current + (endValue.current - startValue.current) * easeOut)
      setCount(current)
      if (progress < 1) {
        raf.current = requestAnimationFrame(animate)
      } else {
        setCount(endValue.current)
      }
    }

    raf.current = requestAnimationFrame(animate)
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current)
    }
  }, [value, duration])

  return (
    <span ref={ref} className={className}>
      {prefix}
      {format(count)}
      {suffix}
    </span>
  )
}
