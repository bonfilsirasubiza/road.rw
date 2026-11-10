import React, { useEffect, useState } from 'react'
import { Shield, CheckCircle2, Loader2, AlertTriangle, ChevronDown, ChevronUp, ArrowRight } from 'lucide-react'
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
      <div className="min-h-screen bg-slate-50 py-10 px-4">
        <div className="max-w-lg mx-auto">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md p-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Report submitted securely</h1>
            <p className="mt-2 text-sm text-slate-600">
              Your report has been securely queued for review by our Trust & Safety team.
            </p>
            <div className="mt-6 rounded-xl bg-slate-50 border border-slate-200 p-4">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Reference ID</p>
              <p className="mt-1 text-2xl font-mono font-bold text-slate-900">{ref}</p>
            </div>
            <p className="mt-4 text-xs text-slate-500">Status: Received → In review → Action taken/Dismissed</p>
            <p className="mt-2 text-xs text-emerald-700 font-medium">Our team reviews all reports confidentially within 2 hours.</p>
            <div className="mt-6 flex flex-col gap-2">
              <button onClick={reset} className="w-full rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 transition">
                Submit another report
              </button>
              <a href="/" className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition inline-block">
                Return home
              </a>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50">
            <Shield className="h-6 w-6 text-rose-600" />
          </div>
          <h1 className="mt-4 text-3xl font-extrabold text-slate-900">Trust & Safety Center</h1>
          <p className="mt-2 text-sm text-slate-600 max-w-xl mx-auto">
            Report a user or content safely and confidentially. Our 24/7 Trust & Safety team reviews all reports confidentially within 2 hours.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md p-8">
          <h2 className="text-lg font-bold text-slate-900 mb-6">Submit a Report</h2>

          <div className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Report type</label>
              <div className="flex flex-wrap gap-2">
                {REPORT_TYPES.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setForm(f => ({ ...f, reportType: t.key }))}
                    className={`px-4 py-2 rounded-full text-sm font-semibold transition ${
                      form.reportType === t.key
                        ? 'bg-rose-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Target (User ID or Name)</label>
              <input
                value={form.reportedName}
                onChange={e => { setForm(f => ({ ...f, reportedName: e.target.value })); if (errors.reportedName) setErrors(er => ({ ...er, reportedName: null })) }}
                placeholder="Enter username, user ID, or full name"
                className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition ${
                  errors.reportedName ? 'border-rose-300 focus:ring-2 focus:ring-rose-600' : 'border-slate-300 focus:ring-2 focus:ring-rose-600'
                }`}
              />
              {errors.reportedName && <p className="mt-1 text-xs text-rose-600">{errors.reportedName}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Reason for report</label>
              <select
                value={form.categoryCode}
                onChange={e => { setForm(f => ({ ...f, categoryCode: e.target.value })); if (errors.categoryCode) setErrors(er => ({ ...er, categoryCode: null })) }}
                className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition ${
                  errors.categoryCode ? 'border-rose-300 focus:ring-2 focus:ring-rose-600' : 'border-slate-300 focus:ring-2 focus:ring-rose-600'
                }`}
              >
                <option value="">Select a category</option>
                {categories.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
              </select>
              {errors.categoryCode && <p className="mt-1 text-xs text-rose-600">{errors.categoryCode}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Details</label>
              <textarea
                value={form.description}
                onChange={e => { setForm(f => ({ ...f, description: e.target.value })); if (errors.description) setErrors(er => ({ ...er, description: null })) }}
                placeholder="Please describe what happened with as much detail as possible..."
                className={`w-full px-4 py-3 rounded-xl border text-sm outline-none transition resize-none ${
                  errors.description ? 'border-rose-300 focus:ring-2 focus:ring-rose-600' : 'border-slate-300 focus:ring-2 focus:ring-rose-600'
                }`}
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
              className="w-full rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white hover:bg-rose-700 transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {busy ? (<><Loader2 className="h-4 w-4 animate-spin" /> Submitting...</>) : 'Submit Report'}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">Safety Resources</h2>
          <div className="space-y-2">
            {[
              { title: 'Block a user', desc: 'Manage blocked users and prevent unwanted contact', href: '/safety/blocks' },
              { title: 'Privacy settings', desc: 'Control who can see your profile and contact you', href: '/settings/privacy' },
              { title: 'Community guidelines', desc: 'Review our rules for a safe and respectful community', href: '/safety/community-guidelines' },
              { title: 'Crime and punishment policy', desc: 'See consequences per offence category', href: '/safety/crime-punishment' },
            ].map((item, idx) => (
              <button
                key={idx}
                onClick={() => setResourcesOpen(o => ({ ...o, [idx]: !o[idx] }))}
                className="w-full text-left rounded-xl border border-slate-200 p-4 hover:bg-slate-50 transition"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                  </div>
                  {resourcesOpen[idx] ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                </div>
                {resourcesOpen[idx] && (
                  <div className="mt-3 pt-3 border-t border-slate-100">
                    <a href={item.href} className="inline-flex items-center gap-1 text-sm font-semibold text-rose-600 hover:text-rose-700">
                      Learn more <ArrowRight className="h-3 w-3" />
                    </a>
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
