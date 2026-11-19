import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bookmark } from 'lucide-react'
import { Skeleton, EmptyState, ErrorState, Button } from '../../components/ui'
import ExperienceCard from './ExperienceCard'
import { listSaved, unsaveExperience } from '../../api/fantasy'
import { useToast } from '../../context/ToastContext'

export default function FantasySaved() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const navigate = useNavigate()
  const toast = useToast()

  const load = () => {
    setLoading(true)
    setError(null)
    listSaved()
      .then((list) => setItems(list.map((e) => ({ ...e, saved: true }))))
      .catch(setError)
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const remove = async (exp) => {
    try {
      await unsaveExperience(exp.id)
      setItems((prev) => prev.filter((e) => e.id !== exp.id))
      toast.success('Removed from saved')
    } catch (e) {
      toast.error(e?.message || 'Could not update saved ideas')
    }
  }

  return (
    <div className="px-cine-page">
      <section className="px-cine-section" data-px-reveal>
        <span className="px-cine-badge">
          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" /> Your bookmarks
        </span>
        <h1 className="px-cine-title mt-3">Saved ideas</h1>
        <p className="px-cine-copy">Ideas you have bookmarked for later.</p>
      </section>

      <section className="px-cine-section" data-px-reveal>
        {loading ? (
          <div className="px-cine-grid">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-56 rounded-portal-card" />
            ))}
          </div>
        ) : error ? (
          <ErrorState className="px-cine-empty" title="Could not load saved ideas" onRetry={load} />
        ) : items.length === 0 ? (
          <EmptyState
            className="px-cine-empty"
            icon={Bookmark}
            title="Nothing saved yet"
            description="Tap the bookmark on any idea to save it here."
            action={<Button onClick={() => navigate('/fantasy')}>Browse ideas</Button>}
          />
        ) : (
          <div className="px-cine-grid">
            {items.map((e) => (
              <ExperienceCard key={e.id} exp={e} onSave={remove} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
