import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Search,
  Plus,
  LayoutGrid,
  Bookmark,
  Mail,
  Sparkles,
  Compass,
} from 'lucide-react'
import { Skeleton, EmptyState, ErrorState, Button, Badge } from '../../components/ui'
import ExperienceCard from './ExperienceCard'
import { browseExperiences, getRecommendations, listCategories, listSaved, saveExperience, unsaveExperience } from '../../api/fantasy'
import { useToast } from '../../context/ToastContext'

export default function FantasyHome() {
  const toast = useToast()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [categories, setCategories] = useState([])
  const [featured, setFeatured] = useState([])
  const [latest, setLatest] = useState([])
  const [recommended, setRecommended] = useState([])
  const [savedIds, setSavedIds] = useState(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    Promise.all([
      listCategories(),
      browseExperiences({ page: 0, size: 6 }),
      browseExperiences({ page: 1, size: 6 }),
      getRecommendations(6).catch(() => []),
      listSaved().catch(() => []),
    ])
      .then(([cats, f, l, rec, saved]) => {
        if (!active) return
        setCategories(cats || [])
        setFeatured(f?.content || [])
        setLatest(l?.content || [])
        setRecommended((rec || []).map((r) => ({ ...r.experience, reasons: r.reasons })))
        setSavedIds(new Set((saved || []).map((s) => s.id)))
      })
      .catch((e) => active && setError(e))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const withSaved = (list) =>
    list.map((e) => (savedIds.has(e.id) ? { ...e, saved: true } : e))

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

  const submitSearch = (e) => {
    e.preventDefault()
    navigate(`/fantasy/browse?q=${encodeURIComponent(q.trim())}`)
  }

  const entryPoints = useMemo(
    () => [
      { to: '/fantasy/new', label: 'Create', Icon: Plus },
      { to: '/fantasy/mine', label: 'My Experiences', Icon: LayoutGrid },
      { to: '/fantasy/saved', label: 'Saved', Icon: Bookmark },
      { to: '/fantasy/invitations', label: 'Invitations', Icon: Mail },
    ],
    [],
  )

  return (
    <div className="mx-auto w-full max-w-6xl px-1 py-4 sm:py-6">
      {/* Header */}
      <header className="rounded-portal-card bg-white p-5 ring-1 ring-line dark:bg-portal-surface-dark dark:ring-portal-line-dark">
        <Badge tone="brand" className="mb-2">
          <Sparkles size={12} aria-hidden="true" /> Fantasy Centre
        </Badge>
        <h1 className="text-2xl font-extrabold text-heading sm:text-3xl">Experience ideas worth sharing</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
          Discover ideas for things you could one day do or share, create your own, save favourites and invite
          people you trust. These are ideas and invitations — never anything to buy or book.
        </p>

        <form onSubmit={submitSearch} className="mt-4 flex gap-2" role="search">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search ideas by title, outcome or place…"
              aria-label="Search experience ideas"
              className="h-10 w-full rounded-full border border-line bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200 dark:bg-portal-surface-dark"
            />
          </div>
          <Button type="submit" className="rounded-full">Search</Button>
        </form>

        {/* Entry points */}
        <nav aria-label="Fantasy Centre shortcuts" className="mt-4 flex flex-wrap gap-2">
          {entryPoints.map(({ to, label, Icon }) => (
            <Link
              key={to}
              to={to}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-slate-100 px-3 text-sm font-semibold text-heading ring-1 ring-line transition-colors hover:bg-slate-200 dark:bg-portal-surface-muted-dark dark:hover:bg-slate-700"
            >
              <Icon size={15} aria-hidden="true" /> {label}
            </Link>
          ))}
        </nav>
      </header>

      {/* Categories */}
      <section aria-labelledby="cat-heading" className="mt-6">
        <h2 id="cat-heading" className="mb-3 text-lg font-bold text-heading">Browse by category</h2>
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-portal-card" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {categories.map((c) => (
              <Link
                key={c.id}
                to={`/fantasy/category/${c.slug}`}
                className="group rounded-portal-card bg-white p-3 ring-1 ring-line transition-shadow hover:shadow-md dark:bg-portal-surface-dark dark:ring-portal-line-dark"
              >
                <p className="font-bold text-heading group-hover:text-brand-600">{c.name}</p>
                <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{c.description}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {error && (
        <div className="mt-6">
          <ErrorState title="Could not load the Fantasy Centre" onRetry={() => navigate(0)} />
        </div>
      )}

      {/* Recommended with reasons */}
      {!loading && !error && recommended.length > 0 && (
        <Row title="Recommended for you" icon={<Sparkles size={16} aria-hidden="true" />}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {withSaved(recommended).map((e) => (
              <ExperienceCard key={e.id} exp={e} reasons={e.reasons} onSave={onToggleSave} />
            ))}
          </div>
        </Row>
      )}

      {/* Featured */}
      {!loading && !error && featured.length > 0 && (
        <Row title="Featured ideas" icon={<Compass size={16} aria-hidden="true" />}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {withSaved(featured).map((e) => (
              <ExperienceCard key={e.id} exp={e} onSave={onToggleSave} />
            ))}
          </div>
        </Row>
      )}

      {/* Latest */}
      {!loading && !error && (
        <Row title="Latest ideas" icon={<Plus size={16} aria-hidden="true" />}>
          {latest.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="No ideas yet"
              description="Be the first to create one."
              action={<Button onClick={() => navigate('/fantasy/new')}>Create an idea</Button>}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {withSaved(latest).map((e) => (
                <ExperienceCard key={e.id} exp={e} onSave={onToggleSave} />
              ))}
            </div>
          )}
        </Row>
      )}
    </div>
  )
}

function Row({ title, icon, children }) {
  return (
    <section aria-label={title} className="mt-6">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-heading">
        <span className="text-brand-600">{icon}</span> {title}
      </h2>
      {children}
    </section>
  )
}
