import { useEffect, useState } from 'react'
import { organizationApi } from '../../api/organization'
import { useProviderTheme, PageHeader, ErrorBar, EmptyState } from '../../components/provider/ProviderUI'
import { Star } from 'lucide-react'

export default function OrganizationReviews() {
  const [profiles, setProfiles] = useState([])
  const [data, setData] = useState(null)
  const [profileId, setProfileId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const t = useProviderTheme()

  const loadProfiles = () =>
    organizationApi
      .listManagedProfiles()
      .then(({ data }) => setProfiles(Array.isArray(data) ? data : []))
      .catch(() => setProfiles([]))

  const load = () => {
    setLoading(true)
    const params = {}
    if (profileId) params.profileId = profileId
    organizationApi
      .orgReviews(params)
      .then(({ data }) => setData(data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load reviews'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadProfiles()
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId])

  return (
    <div className="space-y-6">
      <PageHeader Icon={Star} eyebrow="Agency" title="Reviews" sub="Reputation across your managed profiles." />

      <ErrorBar message={error} />

      <div className="grid grid-cols-2 gap-3">
        <Card label="Total reviews" value={data?.totalReviews ?? 0} accent="text-primary-light" />
        <Card label="Average rating" value={data?.averageRating != null ? data.averageRating.toFixed(2) : '0.00'} accent="text-amber-400" />
      </div>

      <div className={`flex items-center gap-2 rounded-2xl p-3 text-sm ${t.card}`}>
        <select value={profileId} onChange={(e) => setProfileId(e.target.value)} className={t.input}>
          <option value="">All profiles</option>
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>{p.businessName || p.displayName || `#${p.id}`}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
          <span className="h-8 w-8 rounded-full border-[3px] border-slate-200 border-t-primary rd-spin" />
          <p className={t.sub}>Loading reviews...</p>
        </div>
      ) : (data?.reviews || []).length === 0 ? (
        <EmptyState icon={Star} title="No reviews yet" sub="Reviews from clients will appear here." />
      ) : (
        <div className="space-y-3">
          {data.reviews.map(({ profileId: pid, profileName, review }) => (
            <div key={review.id} className={`rounded-2xl p-4 ${t.card}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`font-semibold ${t.text}`}>{profileName}</span>
                  <Stars value={review.rating} />
                </div>
                <span className={`text-xs ${t.muted}`}>{new Date(review.createdAt).toLocaleString()}</span>
              </div>
              {review.listingTitle && <div className={`mt-1 text-xs ${t.sub}`}>on {review.listingTitle}</div>}
              {review.comment && <div className={`mt-2 text-sm ${t.sub}`}>“{review.comment}”</div>}
              {review.providerResponse && (
                <div className={`mt-2 rounded-lg px-3 py-2 text-xs ${t.d ? 'bg-primary/10 text-primary-light' : 'bg-slate-50'}`}>Reply: {review.providerResponse}</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Card({ label, value, accent }) {
  const t = useProviderTheme()
  return (
    <div className={`rounded-2xl p-4 ${t.card}`}>
      <div className={`text-xs font-medium ${t.sub}`}>{label}</div>
      <div className={`mt-1 text-3xl font-extrabold tracking-tight ${accent}`}>{value}</div>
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