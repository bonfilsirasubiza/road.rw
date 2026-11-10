import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, MapPin, Users, CalendarDays, Building2, ChevronDown, Check, Plus, Bookmark, BookmarkCheck, Sparkles } from 'lucide-react'
import api from '../api/client'
import { hubCounts, hubRows, countryChips, filterHubs, visibleSlice, ALL_COUNTRIES, HUB_PAGE_SIZE } from '../utils/hubData'
import { getImage, AVATAR_FALLBACK } from '../config/images'
import { joinHub, leaveHub } from '../api/hubs'
import { useToast } from '../context/ToastContext'

const SAVED_HUBS_KEY = 'roadnet_saved_hubs'
const money = (v) => Number(v || 0).toLocaleString('en-US')

function readSavedHubs() {
  try { const raw = JSON.parse(localStorage.getItem(SAVED_HUBS_KEY) || '[]'); return new Set(Array.isArray(raw) ? raw.filter(Boolean) : []) } catch { return new Set() }
}
function writeSavedHubs(set) { try { localStorage.setItem(SAVED_HUBS_KEY, JSON.stringify([...set])) } catch {} }

function HubCard({ hub, joined, saved, onJoin, onToggleSave, onExplore }) {
  const cover = getImage(hub.name || 'city', { w: 900, h: 506 })
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:shadow-md">
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
        <img src={cover.src} srcSet={cover.srcset} alt={`Cover of ${hub.name}`} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 hover:scale-105" onError={(e) => { e.currentTarget.src = cover.fallbackSrc || AVATAR_FALLBACK }} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
        {hub.country && <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-md"><MapPin className="h-3 w-3 text-rose-400" />{hub.country}</span>}
        {hub.badge && <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-rose-700 shadow-sm">{hub.badge}</span>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-extrabold tracking-tight text-slate-900">ROAD {hub.name}</h3>
        {hub.tagline && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">{hub.tagline}</p>}
        <div className="mt-4 grid grid-cols-3 gap-2 border-y border-slate-100 py-3 text-center">
          {[
            { label: 'People', value: hub.counts.people, Icon: Users },
            { label: 'Events', value: hub.counts.events, Icon: CalendarDays },
            { label: 'Businesses', value: hub.counts.businesses, Icon: Building2 },
          ].map((m) => (
            <div key={m.label}>
              <div className="text-sm font-bold text-slate-900">{money(m.value)}</div>
              <div className="mt-0.5 flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400"><m.Icon className="h-3 w-3" />{m.label}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700"><Sparkles className="h-3.5 w-3.5 text-amber-500" />{money(hub.rewardPoints)} pts</span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => onToggleSave(hub.name)} aria-label={saved ? `Unsave ${hub.name}` : `Save ${hub.name}`} className={`rounded-full border p-2 transition ${saved ? 'border-rose-200 bg-rose-50 text-rose-600' : 'border-slate-200 bg-white text-slate-400 hover:text-slate-600'}`}>
              {saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
            </button>
            <button type="button" onClick={() => onJoin(hub.name)} aria-pressed={joined} className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${joined ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' : 'bg-rose-600 text-white hover:bg-rose-700'}`}>
              {joined ? <><Check className="h-3.5 w-3.5" />Joined</> : <><Plus className="h-3.5 w-3.5" />Join Hub</>}
            </button>
          </div>
        </div>
        <button type="button" onClick={() => onExplore(hub)} className="mt-4 w-full rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700">Explore City Hub</button>
      </div>
    </article>
  )
}

export default function Hubs() {
  const toast = useToast()
  const navigate = useNavigate()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [country, setCountry] = useState(ALL_COUNTRIES)
  const [visible, setVisible] = useState(HUB_PAGE_SIZE)
  const [joined, setJoined] = useState({})
  const [savedHubs, setSavedHubs] = useState(readSavedHubs)

  useEffect(() => {
    let active = true
    api.get('/cities/hubs').then((res) => { if (active) setRows(res.data || []) }).catch(() => {}).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    const next = {}
    for (const r of rows) next[r.name || r.city] = Boolean(r.joined)
    setJoined(next)
  }, [rows])

  const hubs = useMemo(() => hubRows(rows), [rows])
  const chips = useMemo(() => countryChips(hubs), [hubs])
  const filtered = useMemo(() => filterHubs(hubs, { query, country }), [hubs, query, country])

  const toggleSaved = useCallback((name) => {
    setSavedHubs((prev) => { const next = new Set(prev); if (next.has(name)) next.delete(name); else next.add(name); writeSavedHubs(next); return next })
  }, [])

  const toggleJoin = useCallback(async (name) => {
    if (!name) return
    const wasJoined = !!joined[name]
    setJoined((prev) => ({ ...prev, [name]: !wasJoined }))
    setRows((prev) => prev.map((r) => ((r.name || r.city) === name ? { ...r, joined: !wasJoined, people: Math.max(0, (Number(r.people) || 0) + (wasJoined ? -1 : 1)) } : r)))
    try { if (wasJoined) await leaveHub(name); else await joinHub(name); toast.success(wasJoined ? `You left ROAD ${name}` : `You joined ROAD ${name}`) }
    catch (err) { setJoined((prev) => ({ ...prev, [name]: wasJoined })); toast.error(err?.response?.data?.message || 'Could not update hub membership.') }
  }, [joined, toast])

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-slate-50/50 p-0 text-slate-800">
      <div className="no-scrollbar flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto w-full max-w-6xl space-y-6">
          <header className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm sm:p-6">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">ROAD City Hubs</h1>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">Explore geographic city networks with local people, events, businesses, and rewards in each ROAD city.</p>
          </header>

          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <label className="relative w-full md:w-80">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setVisible(HUB_PAGE_SIZE) }} placeholder="Search cities..." aria-label="Search cities" className="w-full rounded-full border border-slate-200 bg-white py-2 pl-10 pr-4 text-xs shadow-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20" />
            </label>
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-0.5">
              {[{ label: ALL_COUNTRIES, count: hubs.length }, ...chips].map(({ label, count }) => (
                <button key={label} type="button" onClick={() => { setCountry(label); setVisible(HUB_PAGE_SIZE) }} className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${country === label ? 'bg-rose-600 text-white' : 'border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-100/80'}`}>
                  <span>{label}</span><span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${country === label ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>{count}</span>
                </button>
              ))}
            </div>
          </div>

          {loading ? <div className="py-20 text-center text-sm text-slate-500">Loading city hubs...</div> : filtered.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center"><p className="text-sm font-semibold text-slate-700">No city hubs match</p><p className="mt-1 text-xs text-slate-500">Try another city name or country.</p></div>
          ) : (
            <>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filtered.slice(0, visible).map((hub) => (
                  <HubCard key={hub.name} hub={hub} joined={!!joined[hub.name]} saved={savedHubs.has(hub.name)} onJoin={toggleJoin} onToggleSave={toggleSaved} onExplore={(h) => navigate(`/city-hubs/${encodeURIComponent(String(h.name).toLowerCase().replace(/\s+/g, '-'))}`)} />
                ))}
              </div>
              {visible < filtered.length && (
                <div className="flex justify-center pb-2 pt-1">
                  <button type="button" onClick={() => setVisible((v) => v + HUB_PAGE_SIZE)} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-2.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"><span>Show More City Hubs</span><ChevronDown className="h-3.5 w-3.5 text-slate-500" /></button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
