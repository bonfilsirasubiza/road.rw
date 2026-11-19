import { useCallback, useEffect, useState } from 'react'
import { BookOpen, Pencil, Plus, Trash2, X } from 'lucide-react'
import { SectionCard, Skeleton, ErrorState, EmptyState, Button, Badge, Input, Textarea, Select } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { listJournal, createJournalEntry, updateJournalEntry, deleteJournalEntry } from '../../api/fantasy'

const MOODS = [
  { value: '', label: 'No mood selected' },
  { value: 'Curious', label: 'Curious' },
  { value: 'Excited', label: 'Excited' },
  { value: 'Nervous', label: 'Nervous' },
  { value: 'Calm', label: 'Calm' },
  { value: 'Reflective', label: 'Reflective' },
]

const emptyForm = { title: '', body: '', mood: '', entryDate: '', privateEntry: true }

export default function FantasyJournal() {
  const toast = useToast()
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    listJournal().then(setEntries).catch(setError).finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const reset = () => {
    setForm(emptyForm)
    setEditingId(null)
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        title: form.title,
        body: form.body,
        mood: form.mood || null,
        entryDate: form.entryDate || null,
        privateEntry: form.privateEntry,
      }
      if (editingId) {
        const updated = await updateJournalEntry(editingId, payload)
        setEntries((prev) => prev.map((entry) => (entry.id === editingId ? updated : entry)))
        toast.success('Journal entry updated')
      } else {
        const created = await createJournalEntry(payload)
        setEntries((prev) => [created, ...prev])
        toast.success('Journal entry added')
      }
      reset()
    } catch (err) {
      toast.error(err?.message || 'Could not save this entry')
    } finally {
      setSaving(false)
    }
  }

  const onEdit = (entry) => {
    setEditingId(entry.id)
    setForm({
      title: entry.title,
      body: entry.body,
      mood: entry.mood || '',
      entryDate: entry.entryDate || '',
      privateEntry: entry.privateEntry,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const onDelete = async (id) => {
    if (!window.confirm('Delete this journal entry? This cannot be undone.')) return
    try {
      await deleteJournalEntry(id)
      setEntries((prev) => prev.filter((entry) => entry.id !== id))
      if (editingId === id) reset()
      toast.success('Journal entry deleted')
    } catch (err) {
      toast.error(err?.message || 'Could not delete this entry')
    }
  }

  return (
    <div className="px-cine-page">
      <section className="px-cine-section" data-px-reveal>
        <SectionCard className="px-cine-card px-cine-card--pad">
          <span className="px-cine-badge">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> Private reflection
          </span>
          <h1 className="mt-3 flex items-center gap-2 px-cine-title">Fantasy journal</h1>
          <p className="px-cine-copy mt-2">
            A private reflection space. Entries are only ever returned to you.
          </p>
        </SectionCard>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <SectionCard className="px-cine-card px-cine-card--pad">
          <div className="px-cine-head">
            <h2 className="px-cine-title !text-xl">{editingId ? 'Edit entry' : 'New entry'}</h2>
            {editingId && (
              <Button variant="ghost" size="sm" leftIcon={<X className="h-4 w-4" />} onClick={reset}>
                Cancel edit
              </Button>
            )}
          </div>
          <form onSubmit={onSubmit} className="px-cine-form-fields mt-4">
            <Input
              label="Title"
              maxLength={160}
              required
              value={form.title}
              onChange={set('title')}
              containerClassName="md:col-span-2"
            />
            <Textarea
              label="Entry"
              rows={5}
              required
              maxLength={10000}
              placeholder="What are you curious about? What felt good, or off-limits?"
              value={form.body}
              onChange={set('body')}
              containerClassName="md:col-span-2"
            />
            <Select label="Mood" options={MOODS} value={form.mood} onChange={set('mood')} />
            <Input label="Date" type="date" value={form.entryDate} onChange={set('entryDate')} />
            <label className="flex items-center gap-2 text-sm text-slate-700 md:col-span-2">
              <input
                type="checkbox"
                checked={form.privateEntry}
                onChange={set('privateEntry')}
                className="h-4 w-4 rounded border-line text-brand-600 focus:ring-brand-500"
              />
              Keep this entry private
            </label>
            <div className="flex justify-end md:col-span-2">
              <Button type="submit" loading={saving} leftIcon={<Plus className="h-4 w-4" />}>
                {editingId ? 'Save changes' : 'Add entry'}
              </Button>
            </div>
          </form>
        </SectionCard>
      </section>

      <section className="px-cine-section" data-px-reveal>
        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : error ? (
          <ErrorState className="px-cine-empty" title="Could not load your journal" message={error?.message} onRetry={load} />
        ) : entries.length === 0 ? (
          <EmptyState
            className="px-cine-empty"
            icon={BookOpen}
            title="No entries yet"
            description="Write your first reflection above. Only you can read it."
          />
        ) : (
          <div className="px-cine-list">
            {entries.map((entry) => (
              <SectionCard key={entry.id} className="px-cine-card px-cine-card--pad">
                <div className="px-cine-head items-start">
                  <div>
                    <div className="px-cine-tabs">
                      <h3 className="text-sm font-bold text-heading">{entry.title}</h3>
                      {entry.mood && <Badge tone="neutral">{entry.mood}</Badge>}
                      {entry.privateEntry && <Badge tone="success">Private</Badge>}
                    </div>
                    <p className="px-cine-copy mt-1 text-xs">
                      {entry.entryDate}
                      {entry.experienceTitle ? ` · ${entry.experienceTitle}` : ''}
                    </p>
                  </div>
                  <div className="px-cine-tabs">
                    <Button variant="ghost" size="icon" aria-label="Edit entry" onClick={() => onEdit(entry)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Delete entry" onClick={() => onDelete(entry.id)}>
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </div>
                <p className="px-cine-copy mt-4 whitespace-pre-wrap">{entry.body}</p>
              </SectionCard>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
