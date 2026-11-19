import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, Sparkles } from 'lucide-react'
import { Skeleton, EmptyState, ErrorState, Button, Badge } from '../../components/ui'
import ExperienceCard from './ExperienceCard'
import { browseExperiences, listCategories, listSaved, saveExperience, unsaveExperience } from '../../api/fantasy'
import { useToast } from '../../context/ToastContext'
import { PARTICIPATION_LABELS } from './labels'

export default function FantasyBrowse() {
  const { slug } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()

  const qParam = params.get('q') || ''
  const [q, setQ] = useState(qParam)
  const [city, setCity] = useState('')
  const [participation, setParticipation] = useState('')
  const [categories, setCategories] = useState([])
  const [page, setPage] = useState(0)
  const [result, setResult] = useState({ content: [], totalElements: 0, totalPages: 0 })
  const [savedIds, setSavedIds] = useState(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const category = useMemo(
    () => categories.find((c) => c.slug === slug) || null,
    [categories, slug],
  )
  const categoryId = category?.id ?? params.get('category') ?? null

  useEffect(() => {
    listCategories().then(setCategories).catch(() => {})
  }, [])

  useEffect(() => {
    setQ(qParam)
  }, [qParam])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    const numericId = categoryId && !Number.isNaN(Number(categoryId)) ? Number(categoryId) : null
    Promise.all([
      browseExperiences({
        categoryId: numericId,
        q: qParam || undefined,
        city: city || undefined,
        participation: participation || undefined,
        page,
        size: 12,
      }),
      listSaved().catch(() => []),
    ])
      .then(([data, saved]) => {
        if (!active) return
        setResult({ content: data?.content || [], totalElements: data?.totalElements || 0, totalPages: data?.totalPages || 0 })
        setSavedIds(new Set((saved || []).map((s) => s.id)))
      })
      .catch((e) => active && setError(e))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [categoryId, qParam, city, participation, page])

  const onToggleSave = async (exp) => {
    try {
      if (savedIds.has(exp.id)) {
        await unsaveExperience(exp.id)
        setSavedIds((prev) => {
          const next = new Set(prev)
          next.delete(exp.id)
          return next
        })
        toast.success('Removed from saved')
      } else {
        await saveExperience(exp.id)
        setSavedIds((prev) => new Set(prev).add(exp.id))
        toast.success('Saved')
      }
    } catch (e) {
      toast.error(e?.message || 'Could not update saved ideas')
    }
  }

  const submit = (e) => {
    e.preventDefault()
    setPage(0)
    const next = new URLSearchParams(params)
    if (q.trim()) next.set('q', q.trim())
    else next.delete('q')
    setParams(next, { replace: true })
  }

  const withSaved = result.content.map((e) => (savedIds.has(e.id) ? { ...e, saved: true } : e))

  return (
    <div className="px-cine-page">
      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-head">
          <div>
            <span className="px-cine-badge">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Explore ideas
            </span>
            <h1 className="px-cine-title mt-3">
              {category ? category.name : qParam ? `Results for “${qParam}”` : 'All ideas'}
            </h1>
            {category?.description && (
              <p className="px-cine-copy">{category.description}</p>
            )}
            {category?.requiresAdultGate && (
              <Badge tone="warning" className="mt-2">Adults only · opt-in required</Badge>
            )}
          </div>
          <Button onClick={() => navigate('/fantasy/new')} className="rounded-full">
            Create an idea
          </Button>
        </div>

        <div className="px-cine-card px-cine-card--pad">
          <div className="px-cine-form items-end">
            <form onSubmit={submit} className="relative" role="search">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search…"
                aria-label="Search ideas"
                className="h-11 w-full rounded-full border border-line bg-white pl-9 pr-3 text-sm outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-200 dark:bg-portal-surface-dark"
              />
            </form>
            <label className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span className="sr-only">City</span>
              <input
                value={city}
                onChange={(e) => {
                  setCity(e.target.value)
                  setPage(0)
                }}
                placeholder="City"
                className="h-11 w-full rounded-full border border-line bg-white px-3 text-sm outline-none transition focus:border-brand-400 dark:bg-portal-surface-dark"
              />
            </label>
            <label className="text-sm text-slate-600 dark:text-slate-300">
              <span className="sr-only">Participation type</span>
              <select
                value={participation}
                onChange={(e) => {
                  setParticipation(e.target.value)
                  setPage(0)
                }}
                className="h-11 w-full rounded-full border border-line bg-white px-3 text-sm outline-none transition focus:border-brand-400 dark:bg-portal-surface-dark"
              >
                <option value="">Any group size</option>
                {Object.entries(PARTICIPATION_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </section>

      <section className="px-cine-section" data-px-reveal>
        {loading ? (
          <div className="px-cine-grid">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-56 rounded-portal-card" />
            ))}
          </div>
        ) : error ? (
          <ErrorState className="px-cine-empty" title="Could not load ideas" onRetry={() => setPage((p) => p)} />
        ) : withSaved.length === 0 ? (
          <EmptyState
            className="px-cine-empty"
            icon={Sparkles}
            title="No ideas here yet"
            description="Try a different search, or create the first one in this category."
            action={<Button onClick={() => navigate('/fantasy/new')}>Create an idea</Button>}
          />
        ) : (
          <>
            <div className="px-cine-head">
              <p className="px-cine-copy">
                {result.totalElements} idea{result.totalElements === 1 ? '' : 's'}
              </p>
            </div>
            <div className="px-cine-grid">
              {withSaved.map((e) => (
                <ExperienceCard key={e.id} exp={e} onSave={onToggleSave} />
              ))}
            </div>
            {result.totalPages > 1 && (
              <div className="px-cine-tabs mt-6 justify-center">
                <Button variant="ghost" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
                  Previous
                </Button>
                <span className="px-cine-badge">
                  Page {page + 1} of {result.totalPages}
                </span>
                <Button
                  variant="ghost"
                  disabled={page + 1 >= result.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}
