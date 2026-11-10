import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Pencil, Archive, RotateCcw } from 'lucide-react'
import { Skeleton, EmptyState, ErrorState, Button, Badge, Tabs } from '../../components/ui'
import ExperienceCard from './ExperienceCard'
import { archiveExperience, myExperiences, restoreExperience } from '../../api/fantasy'
import { useToast } from '../../context/ToastContext'
import { STATUS_LABELS, STATUS_TONES, VISIBILITY_LABELS } from './labels'

const TABS = [
  { value: '', label: 'All' },
  { value: 'DRAFT', label: 'Drafts' },
  { value: 'PENDING_REVIEW', label: 'Pending review' },
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'ARCHIVED', label: 'Archived' },
]

export default function FantasyMine() {
  const [tab, setTab] = useState('')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const navigate = useNavigate()

  const load = () => {
    setLoading(true)
    setError(null)
    myExperiences(tab || undefined)
      .then(setItems)
      .catch(setError)
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])

  const act = async (fn, msg) => {
    setBusy(true)
    try {
      await fn()
      toast.success(msg)
      load()
    } catch (e) {
      toast.error(e?.message || 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-1 py-4 sm:py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-heading">My Experiences</h1>
        <Button onClick={() => navigate('/fantasy/new')} className="rounded-full" leftIcon={<Plus size={16} />}>
          Create idea
        </Button>
      </header>

      <div className="mt-4">
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
      </div>

      <div className="mt-5">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-56 rounded-portal-card" />
            ))}
          </div>
        ) : error ? (
          <ErrorState title="Could not load your experiences" onRetry={load} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Plus}
            title={tab ? 'Nothing here' : 'You have not created any ideas yet'}
            description="Create an idea others can one day join."
            action={<Button onClick={() => navigate('/fantasy/new')}>Create an idea</Button>}
          />
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((e) => (
              <li key={e.id} className="flex flex-col gap-3">
                <ExperienceCard exp={e} />
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge tone={STATUS_TONES[e.status]}>{STATUS_LABELS[e.status]}</Badge>
                  <Badge tone="outline">{VISIBILITY_LABELS[e.visibility]}</Badge>
                  <span className="ml-auto flex gap-1.5">
                    <Link
                      to={`/fantasy/edit/${e.id}`}
                      className="inline-flex h-7 items-center gap-1 rounded-full bg-slate-100 px-2.5 font-semibold text-heading ring-1 ring-line hover:bg-slate-200"
                    >
                      <Pencil size={12} aria-hidden="true" /> Edit
                    </Link>
                    {e.status === 'ARCHIVED' ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => act(() => restoreExperience(e.id), 'Idea restored')}
                        className="inline-flex h-7 items-center gap-1 rounded-full bg-slate-100 px-2.5 font-semibold text-heading ring-1 ring-line hover:bg-slate-200 disabled:opacity-50"
                      >
                        <RotateCcw size={12} aria-hidden="true" /> Restore
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => act(() => archiveExperience(e.id), 'Idea archived')}
                        className="inline-flex h-7 items-center gap-1 rounded-full bg-slate-100 px-2.5 font-semibold text-heading ring-1 ring-line hover:bg-slate-200 disabled:opacity-50"
                      >
                        <Archive size={12} aria-hidden="true" /> Archive
                      </button>
                    )}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
