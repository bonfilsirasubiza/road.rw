import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle, ArrowRight, BadgeCheck, Check, Compass, Heart, Loader2,
  MapPin, Search, Send, SlidersHorizontal, Sparkles, Users, X,
  ShieldCheck, Crown, CreditCard
} from 'lucide-react'
import api from '../api/client'
import { useToast } from '../context/ToastContext'
import { resolveMediaUrl } from '../config/images'
import { normalizeMatch } from '../services/matchesApi'
import RevealOnScroll from '../components/motion/RevealOnScroll'
import { PremiumPageHero, PremiumVisualCollage } from '../components/portal-premium/PremiumUI'
import HelloModal from '../components/discover/HelloModal'

const PAGE_SIZE = 6
const FILTERS = ['All', 'Verified', 'Top match']
const TOP_MATCH = 80

const DISCOVER_VISUALS = [
  '/assets/images/1517248135467-4c7edcad34c4.jpg',
  '/assets/images/1543269865-cbf427effbad.jpg',
  '/assets/images/1500534314209-a25ddb2bd429.jpg',
]

const initialsFor = (name = '') =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || '')
    .join('')
    .toUpperCase() || 'RO'

const BADGE_LABEL = {
  WEALTH: 'Wealth', GENEROUS: 'Generous', GENTLEMAN: 'Gentleman', ROAD_MANAGER: 'Road Manager',
}

function stableAvatar(id) {
  const value = String(id ?? '')
  let hash = 0
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) >>> 0
  return `https://i.pravatar.cc/240?img=${(hash % 70) + 1}`
}

/* =========================================================================
   3D DESIGN SYSTEM
   ========================================================================= */
