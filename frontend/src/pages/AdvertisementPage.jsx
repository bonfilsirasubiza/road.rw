import React, { useCallback, useMemo, useState } from 'react'
import { ArrowRight, Send, Save } from 'lucide-react'
import api from '../api/client'

const STEPS = [
  { key: 'content', label: 'Ad Content' },
  { key: 'placements', label: 'Placements & Budget' },
  { key: 'schedule', label: 'Schedule & Review' },
]

const PLACEMENTS = [
  { code: 'topbar', name: 'Topbar announcement', price: 5000, subtitle: 'Banner across the top of every page' },
  { code: 'stories', name: 'Stories (sponsored)', price: 10000, subtitle: 'Full-screen moment between organic stories' },
  { code: 'landing', name: 'Landing page', price: 15000, subtitle: 'Featured slot on the home landing page' },
  { code: 'discover', name: 'Discover feed / People cards', price: 8000, subtitle: 'Native card inside the discovery grid' },
]

const DISTRICTS = ['Gasabo', 'Kicukiro', 'Nyarugenge']

const CURRENCY_SYMBOL = { RWF: 'Fr', USD: '$', EUR: '€' }

const formatPrice = (value, currency = 'RWF') => {
  const sym = CURRENCY_SYMBOL[currency] || 'Fr'
  return `${sym} ${value.toLocaleString()}`
}

