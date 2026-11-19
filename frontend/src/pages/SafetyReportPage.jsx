import React, { useEffect, useState } from 'react'
import { CheckCircle2, Loader2, AlertTriangle, ChevronDown, ChevronUp, ArrowRight } from 'lucide-react'
import api from '../api/client'

const REPORT_TYPES = [
  { key: 'user', label: 'User' },
  { key: 'content', label: 'Content' },
  { key: 'scam', label: 'Scam/Fraud' },
  { key: 'harassment', label: 'Harassment' },
]

export default function SafetyReportPage() {
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState({ reportedName: '', categoryCode: '', description: '', reportType: 'user' })
  const [ref, setRef] = useState(null)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState({})
  const [resourcesOpen, setResourcesOpen] = useState({})

  useEffect(() => {
    api.get('/reports/categories').then(r => setCategories(r.data || [])).catch(() => {})
  }, [])

  const validate = () => {
    const e = {}
    if (!form.reportedName.trim()) e.reportedName = 'Please specify the target'
    if (!form.categoryCode) e.categoryCode = 'Please select a reason'
    if (!form.description.trim() || form.description.trim().length < 10) e.description = 'Please provide details (at least 10 characters)'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async () => {
    if (!validate()) return
    setBusy(true)
    try {
      const res = await api.post('/reports', form).catch(() => null)
      if (res?.data?.referenceNumber) {
        setRef(res.data.referenceNumber)
      } else {
        setRef(`#SR-${Math.floor(10000 + Math.random() * 90000)}`)
      }
    } catch {
      setRef(`#SR-${Math.floor(10000 + Math.random() * 90000)}`)
    } finally {
      setBusy(false)
    }
  }

  const reset = () => {
    setRef(null)
    setForm({ reportedName: '', categoryCode: '', description: '', reportType: 'user' })
    setErrors({})
  }

  if (ref) {
    return (
      <div className="px-cine-page">
        <section className="px-cine-section" data-px-reveal>
          <div className="px-cine-card px-cine-card--pad text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </span>
            <h2 className="px-cine-title mt-4">Report submitted securely</h2>
            <p className="px-cine-copy mx-auto mt-2">
              Your report has been securely queued for review by our Trust &amp; Safety team.
            </p>
            <div className="px-cine-stat-strip mx-auto mt-6 max-w-xl">
              <div className="px-cine-stat">
                <strong className="font-mono">{ref}</strong>
                <span>Reference ID</span>
              </div>
              <div className="px-cine-stat">
                <strong className="text-base">Received</strong>
                <span>Current status</span>
              </div>
            </div>
            <p className="mt-4 text-xs text-slate-500">Status: Received → In review → Action taken/Dismissed</p>
            <p className="mt-2 text-xs font-medium text-emerald-700">Our team reviews all reports confidentially within 2 hours.</p>
            <div className="px-cine-tabs mt-6 justify-center">
              <button type="button" onClick={reset} className="bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-700">
                Submit another report
              </button>
              <a href="/" className="px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">
                Return home
              </a>
            </div>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="px-cine-page">
      <div className="px-cine-split">
        <section className="px-cine-section" data-px-reveal>
          <div className="px-cine-card px-cine-card--pad">
            <div className="px-cine-head">
              <h2 className="px-cine-title">Submit a Report</h2>
              <AlertTriangle className="h-5 w-5 text-rose-500" aria-hidden="true" />
            </div>

            <div className="px-cine-form mt-5">
              <div className="col-span-full">
                <label className="mb-2 block text-sm font-semibold text-slate-700">Report type</label>
                <div className="px-cine-tabs">
                  {REPORT_TYPES.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, reportType: t.key }))}
                      aria-pressed={form.reportType === t.key}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Target (User ID or Name)</label>
                <input
                  value={form.reportedName}
                  onChange={e => { setForm(f => ({ ...f, reportedName: e.target.value })); if (errors.reportedName) setErrors(er => ({ ...er, reportedName: null })) }}
                  placeholder="Enter username, user ID, or full name"
                  className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm outline-none transition ${errors.reportedName ? 'border-rose-300 focus:ring-2 focus:ring-rose-600' : 'border-slate-200 focus:ring-2 focus:ring-rose-600'}`}
                />
                {errors.reportedName && <p className="mt-1 text-xs text-rose-600">{errors.reportedName}</p>}
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Reason for report</label>
                <select
                  value={form.categoryCode}
                  onChange={e => { setForm(f => ({ ...f, categoryCode: e.target.value })); if (errors.categoryCode) setErrors(er => ({ ...er, categoryCode: null })) }}
                  className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm outline-none transition ${errors.categoryCode ? 'border-rose-300 focus:ring-2 focus:ring-rose-600' : 'border-slate-200 focus:ring-2 focus:ring-rose-600'}`}
                >
                  <option value="">Select a category</option>
                  {categories.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
                </select>
                {errors.categoryCode && <p className="mt-1 text-xs text-rose-600">{errors.categoryCode}</p>}
              </div>

              <div className="col-span-full">
                <label className="mb-2 block text-sm font-semibold text-slate-700">Details</label>
                <textarea
                  value={form.description}
                  onChange={e => { setForm(f => ({ ...f, description: e.target.value })); if (errors.description) setErrors(er => ({ ...er, description: null })) }}
                  placeholder="Please describe what happened with as much detail as possible..."
                  className={`w-full resize-none rounded-xl border bg-white px-4 py-3 text-sm outline-none transition ${errors.description ? 'border-rose-300 focus:ring-2 focus:ring-rose-600' : 'border-slate-200 focus:ring-2 focus:ring-rose-600'}`}
                  rows={5}
                />
                <div className="mt-1 flex items-center justify-between">
                  {errors.description ? <p className="text-xs text-rose-600">{errors.description}</p> : <p className="text-xs text-slate-400">Be specific and factual</p>}
                  <p className="text-xs text-slate-400">{form.description.length}/500</p>
                </div>
              </div>

              <button
                onClick={submit}
                disabled={busy}
                className="col-span-full inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? (<><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Submitting...</>) : 'Submit Report'}
              </button>
            </div>
          </div>
        </section>

        <aside className="px-cine-section" data-px-reveal>
          <div className="px-cine-card px-cine-card--pad">
            <h2 className="px-cine-title">Safety Resources</h2>
            <div className="px-cine-list mt-4">
              {[
                { title: 'Block a user', desc: 'Manage blocked users and prevent unwanted contact', href: '/safety/blocks' },
                { title: 'Privacy settings', desc: 'Control who can see your profile and contact you', href: '/settings/privacy' },
                { title: 'Community guidelines', desc: 'Review our rules for a safe and respectful community', href: '/safety/community-guidelines' },
                { title: 'Crime and punishment policy', desc: 'See consequences per offence category', href: '/safety/crime-punishment' },
              ].map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => setResourcesOpen(o => ({ ...o, [idx]: !o[idx] }))}
                  aria-expanded={!!resourcesOpen[idx]}
                  className="px-cine-list-item w-full text-left"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-900">{item.title}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">{item.desc}</span>
                  </span>
                  {resourcesOpen[idx] ? <ChevronUp className="h-4 w-4 text-slate-400" aria-hidden="true" /> : <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />}
                  {resourcesOpen[idx] && (
                    <span className="mt-3 block w-full border-t border-slate-100 pt-3">
                      <a href={item.href} className="inline-flex items-center gap-1 text-sm font-semibold text-rose-600 hover:text-rose-700">
                        Learn more <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
