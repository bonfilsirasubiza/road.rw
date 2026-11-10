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
    <div className="mx-auto w-full max-w-6xl px-1 py-4 sm:py-6">
      <h1 className="text-2xl font-extrabold text-heading">Saved ideas</h1>
      <p className="text-sm text-slate-500">Ideas you have bookmarked for later.</p>

      <div className="mt-5">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-56 rounded-portal-card" />
            ))}
          </div>
        ) : error ? (
          <ErrorState title="Could not load saved ideas" onRetry={load} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title="Nothing saved yet"
            description="Tap the bookmark on any idea to save it here."
            action={<Button onClick={() => navigate('/fantasy')}>Browse ideas</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((e) => (
              <ExperienceCard key={e.id} exp={e} onSave={remove} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
