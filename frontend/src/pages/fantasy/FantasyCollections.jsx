import { useCallback, useEffect, useState } from 'react'
import { Layers, Plus, Trash2, X } from 'lucide-react'
import { SectionCard, Skeleton, ErrorState, EmptyState, Button, Badge, Input, Textarea, Select } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import {
  listCollections, createCollection, updateCollection, deleteCollection,
  addCollectionItem, removeCollectionItem, listSaved,
} from '../../api/fantasy'

const VISIBILITY = [
  { value: 'PRIVATE', label: 'Private' },
  { value: 'SELECTED', label: 'Selected people' },
  { value: 'MATCHED', label: 'Matches only' },
  { value: 'PUBLIC', label: 'Public' },
]

const emptyForm = { name: '', description: '', visibility: 'PRIVATE' }

export default function FantasyCollections() {
  const toast = useToast()
  const [collections, setCollections] = useState([])
  const [saved, setSaved] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [picks, setPicks] = useState({})

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    Promise.all([listCollections(), listSaved().catch(() => [])])
      .then(([cols, savedRows]) => {
        setCollections(cols || [])
        setSaved(savedRows || [])
      })
      .catch(setError)
      .finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const reset = () => {
    setForm(emptyForm)
    setEditingId(null)
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editingId) {
        const updated = await updateCollection(editingId, form)
        setCollections((prev) => prev.map((c) => (c.id === editingId ? updated : c)))
        toast.success('Collection updated')
      } else {
        const created = await createCollection(form)
        setCollections((prev) => [created, ...prev])
        toast.success('Collection created')
      }
      reset()
    } catch (err) {
      toast.error(err?.message || 'Could not save this collection')
    } finally {
      setSaving(false)
    }
  }

  const onEdit = (collection) => {
    setEditingId(collection.id)
    setForm({
      name: collection.name,
      description: collection.description || '',
      visibility: collection.visibility || 'PRIVATE',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const onDelete = async (id) => {
    if (!window.confirm('Delete this collection? The ideas themselves stay in the catalogue.')) return
    try {
      await deleteCollection(id)
      setCollections((prev) => prev.filter((c) => c.id !== id))
      if (editingId === id) reset()
      toast.success('Collection deleted')
    } catch (err) {
      toast.error(err?.message || 'Could not delete this collection')
    }
  }

  const onAdd = async (collection) => {
    const experienceId = Number(picks[collection.id])
    if (!experienceId) return
    try {
      const updated = await addCollectionItem(collection.id, experienceId)
      setCollections((prev) => prev.map((c) => (c.id === collection.id ? updated : c)))
      setPicks((prev) => ({ ...prev, [collection.id]: '' }))
      toast.success('Added to collection')
    } catch (err) {
      toast.error(err?.message || 'Could not add this idea')
    }
  }

  const onRemove = async (collectionId, experienceId) => {
    try {
      const updated = await removeCollectionItem(collectionId, experienceId)
      setCollections((prev) => prev.map((c) => (c.id === collectionId ? updated : c)))
      toast.success('Removed from collection')
    } catch (err) {
      toast.error(err?.message || 'Could not remove this idea')
    }
  }

  return (
    <div className="px-cine-page">
      <section className="px-cine-section" data-px-reveal>
        <SectionCard className="px-cine-card px-cine-card--pad">
          <span className="px-cine-badge">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" /> Your groups
          </span>
          <h1 className="mt-3 flex items-center gap-2 px-cine-title">Collections</h1>
          <p className="px-cine-copy mt-2">
            Group ideas by mood, season or curiosity. Collections are private by default.
          </p>
        </SectionCard>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <SectionCard className="px-cine-card px-cine-card--pad">
          <div className="px-cine-head">
            <h2 className="px-cine-title !text-xl">{editingId ? 'Edit collection' : 'New collection'}</h2>
            {editingId && (
              <Button variant="ghost" size="sm" leftIcon={<X className="h-4 w-4" />} onClick={reset}>
                Cancel edit
              </Button>
            )}
          </div>
          <form onSubmit={onSubmit} className="px-cine-form-fields mt-4">
            <Input label="Name" maxLength={120} required value={form.name} onChange={set('name')} />
            <Select label="Visibility" options={VISIBILITY} value={form.visibility} onChange={set('visibility')} />
            <Textarea
              label="Description"
              rows={2}
              maxLength={500}
              value={form.description}
              onChange={set('description')}
              containerClassName="md:col-span-2"
            />
            <div className="flex justify-end md:col-span-2">
              <Button type="submit" loading={saving} leftIcon={<Plus className="h-4 w-4" />}>
                {editingId ? 'Save changes' : 'Create collection'}
              </Button>
            </div>
          </form>
        </SectionCard>
      </section>

      <section className="px-cine-section" data-px-reveal>
        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : error ? (
          <ErrorState className="px-cine-empty" title="Could not load collections" message={error?.message} onRetry={load} />
        ) : collections.length === 0 ? (
          <EmptyState className="px-cine-empty" icon={Layers} title="No collections yet" description="Create one above, then add saved ideas." />
        ) : (
          <div className="px-cine-grid px-cine-grid--wide">
            {collections.map((collection) => {
              const inCollection = new Set((collection.items || []).map((item) => item.id))
              const options = saved
                .filter((item) => !inCollection.has(item.id))
                .map((item) => ({ value: String(item.id), label: item.title }))
              return (
                <SectionCard key={collection.id} className="px-cine-card px-cine-card--pad">
                  <div className="px-cine-head items-start">
                    <div>
                      <div className="px-cine-tabs">
                        <h3 className="text-sm font-bold text-heading">{collection.name}</h3>
                        <Badge tone="neutral">{collection.visibility}</Badge>
                        <Badge tone="brand">{collection.itemCount} ideas</Badge>
                      </div>
                      {collection.description && (
                        <p className="px-cine-copy mt-2">{collection.description}</p>
                      )}
                    </div>
                    <div className="px-cine-tabs">
                      <Button variant="ghost" size="sm" onClick={() => onEdit(collection)}>Edit</Button>
                      <Button variant="ghost" size="icon" aria-label="Delete collection" onClick={() => onDelete(collection.id)}>
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </div>

                  <div className="px-cine-form mt-4">
                    <Select
                      options={[{ value: '', label: options.length ? 'Choose a saved idea' : 'No saved ideas available' }, ...options]}
                      value={picks[collection.id] || ''}
                      onChange={(e) => setPicks((prev) => ({ ...prev, [collection.id]: e.target.value }))}
                      containerClassName="min-w-[240px] flex-1"
                      aria-label={`Add a saved idea to ${collection.name}`}
                    />
                    <Button
                      size="sm"
                      disabled={!picks[collection.id]}
                      leftIcon={<Plus className="h-4 w-4" />}
                      onClick={() => onAdd(collection)}
                    >
                      Add
                    </Button>
                  </div>

                  <div className="px-cine-list mt-4">
                    {(collection.items || []).length === 0 ? (
                      <p className="px-cine-copy">No ideas in this collection yet.</p>
                    ) : (
                      collection.items.map((item) => (
                        <div key={item.id} className="px-cine-list-item justify-between">
                          <div>
                            <p className="text-sm font-semibold text-heading">{item.title}</p>
                            <p className="px-cine-copy text-xs">{item.categoryName}</p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Remove idea"
                            onClick={() => onRemove(collection.id, item.id)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                </SectionCard>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
