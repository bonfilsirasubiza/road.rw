import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

export default function PageTransition({ children }) {
  const location = useLocation()
  const [progress, setProgress] = useState(100)
  const [show, setShow] = useState(false)

  useEffect(() => {
    setShow(true)
    setProgress(0)
    const timer = setTimeout(() => {
      setProgress(100)
      setTimeout(() => setShow(false), 200)
    }, 180)

    return () => clearTimeout(timer)
  }, [location.pathname])

  return (
    <>
      {show && (
        <div className="fixed top-0 left-0 right-0 z-[100] h-0.5">
          <div
            className="h-full bg-accent-gradient transition-all duration-200 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
      {children}
    </>
  )
}