const CSS3D = `
.d3-root{min-height:100%;width:100%;position:relative;color:var(--px-ink);background:transparent;font-family:"Plus Jakarta Sans","DM Sans",ui-sans-serif,system-ui,sans-serif}
.d3-wrap{position:relative;z-index:1;width:100%;padding:8px 0 48px}

.d3-header{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:22px}
.d3-pill{display:inline-flex;align-items:center;gap:7px;padding:7px 15px;border-radius:999px;
  font-size:10px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--px-red-deep);
  background:var(--px-red-soft);border:1px solid var(--px-red-line)}
.d3-h1{margin-top:14px;font-family:"Playfair Display",Georgia,serif;font-size:clamp(28px,4vw,40px);font-weight:600;
  letter-spacing:-.03em;line-height:1.1;color:var(--px-ink)}
.d3-sub{margin-top:8px;max-width:640px;font-size:14px;font-weight:500;color:var(--px-muted)}
.d3-refresh{display:inline-flex;align-items:center;gap:8px;padding:10px 18px;border-radius:999px;
  border:1px solid var(--px-line);cursor:pointer;font-size:12px;font-weight:800;color:var(--px-red-deep);
  background:#fff;box-shadow:var(--px-shadow-soft);transition:transform .22s var(--px-ease),box-shadow .22s var(--px-ease)}
.d3-refresh:hover{transform:translateY(-2px);box-shadow:var(--px-shadow-red)}
.d3-refresh .spin{animation:d3Spin 1s linear infinite}
@keyframes d3Spin{to{transform:rotate(360deg)}}

.d3-filter-box{position:relative;border-radius:24px;background:rgba(255,255,255,.92);padding:16px;margin-bottom:22px;
  border:1px solid var(--px-line);box-shadow:var(--px-shadow-soft);backdrop-filter:blur(12px)}
.d3-search-wrap{position:relative;flex:1;min-width:200px}
.d3-search-ico{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--px-muted)}
.d3-input{width:100%;height:42px;padding-left:38px;padding-right:12px;border-radius:12px;border:1px solid var(--px-line);
  background:#fdfbfb;font-size:13.5px;font-weight:600;color:var(--px-ink);outline:none;transition:all .2s}
.d3-input:focus{border-color:var(--px-red-line);background:#fff;box-shadow:0 0 0 3px rgba(216,15,69,.12)}
.d3-filter-chips{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.d3-chip{padding:8px 16px;border-radius:999px;font-size:12px;font-weight:800;cursor:pointer;
  border:1px solid var(--px-line);background:#fff;color:var(--px-muted);transition:all .2s var(--px-ease)}
.d3-chip[data-active="1"]{background:linear-gradient(135deg,var(--px-red),var(--px-red-deep));color:#fff;border-color:transparent;
  box-shadow:0 10px 20px -12px rgba(216,15,69,.7)}
.d3-chip:hover:not([data-active="1"]){border-color:var(--px-red-line);color:var(--px-red-deep)}

.d3-grid{display:grid;gap:20px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
.d3-person{position:relative;padding:14px;border-radius:24px;background:rgba(255,255,255,.96);
  border:1px solid var(--px-line);box-shadow:var(--px-shadow-soft);transform-style:preserve-3d;
  transition:transform .4s var(--px-ease),box-shadow .4s var(--px-ease),border-color .4s var(--px-ease)}
.d3-person:hover{transform:perspective(1100px) translateY(-7px) rotateX(2deg) rotateY(-1.5deg);
  border-color:var(--px-red-line);box-shadow:0 34px 60px -38px rgba(17,17,17,.5),0 20px 40px -30px rgba(216,15,69,.45)}
.d3-photo-wrap{position:relative;display:block;border-radius:18px;overflow:hidden;aspect-ratio:1/1;
  background:linear-gradient(145deg,#fff,#fff1f5);transform:translateZ(24px);box-shadow:0 14px 26px -20px rgba(17,17,17,.5)}
.d3-photo-wrap img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;
  transition:transform .7s var(--px-ease)}
.d3-photo-placeholder{position:absolute;inset:0;display:grid;place-items:center;color:var(--px-red-deep);
  font-family:"Playfair Display",Georgia,serif;font-size:48px;font-weight:600;letter-spacing:.02em}
.d3-person:hover .d3-photo-wrap img{transform:scale(1.07)}
.d3-photo-badge{position:absolute;top:10px;left:10px;z-index:2;display:inline-flex;align-items:center;gap:4px;
  padding:4px 10px;border-radius:999px;font-size:10px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;
  color:var(--px-red-deep);background:rgba(255,255,255,.94);box-shadow:0 6px 14px -8px rgba(17,17,17,.4);transform:translateZ(40px)}
.d3-photo-online{position:absolute;top:10px;right:10px;z-index:2;display:inline-flex;align-items:center;gap:4px;
  padding:4px 10px;border-radius:999px;font-size:10px;font-weight:800;color:#fff;
  background:rgba(17,17,17,.62);backdrop-filter:blur(6px);transform:translateZ(40px)}
.d3-photo-online .dot{width:6px;height:6px;border-radius:50%;background:#22c55e;animation:d3Ping 2s infinite}
@keyframes d3Ping{0%{box-shadow:0 0 0 0 rgba(34,197,94,.6)}100%{box-shadow:0 0 0 6px rgba(34,197,94,0)}}

.d3-person-body{padding-top:14px;transform:translateZ(30px)}
.d3-person-name{font-family:"Playfair Display",Georgia,serif;font-size:18px;font-weight:600;color:var(--px-ink);
  text-decoration:none;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-bottom:4px}
.d3-person-loc{display:flex;align-items:center;gap:4px;font-size:12px;font-weight:600;color:var(--px-muted);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-bottom:10px}
.d3-tags{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}
.d3-tag{padding:4px 10px;border-radius:999px;font-size:10.5px;font-weight:800;color:var(--px-muted);
  background:var(--px-neutral);border:1px solid var(--px-line)}
.d3-tag[data-accent="1"]{color:var(--px-red-deep);background:var(--px-red-soft);border-color:var(--px-red-line)}
.d3-flags{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 10px}
.d3-flag{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;font-size:9.5px;
  font-weight:800;letter-spacing:.02em;color:var(--px-red-deep);background:var(--px-red-soft);border:1px solid var(--px-red-line)}
.d3-state{display:inline-flex;align-items:center;gap:5px;margin-bottom:8px;padding:3px 9px;border-radius:999px;
  font-size:10px;font-weight:800;color:var(--px-muted);background:var(--px-neutral);border:1px solid var(--px-line)}
.d3-state[data-connected="1"]{color:#146b4a;background:#eaf8f1;border-color:#bbe6d1}
.d3-info{margin-bottom:10px;padding:8px 10px;border-radius:12px;background:var(--px-neutral);border:1px solid var(--px-line)}
.d3-info-label{display:block;font-size:9px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--px-red-deep)}
.d3-info-value{display:block;margin-top:3px;font-size:11.5px;font-weight:600;line-height:1.45;color:var(--px-muted)}
.d3-match-pill{display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;
  font-size:11px;font-weight:800;color:var(--px-red-deep);background:var(--px-red-soft);border:1px solid var(--px-red-line)}

.d3-btn-row{display:flex;gap:8px;margin-top:14px;transform:translateZ(10px)}
.d3-btn-hello{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:10px 16px;border-radius:999px;
  border:1px solid transparent;cursor:pointer;flex:1;font-size:12px;font-weight:800;color:#fff;
  background:linear-gradient(135deg,var(--px-red),var(--px-red-deep));box-shadow:0 12px 22px -14px rgba(216,15,69,.8);
  transition:transform .2s var(--px-ease),box-shadow .2s var(--px-ease)}
.d3-btn-hello:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 18px 28px -14px rgba(216,15,69,.85)}
.d3-btn-hello:active:not(:disabled){transform:translateY(0) scale(.985)}
.d3-btn-hello[data-sent="1"]{background:var(--px-red-soft);color:var(--px-red-deep);border-color:var(--px-red-line);box-shadow:none}
.d3-btn-hello:disabled{opacity:.78;cursor:not-allowed}

.d3-btn-pass{display:grid;place-items:center;width:42px;height:42px;border-radius:50%;border:1px solid var(--px-line);cursor:pointer;
  background:#fff;color:var(--px-muted);box-shadow:var(--px-shadow-soft);transition:transform .2s var(--px-ease),color .2s}
.d3-btn-pass:hover{transform:translateY(-2px);color:var(--px-red-deep)}
.d3-super-like{display:none}
.d3-premium{position:relative;overflow:hidden;border-radius:24px;padding:24px;margin-top:28px;
  border:1px solid var(--px-red-line);background:linear-gradient(125deg,#fff,#fff5f8);box-shadow:var(--px-shadow-soft)}
.d3-premium::before{content:"";position:absolute;top:-64px;right:-48px;width:170px;height:170px;border-radius:50%;
  background:radial-gradient(circle,rgba(216,15,69,.16),transparent 68%)}
.d3-premium h3{position:relative;display:flex;align-items:center;gap:8px;margin-bottom:8px;color:var(--px-ink);
  font-family:"Playfair Display",Georgia,serif;font-size:22px;font-weight:600}
.d3-premium h3 svg{color:var(--px-red-deep)}
.d3-premium p{position:relative;max-width:58ch;margin-bottom:16px;color:var(--px-muted);font-size:13px;line-height:1.6}
.d3-premium-btn{position:relative;display:inline-flex;align-items:center;gap:8px;padding:10px 20px;border-radius:999px;
  background:linear-gradient(135deg,var(--px-red),var(--px-red-deep));color:#fff;font-size:12px;font-weight:800;text-decoration:none;
  box-shadow:0 12px 22px -14px rgba(216,15,69,.8);transition:transform .2s var(--px-ease)}
.d3-premium-btn:hover{transform:translateY(-2px)}
.d3-load-more{display:flex;justify-content:center;margin-top:32px}
.d3-load-btn{display:inline-flex;align-items:center;gap:8px;padding:12px 24px;border-radius:999px;border:1px solid var(--px-line);
  cursor:pointer;font-size:13px;font-weight:800;color:var(--px-ink);background:#fff;box-shadow:var(--px-shadow-soft);
  transition:transform .2s var(--px-ease),border-color .2s}
.d3-load-btn:hover{transform:translateY(-2px);border-color:var(--px-red-line)}
`


