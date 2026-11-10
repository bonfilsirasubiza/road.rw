import { useEffect, useState } from 'react'
import { organizationApi } from '../../api/organization'
import { useProviderTheme, PageHeader, ErrorBar, EmptyState } from '../../components/provider/ProviderUI'
import { CalendarRange } from 'lucide-react'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function groupByDay(cells) {
  const map = {}
  for (const c of cells) {
    const d = new Date(c.startTime).toDateString()
    if (!map[d]) map[d] = []
    map[d].push(c)
  }
  return Object.entries(map).sort((a, b) => new Date(a[0]) - new Date(b[0]))
}

export default function OrganizationAvailability() {
  const [profiles, setProfiles] = useState([])
  const [cells, setCells] = useState([])
  const [profileId, setProfileId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const t = useProviderTheme()

  const loadProfiles = () =>
    organizationApi.listManagedProfiles()
      .then(({ data }) => setProfiles(Array.isArray(data) ? data : []))
      .catch(() => setProfiles([]))

  const load = () => {
    setLoading(true)
    const params = {}
    if (profileId) params.profileId = profileId
    organizationApi
      .consolidatedAvailability(params)
      .then(({ data }) => setCells(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load availability'))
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

  const next7 = (() => {
    const days = []
    const base = new Date()
    base.setHours(0, 0, 0, 0)
    for (let i = 0; i < 7; i++) {
      const d = new Date(base)
      d.setDate(base.getDate() + i)
      days.push(d)
    }
    return days
  })()

  const byDay = groupByDay(cells)

  return (
    <div className="space-y-6">
      <PageHeader Icon={CalendarRange} eyebrow="Agency" title="Consolidated Calendar" sub="Upcoming availability across every managed profile." />

      <ErrorBar message={error} />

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
          <p className={t.sub}>Loading calendar...</p>
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-2">
          {next7.map((day) => {
            const key = day.toDateString()
            const slots = (byDay.find(([d]) => d === key) || [null, []])[1]
            return (
              <div key={key} className={`rounded-2xl p-3 min-h-[120px] ${t.card}`}>
                <div className="text-center">
                  <div className={`text-xs font-semibold ${t.muted}`}>{WEEKDAYS[day.getDay()]}</div>
                  <div className={`text-lg font-bold ${t.text}`}>{day.getDate()}</div>
                </div>
                <div className="mt-2 space-y-1">
                  {slots && slots.length > 0 ? (
                    slots.slice(0, 4).map((s) => (
                      <div key={s.slotId} className={`rounded-md px-1.5 py-1 text-[10px] leading-tight ${s.locked ? `bg-amber-500/15 ${t.d ? 'text-amber-300' : 'text-amber-700'}` : `bg-emerald-500/15 ${t.d ? 'text-emerald-300' : 'text-emerald-700'}`}`}>
                        {new Date(s.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {s.profileName}
                      </div>
                    ))
                  ) : (
                    <div className={`text-center text-[10px] ${t.muted}`}>—</div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}