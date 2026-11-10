import { useEffect, useState } from 'react'

export default function AnimatedBadge({ count = 0, className = '' }) {
  const [anim, setAnim] = useState(false)

  useEffect(() => {
    if (count > 0) {
      setAnim(true)
      const t = setTimeout(() => setAnim(false), 300)
      return () => clearTimeout(t)
    }
  }, [count])

  return (
    <span className={`inline-flex items-center justify-center rounded-full ${className} ${anim ? 'rd-scale-in' : ''}`}>
      {count}
    </span>
  )
}
