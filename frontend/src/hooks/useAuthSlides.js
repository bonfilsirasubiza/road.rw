import { useEffect, useState } from 'react'
import api from '../api/client'

const isSlide = (slide) =>
  slide && typeof slide === 'object' && typeof slide.img === 'string' && slide.img.length > 0

/**
 * Load the login/register slideshow from the admin-managed table. The bundled
 * slides stay on screen until the request succeeds, so an offline or slow API
 * never leaves the auth page without imagery.
 */
export default function useAuthSlides(fallback) {
  const [slides, setSlides] = useState(fallback)

  useEffect(() => {
    let cancelled = false
    api.get('/auth/slides')
      .then(({ data }) => {
        if (cancelled) return
        const rows = Array.isArray(data) ? data.filter(isSlide) : []
        if (rows.length) {
          setSlides(rows.map((row, index) => ({
            img: row.img,
            imgAlt: row.imgAlt || '',
            badge: row.badge || '',
            quote: row.quote || '',
            quoteAuthor: row.quoteAuthor || '',
            id: row.id ?? index,
          })))
        }
      })
      .catch(() => { /* keep the bundled slides */ })
    return () => { cancelled = true }
  }, [])

  return slides
}
