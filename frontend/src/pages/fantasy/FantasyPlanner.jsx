import { useCallback, useEffect, useState } from 'react'
import { CalendarDays, Check, Plus, ShieldCheck, Trash2, X } from 'lucide-react'
import { SectionCard, Skeleton, ErrorState, EmptyState, Button, Badge, Input, Textarea } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import {
  listPlans, createPlan, consentPlan, confirmPlan, completePlan, cancelPlan, deletePlan,
} from '../../api/fantasy'

const emptyForm = {
  title: '',
  notes: '',
  location: '',
  scheduledAt: '',
  experienceId: '',
  partnerUserId: '',
  safetyCheckConfirmed: false,
}

const STATUS_TONE = {
  PLANNED: 'neutral',
  CONFIRMED: 'success',
  COMPLETED: 'brand',
  CANCELLED: 'danger',
}

export default function FantasyPlanner() {
  const toast = useToast()
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    listPlans().then(setPlans).catch(setError).finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const updatePlanRow = (updated) => {
    setPlans((prev) => prev.map((plan) => (plan.id === updated.id ? updated : plan)))
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const created = await createPlan({
        title: form.title,
        notes: form.notes || null,
        location: form.location || null,
        scheduledAt: form.scheduledAt,
        experienceId: form.experienceId ? Number(form.experienceId) : null,
        partnerUserId: form.partnerUserId ? Number(form.partnerUserId) : null,
        safetyCheckConfirmed: form.safetyCheckConfirmed,
      })
      setPlans((prev) => [...prev, created].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)))
      setForm(emptyForm)
      toast.success('Plan added to your calendar')
    } catch (err) {
      toast.error(err?.message || 'Could not create this plan')
    } finally {
      setSaving(false)
    }
  }

  const act = async (fn, id, message) => {
    try {
      const updated = await fn(id)
      updatePlanRow(updated)
      toast.success(message)
    } catch (err) {
      toast.error(err?.message || 'Could not update this plan')
    }
  }

  const onDelete = async (id) => {
    if (!window.confirm('Delete this plan from your calendar?')) return
    try {
      await deletePlan(id)
      setPlans((prev) => prev.filter((plan) => plan.id !== id))
      toast.success('Plan deleted')
    } catch (err) {
      toast.error(err?.message || 'Could not delete this plan')
    }
  }

  return (
    <div className="px-cine-page">
      <section className="px-cine-section" data-px-reveal>
        <SectionCard className="px-cine-card px-cine-card--pad">
          <span className="px-cine-badge">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /> Private reminders
          </span>
          <h1 className="mt-3 flex items-center gap-2 px-cine-title">Fantasy planner</h1>
          <p className="px-cine-copy mt-2">
            Plans are private reminders, not bookings or payments. Confirm the safety checklist, then complete
            the consent step before confirming a plan.
          </p>
        </SectionCard>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <SectionCard className="px-cine-card px-cine-card--pad">
          <h2 className="px-cine-title !text-xl">New plan</h2>
          <form onSubmit={onSubmit} className="px-cine-form-fields mt-4">
            <Input label="Title" maxLength={160} required value={form.title} onChange={set('title')} />
            <Input
              label="Date and time"
              type="datetime-local"
              required
              value={form.scheduledAt}
              onChange={set('scheduledAt')}
            />
            <Input label="Location (optional)" maxLength={200} value={form.location} onChange={set('location')} />
            <Input
              label="Idea ID (optional)"
              type="number"
              min="1"
              placeholder="Link a fantasy idea"
              value={form.experienceId}
              onChange={set('experienceId')}
            />
            <Input
              label="Partner member ID (optional)"
              type="number"
              min="1"
              placeholder="Only if you are planning with someone"
              value={form.partnerUserId}
              onChange={set('partnerUserId')}
            />
            <Textarea
              label="Notes"
              rows={2}
              maxLength={2000}
              value={form.notes}
              onChange={set('notes')}
              containerClassName="md:col-span-2"
            />
            <label className="flex items-start gap-2 text-sm text-slate-700 md:col-span-2">
              <input
                type="checkbox"
                checked={form.safetyCheckConfirmed}
                onChange={set('safetyCheckConfirmed')}
                className="mt-0.5 h-4 w-4 rounded border-line text-brand-600 focus:ring-brand-500"
              />
              <span>
                I reviewed the safety checklist: public first meeting, tell a friend, agree boundaries,
                and consent can be withdrawn at any time.
              </span>
            </label>
            <div className="flex justify-end md:col-span-2">
              <Button type="submit" loading={saving} leftIcon={<Plus className="h-4 w-4" />}>
                Add plan
              </Button>
            </div>
          </form>
        </SectionCard>
      </section>

      <section className="px-cine-section" data-px-reveal>
        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : error ? (
          <ErrorState className="px-cine-empty" title="Could not load your plans" message={error?.message} onRetry={load} />
        ) : plans.length === 0 ? (
          <EmptyState className="px-cine-empty" icon={CalendarDays} title="No plans yet" description="Create your first private plan above." />
        ) : (
          <div className="px-cine-grid px-cine-grid--wide">
            {plans.map((plan) => (
              <SectionCard key={plan.id} className="px-cine-card px-cine-card--pad">
                <div className="px-cine-head items-start">
                  <div className="min-w-0">
                    <div className="px-cine-tabs">
                      <h3 className="text-sm font-bold text-heading">{plan.title}</h3>
                      <Badge tone={STATUS_TONE[plan.status] || 'neutral'}>{plan.status}</Badge>
                      {plan.consentConfirmed && <Badge tone="success">Consent confirmed</Badge>}
                      {plan.safetyCheckConfirmed && <Badge tone="brand">Safety checked</Badge>}
                    </div>
                    <p className="px-cine-copy mt-2 text-xs">
                      {new Date(plan.scheduledAt).toLocaleString()}
                      {plan.location ? ` · ${plan.location}` : ''}
                      {plan.experienceTitle ? ` · ${plan.experienceTitle}` : ''}
                      {plan.partnerName ? ` · with ${plan.partnerName}` : ''}
                    </p>
                    {plan.notes && <p className="px-cine-copy mt-3 whitespace-pre-wrap">{plan.notes}</p>}
                  </div>
                </div>
                <div className="px-cine-tabs mt-4">
                  {!plan.consentConfirmed && plan.status !== 'CANCELLED' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={<ShieldCheck className="h-4 w-4" />}
                      onClick={() => act(consentPlan, plan.id, 'Consent step completed')}
                    >
                      Consent
                    </Button>
                  )}
                  {plan.status === 'PLANNED' && (
                    <Button
                      size="sm"
                      leftIcon={<Check className="h-4 w-4" />}
                      onClick={() => act(confirmPlan, plan.id, 'Plan confirmed')}
                    >
                      Confirm
                    </Button>
                  )}
                  {plan.status !== 'COMPLETED' && plan.status !== 'CANCELLED' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => act(completePlan, plan.id, 'Plan marked complete')}
                    >
                      Complete
                    </Button>
                  )}
                  {plan.status !== 'COMPLETED' && plan.status !== 'CANCELLED' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      leftIcon={<X className="h-4 w-4" />}
                      onClick={() => act(cancelPlan, plan.id, 'Plan cancelled')}
                    >
                      Cancel
                    </Button>
                  )}
                  <Button variant="ghost" size="icon" aria-label="Delete plan" onClick={() => onDelete(plan.id)}>
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              </SectionCard>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