export default function AdvertisementPage() {
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({
    title: '',
    description: '',
    ctaLabel: 'Learn More',
    destinationUrl: '',
    placements: [],
    currency: 'RWF',
    districts: [],
    ageMin: 18,
    ageMax: 65,
    budgetType: 'total',
    budgetAmount: 10000,
    startDate: '',
    endDate: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [draftSaved, setDraftSaved] = useState(false)

  const selectedPlacements = useMemo(() => {
    return PLACEMENTS.filter((p) => form.placements.includes(p.code))
  }, [form.placements])

  const placementTotal = useMemo(() => {
    return selectedPlacements.reduce((sum, p) => sum + p.price, 0)
  }, [selectedPlacements])

  const grandTotal = useMemo(() => {
    return placementTotal + (form.budgetType === 'total' ? form.budgetAmount : 0)
  }, [placementTotal, form.budgetType, form.budgetAmount])

  const estimatedImpressions = useMemo(() => {
    return Math.round(grandTotal * 120)
  }, [grandTotal])

  const estimatedClicks = useMemo(() => {
    return Math.round(estimatedImpressions * 0.045)
  }, [estimatedImpressions])

  const isValidContent = Boolean(form.title.trim() && form.description.trim() && form.destinationUrl.trim())
  const isValidPlacement = form.placements.length > 0
  const isValidSchedule = Boolean(form.startDate && form.endDate && new Date(form.endDate) >= new Date(form.startDate))
  const canProceed = step === 0 ? isValidContent : step === 1 ? isValidPlacement : isValidSchedule

  const nextStep = useCallback(() => {
    if (canProceed && step < STEPS.length - 1) setStep((s) => s + 1)
  }, [step, canProceed])

  const prevStep = useCallback(() => {
    if (step > 0) setStep((s) => s - 1)
  }, [step])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!canProceed) return
    setSubmitting(true)
    try {
      await api.post('/advertisements/campaigns', {
        ...form,
        totalPriceFrw: grandTotal,
      })
      setDraftSaved(false)
    } catch {
      // fall through — UI stays on review step so user can retry
    } finally {
      setSubmitting(false)
    }
  }

  const saveDraft = () => {
    setDraftSaved(true)
    setTimeout(() => setDraftSaved(false), 2000)
  }

  const togglePlacement = (code) => {
    setForm((f) => ({
      ...f,
      placements: f.placements.includes(code) ? f.placements.filter((p) => p !== code) : [...f.placements, code],
    }))
  }

  const toggleDistrict = (district) => {
    setForm((f) => ({
      ...f,
      districts: f.districts.includes(district) ? f.districts.filter((d) => d !== district) : [...f.districts, district],
    }))
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Create Advertisement</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Build a campaign to promote your profile, event, or business across ROAD.rw.
        </p>
      </div>

      {/* Wizard progress */}
      <div className="w-full">
        <div className="flex items-center justify-between mb-2">
          {STEPS.map((s, i) => (
            <div key={s.key} className="flex-1 relative flex flex-col items-center gap-1">
              <div className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-all ${
                i < step ? 'bg-rose-600 border-rose-600 text-white' : i === step ? 'border-rose-600 text-rose-600' : 'border-slate-200 dark:border-slate-700 text-slate-400'
              }`}>
                {i < step ? <CheckCircle className="h-5 w-5" /> : <span className="text-sm font-semibold">{i + 1}</span>}
              </div>
              {i < STEPS.length - 1 && (
                <div className={`absolute -top-2 left-1/2 -translate-x-1/2 h-1 w-full ${
                  i < step ? 'bg-rose-600' : 'bg-slate-200 dark:bg-slate-700'
                }`} />
              )}
              <span className={`text-xs font-medium ${i <= step ? 'text-rose-600 font-bold' : 'text-slate-500'}`}>{s.label}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3 mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-rose-600" />
            Completed
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full border-2 border-rose-600" />
            Current
          </span>
        </div>
      </div>

      {/* Step content */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm p-6 sm:p-8">
        {step === 0 && (
          <form onSubmit={(e) => { e.preventDefault(); nextStep() }} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Ad title</label>
                <input
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Weekend Kigali City Tour"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none transition"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Tell people what this ad is about and why they should click."
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none transition"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Call to action</label>
                <input
                  value={form.ctaLabel}
                  onChange={(e) => setForm((f) => ({ ...f, ctaLabel: e.target.value }))}
                  placeholder="e.g. Book now"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none transition"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Destination URL</label>
                <input
                  value={form.destinationUrl}
                  onChange={(e) => setForm((f) => ({ ...f, destinationUrl: e.target.value }))}
                  placeholder="https://road.rw/..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none transition"
                />
              </div>
            </div>
            {!isValidContent && (
              <p className="text-xs text-rose-500 dark:text-rose-400">Please complete all fields before continuing.</p>
            )}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!isValidContent}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-rose-600/25 transition hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              >
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}

        {step === 1 && (
          <form className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Where will your ad appear?</h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">Select one or more placements</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {PLACEMENTS.map((p) => {
                  const active = form.placements.includes(p.code)
                  return (
                    <button
                      key={p.code}
                      type="button"
                      onClick={() => togglePlacement(p.code)}
                      className={`flex flex-col gap-2 rounded-xl border-2 p-4 text-left transition-all ${
                        active
                          ? 'border-rose-500 bg-rose-50 dark:border-rose-500 dark:bg-rose-900/20'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <p.icon className={`h-5 w-5 ${active ? 'text-rose-600' : 'text-slate-400'}`} />
                        <div className="font-medium text-slate-900 dark:text-white">{p.name}</div>
                      </div>
                      <div className="flex items-end gap-1">
                        <span className="font-bold text-slate-900 dark:text-white">{formatPrice(p.price)}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">flat</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{p.subtitle}</p>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Targeting</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {DISTRICTS.map((d) => {
                  const active = form.districts.includes(d)
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDistrict(d)}
                      className={`rounded-xl border px-3 py-2 text-sm transition-all ${
                        active
                          ? 'border-rose-500 bg-rose-50 dark:border-rose-500 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      {d}
                    </button>
                  )
                })}
              </div>
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Age min</label>
                  <input
                    type="number"
                    value={form.ageMin}
                    onChange={(e) => setForm((f) => ({ ...f, ageMin: Number(e.target.value) || 18 }))}
                    min="13"
                    max="100"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Age max</label>
                  <input
                    type="number"
                    value={form.ageMax}
                    onChange={(e) => setForm((f) => ({ ...f, ageMax: Number(e.target.value) || 65 }))}
                    min="13"
                    max="100"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Budget</h3>
              </div>
              <div className="flex gap-2">
                {['total', 'daily'].map((type) => {
                  const active = form.budgetType === type
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, budgetType: type }))}
                      className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-all ${
                        active
                          ? 'border-rose-500 bg-rose-50 dark:border-rose-500 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      {type === 'total' ? 'Total budget' : 'Daily budget'}
                    </button>
                  )
                })}
              </div>
              <div className="mt-3">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Amount ({form.currency})</label>
                <input
                  type="number"
                  value={form.budgetAmount}
                  onChange={(e) => setForm((f) => ({ ...f, budgetAmount: Number(e.target.value) || 0 }))}
                  min="0"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none transition"
                />
              </div>
            </div>

            {!isValidPlacement && (
              <p className="text-xs text-rose-500 dark:text-rose-400">Select at least one placement to continue.</p>
            )}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={prevStep}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition focus:outline-none focus:ring-2 focus:ring-slate-200"
              >
                <ArrowRight className="h-4 w-4 rotate-180" /> Back
              </button>
              <button
                type="button"
                onClick={nextStep}
                disabled={!isValidPlacement}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-rose-600/25 transition hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-rose-500/30"
              >
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Schedule</h3>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Start date</label>
                    <input
                      type="date"
                      value={form.startDate}
                      onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">End date</label>
                    <input
                      type="date"
                      value={form.endDate}
                      onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none"
                    />
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-6">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Placement cost</span>
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">{formatPrice(placementTotal)}</span>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Budget ({form.budgetType === 'total' ? 'total' : 'daily'})</span>
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">{formatPrice(form.budgetAmount)}</span>
                  </div>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Total spend</span>
                    <span className="text-xl font-extrabold text-rose-600 dark:text-rose-400">{formatPrice(grandTotal)}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                    <span className="block text-xs text-slate-500 dark:text-slate-400">Estimated impressions</span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{estimatedImpressions.toLocaleString()}</span>
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                    <span className="block text-xs text-slate-500 dark:text-slate-400">Estimated clicks</span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{estimatedClicks.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            {!isValidSchedule && (
              <p className="text-xs text-rose-500 dark:text-rose-400">Please select valid start and end dates.</p>
            )}

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={prevStep}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition focus:outline-none focus:ring-2 focus:ring-slate-200"
              >
                <ArrowRight className="h-4 w-4 rotate-180" /> Back
              </button>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={saveDraft}
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition focus:outline-none focus:ring-2 focus:ring-slate-200"
                >
                  <Save className="h-4 w-4" /> {draftSaved ? 'Saved!' : 'Save as draft'}
                </button>
                <button
                  type="submit"
                  disabled={submitting || !isValidSchedule}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-600/30 transition hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                >
                  {submitting ? (
                    <span className="flex items-center gap-2">
                      <svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Submitting…
                    </span>
                  ) : (
                    <>
                      <Send className="h-4 w-4" /> Submit for review
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

function CheckCircle({ className }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
    </svg>
  )
}
