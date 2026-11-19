import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, MapPin, Users, CalendarDays, Building2, ChevronDown, Check, Plus, Bookmark, BookmarkCheck, Sparkles } from 'lucide-react'
import api from '../api/client'
import { hubRows, countryChips, filterHubs, ALL_COUNTRIES, HUB_PAGE_SIZE } from '../utils/hubData'
import { getImage, AVATAR_FALLBACK } from '../config/images'
import { joinHub, leaveHub } from '../api/hubs'
import { useToast } from '../context/ToastContext'

const SAVED_HUBS_KEY = 'roadnet_saved_hubs'
const money = (v) => Number(v || 0).toLocaleString('en-US')

function readSavedHubs() {
  try { const raw = JSON.parse(localStorage.getItem(SAVED_HUBS_KEY) || '[]'); return new Set(Array.isArray(raw) ? raw.filter(Boolean) : []) } catch { return new Set() }
}
function writeSavedHubs(set) { try { localStorage.setItem(SAVED_HUBS_KEY, JSON.stringify([...set])); return true } catch { return false } }

function HubCard({ hub, joined, saved, onJoin, onToggleSave, onExplore }) {
  const cover = getImage(hub.name || 'city', { w: 900, h: 506 })
  return (
    <article className="px-cine-card flex flex-col">
      <div className="px-cine-media">
        <img src={cover.src} srcSet={cover.srcset} alt={`Cover of ${hub.name}`} loading="lazy" className="absolute inset-0" onError={(e) => { e.currentTarget.src = cover.fallbackSrc || AVATAR_FALLBACK }} />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" aria-hidden="true" />
        {hub.country && <span className="px-cine-badge absolute left-3 top-3 shadow-sm backdrop-blur"><MapPin className="h-3 w-3" aria-hidden="true" />{hub.country}</span>}
        {hub.badge && <span className="px-cine-badge absolute right-3 top-3 shadow-sm backdrop-blur">{hub.badge}</span>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="px-cine-title text-lg">ROAD {hub.name}</h3>
        {hub.tagline && <p className="px-cine-copy mt-2 line-clamp-2">{hub.tagline}</p>}
        <div className="px-cine-stat-strip mt-4 border-y border-slate-100 py-3">
          {[
            { label: 'People', value: hub.counts.people, Icon: Users },
            { label: 'Events', value: hub.counts.events, Icon: CalendarDays },
            { label: 'Businesses', value: hub.counts.businesses, Icon: Building2 },
          ].map((m) => (
            <div className="px-cine-stat px-2 py-1 text-center" key={m.label}>
              <strong>{money(m.value)}</strong>
              <span><m.Icon className="mx-auto mb-1 h-3 w-3" aria-hidden="true" />{m.label}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700"><Sparkles className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />{money(hub.rewardPoints)} pts</span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => onToggleSave(hub.name)} aria-label={saved ? `Unsave ${hub.name}` : `Save ${hub.name}`} className={`rounded-full border p-2 transition ${saved ? 'border-[#F6C4D1] bg-[#FCE8ED] text-[#D61C38]' : 'border-slate-200 bg-white text-slate-400 hover:text-slate-600'}`}>
              {saved ? <BookmarkCheck className="h-4 w-4" aria-hidden="true" /> : <Bookmark className="h-4 w-4" aria-hidden="true" />}
            </button>
            <button type="button" onClick={() => onJoin(hub.name)} aria-pressed={joined} className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${joined ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' : 'bg-gradient-to-r from-[#E0123F] to-[#B8002F] text-white hover:from-[#D61C38] hover:to-[#9E0027]'}`}>
              {joined ? <><Check className="h-3.5 w-3.5" aria-hidden="true" />Joined</> : <><Plus className="h-3.5 w-3.5" aria-hidden="true" />Join Hub</>}
            </button>
          </div>
        </div>
        <button type="button" onClick={() => onExplore(hub)} className="mt-4 w-full rounded-full bg-gradient-to-r from-[#E0123F] to-[#B8002F] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-[#D61C38] hover:to-[#9E0027] active:scale-95">Explore City Hub</button>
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
    <div className="px-cine-page">
      <section className="px-cine-section px-cine-card px-cine-card--pad" data-px-reveal>
        <div className="px-cine-split">
          <div>
            <span className="px-cine-badge inline-flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> City Hubs
            </span>
            <h1 className="px-cine-title mt-3">ROAD <span className="italic text-[#D61C38]">City Hubs</span></h1>
            <p className="px-cine-copy">
              Explore geographic city networks with local people, events, businesses, and rewards in each ROAD city.
            </p>
          </div>
          <div className="relative min-h-[190px] overflow-hidden rounded-[26px]" aria-hidden="true">
            <img src="/assets/images/1500534314209-a25ddb2bd429.jpg" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-tr from-[#1c1516]/70 via-[#1c1516]/10 to-transparent" />
            <img src="/assets/images/1488646953014-85cb44e25828.jpg" alt="" loading="lazy" className="absolute -bottom-8 right-[-8%] h-[78%] w-[58%] rotate-6 rounded-[34px] object-cover shadow-2xl ring-[6px] ring-white/80" />
            <span className="px-cine-floating-mark" style={{ bottom: 14, left: 14 }}><Building2 className="h-5 w-5" /></span>
          </div>
        </div>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-card px-cine-card--pad">
          <div className="px-cine-head">
            <label className="relative block w-full sm:w-80">
              <span className="sr-only">Search cities</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setVisible(HUB_PAGE_SIZE) }} placeholder="Search cities..." aria-label="Search cities" className="w-full rounded-full border border-slate-200 bg-white py-2 pl-10 pr-4 text-xs text-slate-800 shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20" />
            </label>
            <div className="px-cine-tabs">
              {[{ label: ALL_COUNTRIES, count: hubs.length }, ...chips].map(({ label, count }) => (
                <button key={label} type="button" onClick={() => { setCountry(label); setVisible(HUB_PAGE_SIZE) }}>
                  <span>{label}</span><span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${country === label ? 'bg-white/20' : 'bg-slate-100 text-slate-500'}`}>{count}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="px-cine-section" data-px-reveal>
        {loading ? <div className="px-cine-card px-cine-card--pad py-20 text-center text-sm text-slate-500">Loading city hubs...</div> : filtered.length === 0 ? (
          <div className="px-cine-empty">
            <Search className="h-7 w-7 text-slate-300" aria-hidden="true" />
            <h3>No city hubs match</h3>
            <p>Try another city name or country.</p>
          </div>
        ) : (
          <>
            <div className="px-cine-grid px-cine-grid--wide">
              {filtered.slice(0, visible).map((hub) => (
                <HubCard key={hub.name} hub={hub} joined={!!joined[hub.name]} saved={savedHubs.has(hub.name)} onJoin={toggleJoin} onToggleSave={toggleSaved} onExplore={(h) => navigate(`/city-hubs/${encodeURIComponent(String(h.name).toLowerCase().replace(/\s+/g, '-'))}`)} />
              ))}
            </div>
            {visible < filtered.length && (
              <div className="px-cine-tabs mt-2 justify-center pb-2">
                <button type="button" onClick={() => setVisible((v) => v + HUB_PAGE_SIZE)}><span>Show More City Hubs</span><ChevronDown className="h-3.5 w-3.5" aria-hidden="true" /></button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}
