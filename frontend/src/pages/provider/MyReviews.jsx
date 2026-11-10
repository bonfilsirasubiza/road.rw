import { useEffect, useState } from 'react'
import { reviewsApi } from '../../api/reviews'
import { bookingsApi } from '../../api/bookings'
import { useProviderTheme, PageHeader, ErrorBar, NoticeBar, EmptyState } from '../../components/provider/ProviderUI'
import { Star, MessageSquare, Flag, Sparkles } from 'lucide-react'

const STATUS_TONE = {
  ACTIVE: 'green',
  RESPONDED: 'blue',
  FLAGGED: 'red',
  REMOVED: 'neutral'
}

const ROW = [
  [5, 'fiveStar'],
  [4, 'fourStar'],
  [3, 'threeStar'],
  [2, 'twoStar'],
  [1, 'oneStar']
]

export default function MyReviews() {
  const [summary, setSummary] = useState(null)
  const [completed, setCompleted] = useState([])
  const [respondTo, setRespondTo] = useState(null)
  const [responseText, setResponseText] = useState('')
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const t = useProviderTheme()

  const load = () =>
    reviewsApi.summary().then(({ data }) => setSummary(data)).catch((err) => setError(err.response?.data?.message || 'Failed to load reviews'))

  useEffect(() => {
    load()
    bookingsApi.list('COMPLETED').then(({ data }) => setCompleted(data)).catch(() => {})
  }, [])

  const act = async (fn, message) => {
    setError(null); setNotice(null)
    try {
      await fn()
      setNotice(message)
      load()
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed')
    }
  }

  const submitResponse = async (id) => {
    if (!responseText.trim()) {
      setError('Write a response first.')
      return
    }
    await act(() => reviewsApi.respond(id, responseText.trim()), 'Response posted.')
    setRespondTo(null); setResponseText('')
  }

  const simulate = async (bookingId, rating) => {
    await act(() => reviewsApi.simulate(bookingId, rating, `Sample review for booking ${bookingId}`), 'Review simulated.')
  }

  if (!summary)
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
        <p className={t.sub}>Loading reviews...</p>
      </div>
    )

  return (
    <div className="space-y-6">
      <PageHeader Icon={Star} eyebrow="Provider" title="Reviews" sub="Rating summary and received reviews." />

      <ErrorBar message={error} />
      <NoticeBar message={notice} />

      {/* Rating summary */}
      <div className={`flex flex-wrap items-center gap-6 rounded-2xl p-5 ${t.card}`}>
        <div className="text-center">
          <div className={`text-4xl font-extrabold tracking-tight ${t.text}`}>{summary.totalReviews ? summary.averageRating : '—'}</div>
          <div className={`mt-1 flex items-center justify-center gap-1 text-primary-light`}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className="h-3.5 w-3.5" fill={i < Math.round(summary.averageRating || 0) ? 'currentColor' : 'none'} />
            ))}
          </div>
          <div className={t.sub}>average</div>
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          {ROW.map(([stars, key]) => (
            <div key={key} className="flex items-center gap-2 text-sm">
              <span className={`w-6 ${t.muted}`}>{stars}★</span>
              <div className={`h-2 flex-1 overflow-hidden rounded ${t.d ? 'bg-white/10' : 'bg-slate-100'}`}>
                <div
                  className="h-full bg-amber-400"
                  style={{ width: summary.totalReviews ? `${(summary[key] / summary.totalReviews) * 100}%` : '0%' }}
                />
              </div>
              <span className={`w-8 text-right text-xs ${t.muted}`}>{summary[key]}</span>
            </div>
          ))}
          <div className={`pt-1 text-xs ${t.muted}`}>{summary.totalReviews} review(s)</div>
        </div>
      </div>

      {completed.filter((b) => b.status === 'COMPLETED').length > 0 && (
        <div className={`rounded-2xl p-5 ${t.card}`}>
          <h3 className={`mb-1 flex items-center gap-2 font-semibold ${t.text}`}>
            <Sparkles className="h-4 w-4 text-primary-light" /> Seed a review (test)
          </h3>
          <p className={`mb-2 text-xs ${t.sub}`}>Temporary tool for the provider track.</p>
          <div className="flex flex-wrap gap-2">
            {completed.map((b) => (
              <div key={b.id} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${t.d ? 'bg-white/5' : 'bg-slate-50'}`}>
                <span className={t.sub}>{b.listingTitle}</span>
                {[5, 4, 3, 2, 1].map((r) => (
                  <button key={r} onClick={() => simulate(b.id, r)} className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-700 hover:bg-amber-200">{r}★</button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h3 className={`flex items-center gap-2 font-semibold ${t.text}`}>
          <MessageSquare className="h-4 w-4 text-primary-light" /> Received reviews
        </h3>
        {summary.reviews.length === 0 && <p className={t.sub}>No reviews yet.</p>}
        {summary.reviews.map((r) => (
          <div key={r.id} className={`rounded-2xl p-4 ${t.card}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Stars value={r.rating} />
                <span className={`text-sm font-medium ${t.text}`}>{r.listingTitle}</span>
                <Badge status={r.status} />
              </div>
              <div className={`text-xs ${t.muted}`}>from user #{r.clientUserId} · {new Date(r.createdAt).toLocaleDateString()}</div>
            </div>
            <p className={`mt-2 text-sm ${t.sub}`}>{r.comment}</p>
            {r.providerResponse && (
              <div className={`mt-2 rounded-lg px-3 py-2 text-sm ${t.d ? 'bg-primary/10 text-primary-light' : 'bg-brand-50 text-brand-800'}`}>
                <span className="font-medium">Your response:</span> {r.providerResponse}
              </div>
            )}
            <div className="mt-3 flex gap-2">
              <button onClick={() => { setRespondTo(r.id); setResponseText(r.providerResponse || '') }} className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${t.ghost}`}>
                Respond
              </button>
              {r.status !== 'FLAGGED' && r.status !== 'REMOVED' && (
                <button onClick={() => act(() => reviewsApi.flag(r.id, 'Policy concern'), 'Review flagged.')} className="inline-flex items-center gap-1 rounded-xl bg-red-500/15 px-3 py-1.5 text-xs font-medium text-red-400 ring-1 ring-red-400/30 hover:bg-red-500/25">
                  <Flag className="h-3.5 w-3.5" /> Flag
                </button>
              )}
            </div>
            {respondTo === r.id && (
              <div className="mt-3 flex items-center gap-2">
                <input
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  placeholder="Reply to this review…"
                  className={`flex-1 ${t.input}`}
                />
                <button onClick={() => submitResponse(r.id)} className={`rounded-xl px-3 py-2 text-xs font-semibold ${t.primary}`}>Post</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function Stars({ value }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-amber-400">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className="h-4 w-4" fill={i < value ? 'currentColor' : 'none'} />
      ))}
    </span>
  )
}

function Badge({ status }) {
  const t = useProviderTheme()
  const tone = STATUS_TONE[status] || 'neutral'
  const map = {
    green: t.d ? 'bg-emerald-500/15 text-emerald-400 ring-emerald-400/30' : 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    blue: t.d ? 'bg-red-500/15 text-red-400 ring-red-400/30' : 'bg-red-50 text-red-700 ring-red-200',
    red: t.d ? 'bg-red-500/15 text-red-400 ring-red-400/30' : 'bg-red-50 text-red-700 ring-red-200',
    neutral: t.d ? 'bg-slate-500/15 text-slate-300 ring-slate-400/30' : 'bg-slate-100 text-slate-600 ring-slate-200',
  }
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${map[tone]}`}>{status}</span>
}