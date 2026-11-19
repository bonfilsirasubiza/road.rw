import { useCallback, useEffect, useState } from 'react'
import { Eye, PauseCircle, PlayCircle, Save, ShieldCheck, UserRound } from 'lucide-react'
import { SectionCard, Skeleton, ErrorState, Button, Badge, Input, Textarea, Select } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import {
  getFantasyProfile, saveFantasyProfile, pauseFantasyProfile, resumeFantasyProfile,
  previewFantasyProfile, listCategories,
} from '../../api/fantasy'

const READINESS = [
  { value: 'CURIOUS', label: 'Curious — just exploring' },
  { value: 'EXPLORING', label: 'Exploring — open to ideas' },
  { value: 'READY', label: 'Ready — actively looking' },
  { value: 'NOT_LOOKING', label: 'Not looking right now' },
]

const VISIBILITY = [
  { value: 'PRIVATE', label: 'Private — not discoverable' },
  { value: 'SELECTED', label: 'Selected — visible to chosen people' },
  { value: 'MATCHED', label: 'Matched — visible to matches' },
  { value: 'PUBLIC', label: 'Public — visible to signed-in adults' },
]

export default function FantasyProfile() {
  const toast = useToast()
  const [form, setForm] = useState(null)
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    Promise.all([getFantasyProfile(), listCategories().catch(() => [])])
      .then(([profile, cats]) => {
        setCategories(cats || [])
        setForm({
          introduction: profile?.introduction || '',
          connectionIntention: profile?.connectionIntention || '',
          explorationReadiness: profile?.explorationReadiness || 'CURIOUS',
          desiredExperiences: profile?.desiredExperiences || '',
          preferredActivities: profile?.preferredActivities || '',
          boundaries: profile?.boundaries || '',
          visibility: profile?.visibility || 'PRIVATE',
          categorySlugs: profile?.categorySlugs || [],
          interestsText: (profile?.interests || []).join(', '),
          boundaryRulesText: (profile?.boundaryRules || []).join(', '),
          paused: profile?.paused || false,
        })
      })
      .catch(setError)
      .finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const toggleCategory = (slug) => {
    setForm((prev) => ({
      ...prev,
      categorySlugs: prev.categorySlugs.includes(slug)
        ? prev.categorySlugs.filter((s) => s !== slug)
        : [...prev.categorySlugs, slug],
    }))
  }

  const splitList = (value) => value.split(',').map((s) => s.trim()).filter(Boolean)

  const onSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const saved = await saveFantasyProfile({
        introduction: form.introduction,
        connectionIntention: form.connectionIntention,
        explorationReadiness: form.explorationReadiness,
        desiredExperiences: form.desiredExperiences,
        preferredActivities: form.preferredActivities,
        boundaries: form.boundaries,
        visibility: form.visibility,
        categorySlugs: form.categorySlugs,
        interests: splitList(form.interestsText),
        boundaryRules: splitList(form.boundaryRulesText),
      })
      setForm((prev) => ({ ...prev, paused: saved.paused }))
      toast.success('Fantasy profile saved')
    } catch (err) {
      toast.error(err?.message || 'Could not save your profile')
    } finally {
      setSaving(false)
    }
  }

  const onTogglePause = async () => {
    setBusy(true)
    try {
      const next = form.paused ? await resumeFantasyProfile() : await pauseFantasyProfile()
      setForm((prev) => ({ ...prev, paused: next.paused }))
      toast.success(next.paused ? 'Discovery paused' : 'Discovery resumed')
    } catch (err) {
      toast.error(err?.message || 'Could not update discovery')
    } finally {
      setBusy(false)
    }
  }

  const onPreview = async () => {
    try {
      setPreview(await previewFantasyProfile())
    } catch (err) {
      toast.error(err?.message || 'Could not load preview')
    }
  }

  if (loading) return <Skeleton className="h-96 w-full" />
  if (error) return <ErrorState className="px-cine-empty" title="Could not load your profile" message={error?.message} onRetry={load} />
  if (!form) return null

  return (
    <div className="px-cine-page">
      <section className="px-cine-section" data-px-reveal>
        <SectionCard className="px-cine-card px-cine-card--pad">
          <div className="px-cine-head items-start">
            <div>
              <span className="px-cine-badge">Fantasy Centre</span>
              <h1 className="mt-3 flex items-center gap-2 px-cine-title">
                <UserRound className="h-5 w-5" aria-hidden="true" /> My fantasy profile
              </h1>
              <p className="px-cine-copy mt-2">
                Only share what you are comfortable with. Your profile starts private, and you can pause
                discovery at any time without deleting anything.
              </p>
            </div>
            <div className="px-cine-tabs">
              <Badge tone={form.paused ? 'warning' : 'success'} dot>
                {form.paused ? 'Discovery paused' : 'Discovery active'}
              </Badge>
              <Button variant="secondary" size="sm" leftIcon={<Eye className="h-4 w-4" />} onClick={onPreview}>
                Preview
              </Button>
              <Button
                variant="secondary"
                size="sm"
                loading={busy}
                leftIcon={form.paused ? <PlayCircle className="h-4 w-4" /> : <PauseCircle className="h-4 w-4" />}
                onClick={onTogglePause}
              >
                {form.paused ? 'Resume' : 'Pause'}
              </Button>
            </div>
          </div>
        </SectionCard>
      </section>

      <form onSubmit={onSave} className="px-cine-page">
        <section className="px-cine-section" data-px-reveal>
          <SectionCard className="px-cine-card px-cine-card--pad">
            <h2 className="px-cine-title !text-xl">About you</h2>
            <div className="px-cine-form-fields mt-4">
              <Textarea
                label="Introduction"
                rows={4}
                maxLength={1500}
                placeholder="What would you like someone to know before exploring an idea with you?"
                value={form.introduction}
                onChange={set('introduction')}
                containerClassName="md:col-span-2"
              />
              <Input
                label="What kind of connection are you open to?"
                maxLength={60}
                placeholder="e.g. Slow friendship, playful dates, shared adventures"
                value={form.connectionIntention}
                onChange={set('connectionIntention')}
              />
              <Select
                label="Exploration readiness"
                options={READINESS}
                value={form.explorationReadiness}
                onChange={set('explorationReadiness')}
              />
              <Textarea
                label="Experiences you desire"
                rows={3}
                maxLength={2000}
                placeholder="Describe the kinds of experiences you would like to explore."
                value={form.desiredExperiences}
                onChange={set('desiredExperiences')}
              />
              <Textarea
                label="Preferred activities"
                rows={3}
                maxLength={2000}
                placeholder="Classes, travel, cooking, games, nature..."
                value={form.preferredActivities}
                onChange={set('preferredActivities')}
              />
            </div>
          </SectionCard>
        </section>

        <section className="px-cine-section" data-px-reveal>
          <SectionCard className="px-cine-card px-cine-card--pad">
            <h2 className="flex items-center gap-2 px-cine-title !text-xl">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Boundaries and privacy
            </h2>
            <div className="px-cine-form-fields mt-4">
              <Textarea
                label="Your boundaries"
                rows={3}
                maxLength={2000}
                placeholder="What is always off-limits? What do you need before saying yes?"
                value={form.boundaries}
                onChange={set('boundaries')}
                containerClassName="md:col-span-2"
              />
              <Input
                label="Boundary rules (comma separated)"
                placeholder="e.g. no public photos, no overnight trips"
                value={form.boundaryRulesText}
                onChange={set('boundaryRulesText')}
              />
              <Select
                label="Who can discover this profile?"
                options={VISIBILITY}
                value={form.visibility}
                onChange={set('visibility')}
              />
              <Input
                label="Interests (comma separated)"
                placeholder="e.g. travel, cooking, live music"
                value={form.interestsText}
                onChange={set('interestsText')}
                containerClassName="md:col-span-2"
              />
            </div>
          </SectionCard>
        </section>

        <section className="px-cine-section" data-px-reveal>
          <SectionCard className="px-cine-card px-cine-card--pad">
            <h2 className="px-cine-title !text-xl">Categories that interest you</h2>
            <p className="px-cine-copy mt-1">Choose any that feel relevant. This shapes matching only.</p>
            <div className="px-cine-tabs mt-4">
              {categories.map((category) => {
                const active = form.categorySlugs.includes(category.slug)
                return (
                  <button
                    key={category.slug}
                    type="button"
                    onClick={() => toggleCategory(category.slug)}
                    aria-pressed={active}
                  >
                    {category.name}
                  </button>
                )
              })}
              {categories.length === 0 && <p className="px-cine-copy">No categories available.</p>}
            </div>
          </SectionCard>
        </section>

        <div className="px-cine-card px-cine-card--pad flex justify-end" data-px-reveal>
          <Button type="submit" loading={saving} leftIcon={<Save className="h-4 w-4" />}>
            Save profile
          </Button>
        </div>
      </form>

      {preview && (
        <section className="px-cine-section" data-px-reveal>
          <SectionCard className="px-cine-card px-cine-card--pad">
            <h2 className="px-cine-title !text-xl">Preview</h2>
            <p className="px-cine-copy mt-1">
              Visibility: <strong>{preview.visibility}</strong> · completeness {preview.completeness}%
            </p>
            <ul className="px-cine-list mt-4">
              <li className="px-cine-list-item"><span><strong>Introduction:</strong> {preview.introduction || 'Not added yet'}</span></li>
              <li className="px-cine-list-item"><span><strong>Open to:</strong> {preview.connectionIntention || 'Not added yet'}</span></li>
              <li className="px-cine-list-item"><span><strong>Interests:</strong> {(preview.interests || []).join(', ') || 'None yet'}</span></li>
              <li className="px-cine-list-item"><span><strong>Boundaries:</strong> {(preview.boundaryRules || []).join(', ') || 'None listed'}</span></li>
            </ul>
          </SectionCard>
        </section>
      )}
    </div>
  )
}
