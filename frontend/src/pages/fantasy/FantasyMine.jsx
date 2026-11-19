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
    <div className="px-cine-page">
      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-head">
          <div>
            <span className="px-cine-badge">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Your catalogue
            </span>
            <h1 className="px-cine-title mt-3">My Experiences</h1>
          </div>
          <Button onClick={() => navigate('/fantasy/new')} className="rounded-full" leftIcon={<Plus size={16} />}>
            Create idea
          </Button>
        </div>

        <Tabs tabs={TABS} value={tab} onChange={setTab} className="px-cine-tabs mt-4" />
      </section>

      <section className="px-cine-section" data-px-reveal>
        {loading ? (
          <div className="px-cine-grid">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-56 rounded-portal-card" />
            ))}
          </div>
        ) : error ? (
          <ErrorState className="px-cine-empty" title="Could not load your experiences" onRetry={load} />
        ) : items.length === 0 ? (
          <EmptyState
            className="px-cine-empty"
            icon={Plus}
            title={tab ? 'Nothing here' : 'You have not created any ideas yet'}
            description="Create an idea others can one day join."
            action={<Button onClick={() => navigate('/fantasy/new')}>Create an idea</Button>}
          />
        ) : (
          <div className="px-cine-grid">
            {items.map((e) => (
              <article key={e.id} className="flex min-w-0 flex-col gap-3">
                <ExperienceCard exp={e} />
                <div className="px-cine-card px-cine-card--pad flex flex-wrap items-center gap-2 text-xs">
                  <Badge tone={STATUS_TONES[e.status]}>{STATUS_LABELS[e.status]}</Badge>
                  <Badge tone="outline">{VISIBILITY_LABELS[e.visibility]}</Badge>
                  <span className="ml-auto flex gap-1.5">
                    <Link
                      to={`/fantasy/edit/${e.id}`}
                      className="px-cine-badge no-underline transition-transform hover:-translate-y-0.5"
                    >
                      <Pencil size={12} aria-hidden="true" /> Edit
                    </Link>
                    {e.status === 'ARCHIVED' ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => act(() => restoreExperience(e.id), 'Idea restored')}
                        className="px-cine-badge transition-transform hover:-translate-y-0.5 disabled:opacity-50"
                      >
                        <RotateCcw size={12} aria-hidden="true" /> Restore
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => act(() => archiveExperience(e.id), 'Idea archived')}
                        className="px-cine-badge transition-transform hover:-translate-y-0.5 disabled:opacity-50"
                      >
                        <Archive size={12} aria-hidden="true" /> Archive
                      </button>
                    )}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