function PersonCard({ person, sent, sending, onHello, onPass }) {
  const [photoStep, setPhotoStep] = useState(0)
  const sources = person.photoUrl
    ? [resolveMediaUrl(person.photoUrl), stableAvatar(person.id)]
    : [stableAvatar(person.id)]
  const photo = sources[photoStep]
  const location = [person.city, person.country].filter(Boolean).join(', ') || 'Location private'
  const pending = sent || person.interactionStatus === 'PENDING_SENT'
  const connected = person.interactionStatus === 'CONNECTED'
  const interests = person.sharedInterests?.length ? person.sharedInterests : person.interests || []
  const flags = [
    ...(person.verified ? [{ key: 'verified', label: 'Verified' }] : []),
    ...(person.roadManager ? [{ key: 'manager', label: 'Road Manager' }] : []),
    ...(person.badges || []).map((badge) => ({
      key: badge.code || badge.label,
      label: BADGE_LABEL[String(badge.code || badge.label || '').toUpperCase()] || badge.label,
    })),
  ].filter((flag) => flag.label)

  useEffect(() => { setPhotoStep(0) }, [person.id, person.photoUrl])

  return (
    <article className="d3-person px-cine-card">
      <Link to={`/member/${person.id}`} className="d3-photo-wrap px-cine-media" style={{ aspectRatio: '1 / 1' }}>
        {photo ? (
          <img
            src={photo}
            alt={person.name || 'Member'}
            loading="lazy"
            onError={() => setPhotoStep((step) => step + 1)}
          />
        ) : (
          <span className="d3-photo-placeholder" aria-hidden="true">{initialsFor(person.name)}</span>
        )}
        {person.verified && <span className="d3-photo-badge"><BadgeCheck size={10} aria-hidden="true" /> Verified</span>}
        {person.online && <span className="d3-photo-online"><span className="dot" /> Online</span>}
      </Link>

      <div className="d3-person-body">
        <Link to={`/member/${person.id}`} className="d3-person-name">
          {person.name}{person.age ? `, ${person.age}` : ''}
        </Link>
        <span className="d3-state" data-connected={connected ? 1 : 0}>
          {connected ? 'Connected' : pending ? 'Hello sent' : 'Not connected yet'}
        </span>
        <p className="d3-person-loc"><MapPin size={12} aria-hidden="true" /> {location}</p>

        {flags.length > 0 && (
          <div className="d3-flags" aria-label="Member badges">
            {flags.slice(0, 4).map((flag) => (
              <span key={flag.key} className="d3-flag"><Sparkles size={9} aria-hidden="true" /> {flag.label}</span>
            ))}
          </div>
        )}

        {person.intention && (
          <div className="d3-info">
            <span className="d3-info-label">Looking for</span>
            <span className="d3-info-value">{person.intention}</span>
          </div>
        )}

        {interests.length > 0 && (
          <div className="d3-tags">
            {interests.slice(0, 3).map((interest) => (
              <span key={interest} className="d3-tag" data-accent={1}>{interest}</span>
            ))}
          </div>
        )}

        {person.compatibility > 0 && (
          <div style={{ marginBottom: 12 }}>
            <span className="d3-match-pill">
              <Heart size={12} fill="currentColor" stroke="none" aria-hidden="true" /> {person.compatibility}% match
            </span>
          </div>
        )}

        <div className="d3-btn-row">
          <button
            type="button"
            className="d3-btn-hello"
            data-sent={pending ? 1 : 0}
            disabled={pending || sending}
            onClick={() => onHello(person)}
          >
            {sending ? <Loader2 size={14} className="spin" /> : pending ? <Check size={14} /> : <Send size={14} />}
            {connected ? 'Connected' : pending ? 'Hello sent' : 'Say hello'}
          </button>
          <button type="button" className="d3-btn-pass" onClick={() => onPass(person)} title="Pass" aria-label="Pass">
            <X size={18} />
          </button>
        </div>
      </div>
    </article>
  )
}

