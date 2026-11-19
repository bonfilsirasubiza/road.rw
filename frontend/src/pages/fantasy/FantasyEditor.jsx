import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Eye, Save, AlertTriangle, Sparkles } from 'lucide-react'
import { Skeleton, ErrorState, Button } from '../../components/ui'
import { createExperience, getExperience, listCategories, updateExperience } from '../../api/fantasy'
import { useToast } from '../../context/ToastContext'
import { PARTICIPATION_LABELS, VISIBILITY_HELP, VISIBILITY_LABELS, budgetBand } from './labels'

const PARTICIPATIONS = Object.entries(PARTICIPATION_LABELS)
const VISIBILITIES = Object.keys(VISIBILITY_LABELS)

const EMPTY = {
  title: '',
  description: '',
  intendedOutcome: '',
  categorySlug: '',
  participationType: 'ONE_TO_ONE',
  maxParticipants: '',
  interestPolicy: 'ANY_VERIFIED_ADULT',
  locationCity: '',
  locationRegion: '',
  budgetMinFrw: '',
  budgetMaxFrw: '',
  availabilityNote: '',
  visibility: 'CONNECTIONS',
  tags: '',
}

export default function FantasyEditor() {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const toast = useToast()

  const [form, setForm] = useState(EMPTY)
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(editing)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(false)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    listCategories().then(setCategories).catch(() => {})
  }, [])

  useEffect(() => {
    if (!editing) return
    setLoading(true)
    getExperience(id)
      .then((e) => {
        setForm({
          title: e.title || '',
          description: e.description || '',
          intendedOutcome: e.intendedOutcome || '',
          categorySlug: e.categorySlug || '',
          participationType: e.participationType || 'ONE_TO_ONE',
          maxParticipants: e.maxParticipants ?? '',
          interestPolicy: e.interestPolicy || 'ANY_VERIFIED_ADULT',
          locationCity: e.locationCity || '',
          locationRegion: e.locationRegion || '',
          budgetMinFrw: e.budgetMinFrw ?? '',
          budgetMaxFrw: e.budgetMaxFrw ?? '',
          availabilityNote: e.availabilityNote || '',
          visibility: e.visibility || 'CONNECTIONS',
          tags: (e.tags || []).join(', '),
        })
      })
      .catch(setError)
      .finally(() => setLoading(false))
  }, [editing, id])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const validate = () => {
    const v = {}
    if (!form.title.trim()) v.title = 'Title is required'
    else if (form.title.length > 120) v.title = 'Keep the title to 120 characters or fewer'
    if (!form.description.trim()) v.description = 'Description is required'
    if (!form.intendedOutcome.trim()) v.intendedOutcome = 'Tell people what this experience gives them'
    if (!form.categorySlug) v.categorySlug = 'Pick a category'
    if (form.budgetMinFrw !== '' && form.budgetMaxFrw !== '' &&
        Number(form.budgetMinFrw) > Number(form.budgetMaxFrw)) {
      v.budgetMaxFrw = 'Minimum cannot exceed the maximum'
    }
    setErrors(v)
    return Object.keys(v).length === 0
  }

  const buildPayload = (saveAndPublish) => ({
    title: form.title.trim(),
    description: form.description.trim(),
    intendedOutcome: form.intendedOutcome.trim(),
    categorySlug: form.categorySlug,
    participationType: form.participationType,
    maxParticipants: form.maxParticipants === '' ? null : Number(form.maxParticipants),
    interestPolicy: form.interestPolicy,
    locationCity: form.locationCity.trim() || null,
    locationRegion: form.locationRegion.trim() || null,
    budgetMinFrw: form.budgetMinFrw === '' ? null : Number(form.budgetMinFrw),
    budgetMaxFrw: form.budgetMaxFrw === '' ? null : Number(form.budgetMaxFrw),
    availabilityNote: form.availabilityNote.trim() || null,
    visibility: form.visibility,
    coverImageUrl: null,
    coverImageAlt: form.title.trim() || null,
    tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 10),
    saveAndPublish,
  })

  const submit = async (saveAndPublish) => {
    if (saveAndPublish && !validate()) return
    if (!saveAndPublish && !form.title.trim()) {
      setErrors({ title: 'Give it a working title to save a draft' })
      return
    }
    setBusy(true)
    try {
      const payload = buildPayload(saveAndPublish)
      if (editing) {
        await updateExperience(id, payload)
        toast.success(saveAndPublish ? 'Idea updated' : 'Draft saved')
      } else {
        const created = await createExperience(payload)
        toast.success(saveAndPublish ? 'Idea submitted' : 'Draft saved')
        navigate(`/fantasy/experience/${created.id}`)
        return
      }
      navigate('/fantasy/mine')
    } catch (e) {
      const fe = e?.fieldErrors
      if (fe && Object.keys(fe).length) setErrors(fe)
      toast.error(e?.message || 'Could not save the idea')
    } finally {
      setBusy(false)
    }
  }

  const category = useMemo(() => categories.find((c) => c.slug === form.categorySlug), [categories, form.categorySlug])
  const band = budgetBand(
    form.budgetMinFrw === '' ? null : Number(form.budgetMinFrw),
    form.budgetMaxFrw === '' ? null : Number(form.budgetMaxFrw),
  )

  if (loading) return <div className="px-cine-page"><Skeleton className="h-96 w-full" /></div>
  if (error) return <ErrorState className="px-cine-empty" title="Could not load this idea" message={error.message} onRetry={() => navigate(0)} />

  if (preview) {
    return (
      <div className="px-cine-page">
        <section className="px-cine-section" data-px-reveal>
          <div className="px-cine-head">
            <h1 className="px-cine-title">Preview</h1>
            <Button variant="secondary" onClick={() => setPreview(false)} leftIcon={<Eye size={15} />}>
              Back to editing
            </Button>
          </div>
        </section>
        <article className="px-cine-card px-cine-card--pad" data-px-reveal>
          <div className="px-cine-tabs">
            {category && <span className="px-cine-badge">{category.name}</span>}
            <span className="px-cine-badge">{VISIBILITY_LABELS[form.visibility]}</span>
          </div>
          <h2 className="px-cine-title mt-4">{form.title || 'Untitled idea'}</h2>
          <p className="px-cine-copy mt-3 whitespace-pre-wrap">{form.description}</p>
          <div className="mt-5 rounded-[22px] border border-line bg-white/75 p-4 backdrop-blur-md">
            <p className="text-xs font-semibold uppercase text-slate-500">Intended outcome</p>
            <p className="mt-1 text-sm text-heading">{form.intendedOutcome}</p>
          </div>
          <p className="px-cine-copy mt-4">
            {PARTICIPATION_LABELS[form.participationType]}
            {form.locationCity ? ` · ${form.locationCity}` : ''}
            {band ? ` · ${band} (estimate, not a price)` : ''}
          </p>
        </article>
      </div>
    )
  }

  return (
    <div className="px-cine-page">
      <section className="px-cine-section" data-px-reveal>
        <Link to={editing ? `/fantasy/experience/${id}` : '/fantasy'} className="text-sm font-semibold text-brand-700 no-underline hover:underline">
          ← Cancel
        </Link>
        <span className="px-cine-badge mt-3">
          <Sparkles size={13} aria-hidden="true" /> {editing ? 'Edit idea' : 'Create an idea'}
        </span>
        <h1 className="px-cine-title mt-3">{editing ? 'Edit idea' : 'Create an idea'}</h1>
        <p className="px-cine-copy">
          Share an idea people could one day do. This is an invitation, not a product — never ask for payment here.
        </p>
      </section>

      <div className="px-cine-split">
        <div className="px-cine-form">
          <section className="px-cine-card px-cine-card--pad" data-px-reveal>
            <h2 className="px-cine-title !text-xl">The idea</h2>
            <div className="px-cine-form-fields mt-4">
              <Field label="Title" error={errors.title} required>
                <input
                  value={form.title}
                  onChange={set('title')}
                  maxLength={120}
                  className={inputCls(errors.title)}
                  placeholder="Sunset dinner on a quiet hill"
                />
                <Counter value={form.title.length} max={120} />
              </Field>

              <Field label="Description" error={errors.description} required>
                <textarea
                  value={form.description}
                  onChange={set('description')}
                  rows={4}
                  maxLength={4000}
                  className={inputCls(errors.description)}
                  placeholder="What happens, and why it is worth doing…"
                />
                <Counter value={form.description.length} max={4000} />
              </Field>

              <Field label="Intended outcome" error={errors.intendedOutcome} required hint="What do you hope someone gets from this?">
                <input
                  value={form.intendedOutcome}
                  onChange={set('intendedOutcome')}
                  maxLength={300}
                  className={inputCls(errors.intendedOutcome)}
                  placeholder="A relaxed evening that brings two people closer."
                />
                <Counter value={form.intendedOutcome.length} max={300} />
              </Field>

              <Field label="Category" error={errors.categorySlug} required>
                <select value={form.categorySlug} onChange={set('categorySlug')} className={inputCls(errors.categorySlug)}>
                  <option value="">Choose a category…</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                      {c.requiresAdultGate ? ' (adults, opt-in)' : ''}
                    </option>
                  ))}
                </select>
                {category?.requiresApproval && (
                  <p className="mt-1 text-xs text-amber-600">This category is reviewed by a moderator before publishing.</p>
                )}
              </Field>
            </div>
          </section>

          <section className="px-cine-card px-cine-card--pad" data-px-reveal>
            <h2 className="px-cine-title !text-xl">Details</h2>
            <div className="px-cine-form-fields mt-4">
              <Field label="Participation">
                <select value={form.participationType} onChange={set('participationType')} className={inputCls()}>
                  {PARTICIPATIONS.map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </Field>
              <Field label="Max participants">
                <input type="number" min={1} max={500} value={form.maxParticipants} onChange={set('maxParticipants')} className={inputCls()} />
              </Field>
              <Field label="City (optional)">
                <input value={form.locationCity} onChange={set('locationCity')} maxLength={100} className={inputCls()} placeholder="Kigali" />
              </Field>
              <Field label="Region (optional)">
                <input value={form.locationRegion} onChange={set('locationRegion')} maxLength={100} className={inputCls()} />
              </Field>
              <Field label="Estimated budget min (FRW)">
                <input type="number" min={0} value={form.budgetMinFrw} onChange={set('budgetMinFrw')} className={inputCls(errors.budgetMaxFrw)} />
              </Field>
              <Field label="Estimated budget max (FRW)" error={errors.budgetMaxFrw}>
                <input type="number" min={0} value={form.budgetMaxFrw} onChange={set('budgetMaxFrw')} className={inputCls(errors.budgetMaxFrw)} />
              </Field>
              <Field label="Availability (short note)">
                <input value={form.availabilityNote} onChange={set('availabilityNote')} maxLength={200} className={inputCls()} placeholder="Weekends, evenings…" />
              </Field>
              <Field label="Tags (comma separated, max 10)">
                <input value={form.tags} onChange={set('tags')} className={inputCls()} placeholder="sunset, cooking, quiet" />
              </Field>
            </div>
            <p className="px-cine-copy mt-3 text-xs">
              Budgets are optional planning estimates — never a price.
            </p>
          </section>

          <section className="px-cine-card px-cine-card--pad" data-px-reveal>
            <h2 className="px-cine-title !text-xl">Visibility &amp; publishing</h2>
            <div className="mt-4">
              <Field label="Who can see this" hint={VISIBILITY_HELP[form.visibility]}>
                <div className="px-cine-tabs">
                  {VISIBILITIES.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, visibility: v }))}
                      aria-pressed={form.visibility === v}
                      className="rounded-full"
                    >
                      {VISIBILITY_LABELS[v]}
                    </button>
                  ))}
                </div>
              </Field>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
              <Button variant="ghost" onClick={() => setPreview(true)} leftIcon={<Eye size={15} />}>
                Preview
              </Button>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => submit(false)} loading={busy} leftIcon={<Save size={15} />}>
                  Save draft
                </Button>
                <Button onClick={() => submit(true)} loading={busy}>
                  {editing ? 'Save changes' : 'Publish'}
                </Button>
              </div>
            </div>
          </section>
        </div>

        <aside className="px-cine-card px-cine-card--pad lg:sticky lg:top-4" data-px-reveal>
          <span className="px-cine-badge">
            <AlertTriangle size={13} aria-hidden="true" /> Keep it appropriate
          </span>
          <h2 className="px-cine-title !text-xl mt-4">A note on safety</h2>
          <p className="px-cine-copy mt-2">
            No explicit sexual content, no sexual services, nothing involving minors, no requests for money.
            Ideas that break the rules are removed by a moderator.
          </p>
          <div className="px-cine-list mt-5">
            <div className="px-cine-list-item">
              <span className="text-xs text-slate-600">Be clear about what you hope to share.</span>
            </div>
            <div className="px-cine-list-item">
              <span className="text-xs text-slate-600">Estimates are not prices or promises.</span>
            </div>
            <div className="px-cine-list-item">
              <span className="text-xs text-slate-600">You can pause discovery any time.</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

function inputCls(err) {
  return `h-10 w-full rounded-xl border bg-white px-3 text-sm outline-none transition focus:ring-2 dark:bg-portal-surface-dark ${
    err ? 'border-red-400 focus:ring-red-200' : 'border-line focus:border-brand-400 focus:ring-brand-200'
  }`
}

function Field({ label, hint, error, required, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-heading">
        {label}
        {required && <span className="text-brand-600"> *</span>}
      </label>
      {hint && <p className="px-cine-copy mb-1 text-xs">{hint}</p>}
      <div className="mt-1">{children}</div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}

function Counter({ value, max }) {
  return (
    <p className={`mt-1 text-right text-xs ${value > max ? 'text-red-600' : 'text-slate-400'}`}>
      {value}/{max}
    </p>
  )
}
