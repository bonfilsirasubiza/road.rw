import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2 } from 'lucide-react'
import Navbar from '../components/Navbar'
import SiteFooter from '../components/Footer'
import ExperienceDetail from '../components/experiences/ExperienceDetail'
import { experiencesApi } from '../api/experiences'
import { findSampleExperience } from '../data/sampleExperiences'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../theme/ThemeContext'

/**
 * Dedicated experience page (`/experiences/browse/:id`).
 *
 * The same two-column `ExperienceDetail` used in the quick-view drawer, but
 * full width on its own route so an experience can be linked, shared and
 * bookmarked directly. Booking is member-only, matching the catalogue.
 */
export default function ExperienceDetailPage() {
  const { theme } = useTheme()
  const d = theme === 'dark'
  const { id } = useParams()
  const { user } = useAuth()
  const [experience, setExperience] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Always open the page at the top. Without this, arriving from a scrolled
  // catalogue keeps the old offset and the page appears to open at the footer.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [id])

  useEffect(() => {
    if (!id) return
    let active = true
    setLoading(true)
    setError(null)
    // Catalogue samples (only shown when the live catalogue is empty) are not
    // real DB rows, so the API can't resolve them. Fall back to the shared
    // sample copy so "Open full page" lands on a real page instead of a dead
    // end — at the top, like every other experience.
    const fallback = () => {
      const sample = findSampleExperience(id)
      if (sample) setExperience(sample)
      else setError('notfound')
    }
    experiencesApi
      .detail(id)
      .then(({ data }) => {
        if (!active) return
        if (!data || data.error) fallback()
        else setExperience(data)
      })
      .catch(() => { if (active) fallback() })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [id])

  const shell = d ? 'bg-[#120B0E]' : 'bg-[#FDF7F5]'

  return (
    <div className={`flex min-h-screen flex-col ${shell}`}>
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
        <Link
          to="/experiences/browse"
          className={`inline-flex items-center gap-1.5 text-sm font-semibold transition hover:gap-2.5 ${d ? 'text-slate-300 hover:text-white' : 'text-primary'}`}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to all experiences
        </Link>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24" role="status" aria-live="polite">
            <Loader2 className="h-7 w-7 animate-spin text-slate-400" />
            <p className={`mt-3 text-sm font-medium ${d ? 'text-slate-400' : 'text-slate-500'}`}>Loading experience…</p>
          </div>
        ) : error || !experience ? (
          <div className="mx-auto mt-16 max-w-md text-center">
            <h1 className={`text-2xl font-bold ${d ? 'text-white' : 'text-heading'}`}>
              Experience not found
            </h1>
            <p className={`mt-3 text-sm leading-relaxed ${d ? 'text-slate-400' : 'text-slate-500'}`}>
              This experience may have been removed, or the link is no longer valid.
            </p>
            <Link
              to="/experiences/browse"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent-gradient px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition hover:shadow-primary/40"
            >
              Browse experiences
            </Link>
          </div>
        ) : (
          <div className="mt-6">
            <ExperienceDetail
              key={experience.id}
              experience={experience}
              mode={user ? 'member' : 'guest'}
              variant="page"
            />
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  )
}