export default function DiscoverPeople() {
  const toast = useToast()
  const [people, setPeople] = useState([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [status, setStatus] = useState('loading')
  const [loadingMore, setLoadingMore] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [sentTo, setSentTo] = useState(() => new Set())
  const [sendingTo, setSendingTo] = useState(null)
  const [dismissed, setDismissed] = useState(() => new Set())
  const [helloTarget, setHelloTarget] = useState(null)

  const requestPage = useCallback(async (targetPage, append) => {
    const { data } = await api.get('/discover', {
      params: { page: targetPage, size: PAGE_SIZE },
    })
    const candidates = Array.isArray(data?.candidates) ? data.candidates : []
    const rows = candidates
      .map((candidate) => ({
        ...normalizeMatch(candidate),
        intention: candidate.intention || '',
        roadManager: Boolean(candidate.roadManager),
        connected: Boolean(candidate.connected),
      }))
      .filter((person) => person.id)
    setPeople((current) => {
      const merged = append ? [...current, ...rows] : rows
      const seen = new Set()
      return merged.filter((person) => {
        if (seen.has(person.id)) return false
        seen.add(person.id)
        return true
      })
    })
    setPage(Number(data?.page) || targetPage)
    setTotalPages(Number(data?.totalPages) || 1)
  }, [])

  const load = useCallback(async () => {
    setStatus('loading')
    setErrorMessage('')
    try {
      await requestPage(0, false)
      setStatus('ready')
    } catch (err) {
      setErrorMessage(err?.message || 'People could not load.')
      setStatus('error')
    }
  }, [requestPage])

  useEffect(() => { load() }, [load])

  const loadMore = async () => {
    if (loadingMore || page + 1 >= totalPages) return
    setLoadingMore(true)
    try {
      await requestPage(page + 1, true)
    } catch (err) {
      toast?.error(err?.message || 'Could not load more people.')
    } finally {
      setLoadingMore(false)
    }
  }

  const sendIntroduction = async (person) => {
    if (!person?.id || sendingTo) return
    setSendingTo(person.id)
    try {
      await api.post('/introductions', { recipientId: Number(person.id) })
      setSentTo((current) => new Set(current).add(person.id))
      toast?.success(`Introduction sent to ${person.name}.`)
    } catch (err) {
      toast?.error(err?.message || 'Could not send that introduction.')
      throw err
    } finally {
      setSendingTo(null)
    }
  }

  const pass = (person) => {
    setDismissed((current) => new Set(current).add(person.id))
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return people.filter((person) => {
      if (dismissed.has(person.id)) return false
      if (filter === 'Verified' && !person.verified) return false
      if (filter === 'Top match' && person.compatibility < TOP_MATCH) return false
      if (!q) return true
      return [person.name, person.city, person.country].filter(Boolean).join(' ').toLowerCase().includes(q)
    })
  }, [people, filter, query, dismissed])

  const hasMore = page + 1 < totalPages

  return (
    <div className="d3-root px-cine-page">
      <style>{CSS3D}</style>

      <div className="d3-wrap">
        <PremiumPageHero
          eyebrow="Discovery"
          title={<>People worth <em>meeting</em>.</>}
          description="Real members matched to your profile. Read what you share, then say hello — every connection starts with a small moment of courage."
          chips={[
            { label: 'Verified profiles', icon: <ShieldCheck size={13} />, accent: true },
            { label: 'Shared interests', icon: <Sparkles size={13} /> },
            { label: 'Near you', icon: <MapPin size={13} /> },
          ]}
          actions={[
            {
              label: status === 'loading' ? 'Refreshing…' : 'Refresh people',
              onClick: load,
            },
            { label: 'View matches', to: '/matches', primary: true },
          ]}
          visual={<PremiumVisualCollage images={DISCOVER_VISUALS} />}
        >
          <span className="px-cine-floating-mark" style={{ top: 22, right: 24 }} aria-hidden="true">
            <Compass size={18} />
          </span>
        </PremiumPageHero>

        <div className="d3-filter-box px-cine-card px-cine-card--pad" data-px-reveal>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <div className="d3-search-wrap">
              <Search size={16} className="d3-search-ico" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name or city"
                className="d3-input"
              />
            </div>
            <div className="d3-filter-chips px-cine-tabs">
              <SlidersHorizontal size={16} color="#94a3b8" style={{ marginRight: 4 }} />
              {FILTERS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFilter(option)}
                  className="d3-chip"
                  data-active={filter === option ? 1 : 0}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>

        {status === 'loading' && (
          <div className="d3-grid px-cine-grid px-cine-grid--tight" data-px-reveal>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="d3-person px-cine-card" style={{ height: 380, opacity: 0.6 }}>
                <div style={{ background: 'rgba(255,255,255,0.2)', width: '100%', height: 200, borderRadius: 16, marginBottom: 16 }} />
                <div style={{ background: 'rgba(255,255,255,0.3)', width: '60%', height: 20, borderRadius: 8, marginBottom: 8 }} />
                <div style={{ background: 'rgba(255,255,255,0.2)', width: '40%', height: 16, borderRadius: 8 }} />
              </div>
            ))}
          </div>
        )}

        {status === 'error' && (
          <div className="px-cine-empty" data-px-reveal>
            <AlertCircle size={32} className="text-[#d80f45]" />
            <h3>People could not load</h3>
            <p>{errorMessage || 'Check your connection and try again.'}</p>
            <button className="d3-btn-hello" onClick={load} style={{ width: 'auto', margin: '16px auto 0' }}>Try again</button>
          </div>
        )}

        {status === 'ready' && people.length === 0 && (
          <div className="px-cine-empty" data-px-reveal>
            <Users size={32} className="text-[#d80f45]" />
            <h3>No one to show yet</h3>
            <p>New members join often. Strengthening your profile helps you match.</p>
            <button className="d3-btn-hello" onClick={load} style={{ width: 'auto', margin: '16px auto 0' }}>Check again</button>
          </div>
        )}

        {status === 'ready' && people.length > 0 && visible.length === 0 && (
          <div className="px-cine-empty" data-px-reveal>
            <Compass size={32} className="text-[#d80f45]" />
            <h3>No one matches these filters</h3>
            <p>Try clearing the search or choosing a different filter.</p>
            <button className="d3-btn-hello" onClick={() => { setFilter('All'); setQuery('') }} style={{ width: 'auto', margin: '16px auto 0' }}>Clear filters</button>
          </div>
        )}

        {status === 'ready' && visible.length > 0 && (
          <>
            <div className="px-cine-head">
              <p className="px-cine-copy">
                Showing {visible.length} of {people.length} people
              </p>
              <Link to="/dashboard" className="px-cine-badge inline-flex items-center gap-1">
                Back to dashboard <ArrowRight size={12} />
              </Link>
            </div>

            <RevealOnScroll staggerChildren={0.08}>
              <div className="d3-grid px-cine-grid px-cine-grid--wide" data-px-reveal>
                {visible.map((person) => (
                  <PersonCard
                    key={person.id}
                    person={person}
                    sent={sentTo.has(person.id)}
                    sending={sendingTo === person.id}
                    onHello={() => setHelloTarget(person)}
                    onPass={() => pass(person)}
                  />
                ))}
              </div>
            </RevealOnScroll>

            {hasMore && (
              <div className="d3-load-more">
                <button className="d3-load-btn" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore ? <Loader2 size={16} className="spin" /> : <Users size={16} />}
                  Load more people
                </button>
              </div>
            )}
          </>
        )}

        {/* Premium Subscription Card */}
        <div className="d3-premium px-cine-card px-cine-card--pad" data-px-reveal>
          <h3><Crown size={22} /> Upgrade to Premium</h3>
          <p className="px-cine-copy">Get unlimited likes, see who liked you, and boost your profile to the top.</p>
          <Link to="/subscription" className="d3-premium-btn">
            <CreditCard size={14} /> Subscribe Now
          </Link>
        </div>

        <p className="px-cine-copy" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
          <AlertCircle size={14} /> Introductions are rate-limited by your plan. Passed profiles can reappear later.
        </p>

      </div>

      {helloTarget && (
        <HelloModal
          candidate={helloTarget}
          onClose={() => setHelloTarget(null)}
          onPaid={sendIntroduction}
        />
      )}
    </div>
  )
}