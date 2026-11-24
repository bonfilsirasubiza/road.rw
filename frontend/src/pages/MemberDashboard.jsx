import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, Bell, CalendarDays, Check, CheckCircle2, Compass, Heart, Loader2,
  MessageCircle, RefreshCw, Send, ShieldCheck, Sparkles, UserRound, Users, Wallet,
} from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { resolveMediaUrl } from '../config/images'
import { notificationTarget } from '../utils/notificationTarget'
import { normalizeMatch } from '../services/matchesApi'
import RevealOnScroll from '../components/motion/RevealOnScroll'
import FloatingHearts from '../components/motion/FloatingHearts'
import { PremiumPageHero, PremiumVisualCollage } from '../components/portal-premium/PremiumUI'
import HelloModal from '../components/discover/HelloModal'

/* =========================================================================
   HELPERS
   ========================================================================= */
const initials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const BADGE_LABEL = {
  WEALTH: 'Wealth', GENEROUS: 'Generous', GENTLEMAN: 'Gentleman', ROAD_MANAGER: 'Road Manager',
}

function stableAvatar(id) {
  const value = String(id ?? '')
  let hash = 0
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) >>> 0
  return `https://i.pravatar.cc/240?img=${(hash % 70) + 1}`
}

const greeting = () => {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

const relativeTime = (v) => {
  if (!v) return ''
  const t = new Date(v).getTime()
  if (!Number.isFinite(t)) return ''
  const s = Math.max(0, Math.floor((Date.now() - t) / 1000))
  if (s < 60) return 'Just now'
  const m = Math.floor(s / 60); if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60); if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24); if (d < 7) return `${d}d ago`
  return new Date(v).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

const STEP_ROUTES = {
  relationshipIntention: '/preferences', geographicPreference: '/profile',
  longDistancePreference: '/preferences', interests: '/preferences',
  lifestyle: '/preferences', languages: '/profile', otherPreferences: '/profile',
}

/* =========================================================================
   3D DESIGN SYSTEM
   ========================================================================= */
const CSS3D = `
.d3-root{min-height:100%;width:100%;position:relative;color:var(--px-ink);background:transparent;font-family:"Plus Jakarta Sans","DM Sans",ui-sans-serif,system-ui,sans-serif}
.d3-wrap{position:relative;z-index:1;max-width:none;width:100%;margin:0;padding:0 0 48px}
.d3-float{position:absolute;pointer-events:none;z-index:0;opacity:.22;
  animation:d3Float 9s ease-in-out infinite;filter:drop-shadow(0 8px 10px rgba(216,15,69,.18))}
@keyframes d3Float{0%,100%{transform:translate3d(0,0,0) rotate(var(--r,0deg))}50%{transform:translate3d(0,-14px,0) rotate(calc(var(--r,0deg) + 6deg))}}
.d3-twinkle{position:absolute;color:var(--px-red-deep);opacity:.18;pointer-events:none;z-index:0;animation:d3Twinkle 5s ease-in-out infinite}
@keyframes d3Twinkle{0%,100%{opacity:.12;transform:scale(.9)}50%{opacity:.35;transform:scale(1.08)}}
.d3-pill{display:inline-flex;align-items:center;gap:7px;padding:7px 15px;border-radius:999px;
  font-size:10px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--px-red-deep);
  background:var(--px-red-soft);border:1px solid var(--px-red-line)}
.d3-h1{margin-top:14px;font-family:"Playfair Display",Georgia,serif;font-size:clamp(28px,4vw,40px);font-weight:600;
  letter-spacing:-.03em;line-height:1.1;color:var(--px-ink)}
.d3-h1 em{font-style:italic;color:var(--px-red-deep)}
.d3-sub{margin-top:8px;max-width:640px;font-size:14px;color:var(--px-muted)}
.d3-refresh{display:inline-flex;align-items:center;gap:8px;padding:10px 18px;border-radius:999px;
  border:1px solid var(--px-line);cursor:pointer;font-size:12px;font-weight:800;color:var(--px-red-deep);
  background:#fff;box-shadow:var(--px-shadow-soft);transition:transform .22s var(--px-ease),box-shadow .22s var(--px-ease)}
.d3-refresh:hover{transform:translateY(-2px);box-shadow:var(--px-shadow-red)}
.d3-refresh:disabled{opacity:.6;cursor:not-allowed}
.d3-refresh .spin{animation:d3Spin 1s linear infinite}
@keyframes d3Spin{to{transform:rotate(360deg)}}

.d3-box{position:relative;border-radius:26px;background:rgba(255,255,255,.96);border:1px solid var(--px-line);
  box-shadow:var(--px-shadow-soft);transform-style:preserve-3d;transition:transform .38s var(--px-ease),box-shadow .38s var(--px-ease),border-color .38s}
.d3-box::before{content:"";position:absolute;inset:4px -3px -8px;border-radius:24px;z-index:-1;
  background:linear-gradient(180deg,rgba(216,15,69,.10),rgba(216,15,69,.03));box-shadow:0 24px 36px -24px rgba(216,15,69,.45)}
.d3-box::after{display:none}
.d3-box:hover{transform:perspective(1100px) translateY(-5px) rotateX(1.5deg);border-color:var(--px-red-line);
  box-shadow:0 34px 60px -42px rgba(17,17,17,.45)}
.d3-floor{display:none}
.d3-card-pad{padding:20px}
@media(min-width:640px){.d3-card-pad{padding:24px}}

.d3-stats{display:grid;gap:14px;grid-template-columns:repeat(2,minmax(0,1fr))}
@media(min-width:900px){.d3-stats{grid-template-columns:repeat(4,minmax(0,1fr))}}
.d3-stat{position:relative;display:flex;align-items:center;gap:12px;padding:18px 16px;border-radius:22px;
  text-decoration:none;color:inherit;background:rgba(255,255,255,.96);border:1px solid var(--px-line);
  box-shadow:var(--px-shadow-soft);transform-style:preserve-3d;transition:transform .32s var(--px-ease),border-color .32s,box-shadow .32s}
.d3-stat::before{display:none}
.d3-stat:hover{transform:perspective(900px) translateY(-5px) rotateX(2deg);border-color:var(--px-red-line);box-shadow:var(--px-shadow-red)}
.d3-stat-ico{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:14px;
  background:var(--px-red-soft);color:var(--px-red-deep);box-shadow:0 12px 20px -14px rgba(216,15,69,.7)}
.d3-stat-ico[data-tone="emerald"]{background:#eefaf4;color:#0f7a55}
.d3-stat-ico[data-tone="slate"]{background:var(--px-neutral);color:var(--px-ink)}
.d3-stat-val{font-family:"Playfair Display",Georgia,serif;font-size:26px;font-weight:600;line-height:1;color:var(--px-ink)}
.d3-stat-lbl{margin-top:6px;font-size:12px;font-weight:700;color:var(--px-muted);line-height:1.3}

.d3-sec-title{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px;transform:translateZ(14px)}
.d3-sec-title h2{display:flex;align-items:center;gap:8px;font-family:"Playfair Display",Georgia,serif;font-size:19px;font-weight:600;color:var(--px-ink)}
.d3-sec-title h2 svg{color:var(--px-red-deep)}
.d3-sec-link{display:inline-flex;align-items:center;gap:4px;padding:6px 12px;border-radius:999px;
  font-size:11.5px;font-weight:800;color:var(--px-red-deep);background:var(--px-red-soft);border:1px solid var(--px-red-line);
  text-decoration:none;transition:gap .2s,transform .2s var(--px-ease)}
.d3-sec-link:hover{gap:7px;transform:translateY(-2px)}

.d3-grid-people{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}
.d3-person{position:relative;padding:14px;border-radius:22px;background:rgba(255,255,255,.96);border:1px solid var(--px-line);
  box-shadow:var(--px-shadow-soft);transform-style:preserve-3d;transition:transform .4s var(--px-ease),box-shadow .4s,border-color .4s}
.d3-person::before{display:none}
.d3-person:hover{transform:perspective(1000px) translateY(-7px) rotateX(2deg) rotateY(-1.5deg);border-color:var(--px-red-line);
  box-shadow:0 34px 54px -40px rgba(17,17,17,.45),0 18px 34px -30px rgba(216,15,69,.45)}
.d3-photo-wrap{position:relative;display:block;border-radius:16px;overflow:hidden;aspect-ratio:1/1;
  background:linear-gradient(145deg,#fff,#fff1f5);transform:translateZ(22px);box-shadow:0 14px 24px -18px rgba(17,17,17,.45)}
.d3-photo-wrap img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .7s var(--px-ease)}
.d3-photo-wrap::after{display:none}
.d3-photo-placeholder{position:absolute;inset:0;display:grid;place-items:center;color:var(--px-red-deep);
  font-family:"Playfair Display",Georgia,serif;font-size:34px;font-weight:600}
.d3-person:hover .d3-photo-wrap img{transform:scale(1.07)}
.d3-photo-badge{position:absolute;top:8px;left:8px;z-index:2;display:inline-flex;align-items:center;gap:4px;
  padding:3px 9px;border-radius:999px;font-size:9.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;
  color:var(--px-red-deep);background:rgba(255,255,255,.94);border:1px solid var(--px-red-line);transform:translateZ(38px)}
.d3-photo-online{position:absolute;top:8px;right:8px;z-index:2;display:inline-flex;align-items:center;gap:4px;
  padding:3px 9px;border-radius:999px;font-size:9.5px;font-weight:800;color:#fff;background:rgba(17,17,17,.62);
  backdrop-filter:blur(6px);transform:translateZ(38px)}
.d3-photo-online .dot{width:6px;height:6px;border-radius:50%;background:#22c55e;animation:d3Ping 2s infinite}
@keyframes d3Ping{0%{box-shadow:0 0 0 0 rgba(34,197,94,.6)}100%{box-shadow:0 0 0 6px rgba(34,197,94,0)}}
.d3-person-body{padding-top:12px;transform:translateZ(28px)}
.d3-person-name{font-family:"Playfair Display",Georgia,serif;font-size:16px;font-weight:600;color:var(--px-ink);
  text-decoration:none;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.d3-person-name:hover{color:var(--px-red-deep)}
.d3-person-loc{display:flex;align-items:center;gap:4px;margin-top:3px;font-size:11px;color:var(--px-muted);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.d3-match-pill{display:inline-flex;align-items:center;gap:4px;margin-top:6px;padding:3px 9px;border-radius:999px;
  font-size:10.5px;font-weight:800;color:var(--px-red-deep);background:var(--px-red-soft);border:1px solid var(--px-red-line);transform:translateZ(6px)}
.d3-person-flags{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.d3-person-flag{display:inline-flex;align-items:center;gap:3px;padding:3px 7px;border-radius:999px;
  font-size:9px;font-weight:800;color:var(--px-red-deep);background:var(--px-red-soft);border:1px solid var(--px-red-line)}
.d3-person-state{display:inline-flex;align-items:center;gap:4px;margin-top:6px;padding:3px 8px;border-radius:999px;
  font-size:9.5px;font-weight:800;color:var(--px-muted);background:var(--px-neutral);border:1px solid var(--px-line)}
.d3-person-state[data-connected="1"]{color:#146b4a;background:#eaf8f1;border-color:#bbe6d1}
.d3-info-toggle{margin-top:6px;padding:4px 10px;border-radius:999px;border:1px solid var(--px-red-line);cursor:pointer;
  font-size:9.5px;font-weight:800;color:var(--px-red-deep);background:var(--px-red-soft)}
.d3-info-toggle:hover{border-color:var(--px-red)}
.d3-person-info{margin-top:6px;display:grid;gap:4px}
.d3-person-info-row{display:flex;gap:5px;font-size:10px;font-weight:600;line-height:1.4;color:var(--px-muted)}
.d3-person-info-row strong{color:var(--px-red-deep);font-weight:800}
.d3-hello{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:8px 14px;border-radius:999px;
  border:1px solid transparent;cursor:pointer;width:100%;margin-top:10px;font-size:11.5px;font-weight:800;color:#fff;
  background:linear-gradient(135deg,var(--px-red),var(--px-red-deep));box-shadow:0 12px 20px -14px rgba(216,15,69,.8);
  transition:transform .2s var(--px-ease),box-shadow .2s;transform:translateZ(10px)}
.d3-hello:hover:not(:disabled){transform:translateZ(10px) translateY(-2px);box-shadow:0 18px 26px -14px rgba(216,15,69,.85)}
.d3-hello:active:not(:disabled){transform:translateZ(10px) scale(.985)}
.d3-hello[data-sent="1"]{background:var(--px-red-soft);color:var(--px-red-deep);border-color:var(--px-red-line);box-shadow:none}
.d3-hello:disabled{opacity:.72;cursor:not-allowed}
.d3-hello .spin{animation:d3Spin 1s linear infinite}

.d3-notif{display:flex;align-items:flex-start;gap:12px;padding:14px 12px;border-radius:14px;
  transition:transform .2s,background .2s;text-decoration:none;color:inherit}
.d3-notif:hover{background:var(--px-red-soft);transform:translateX(3px)}
.d3-notif-ico{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;flex-shrink:0;
  background:var(--px-neutral);color:var(--px-muted);box-shadow:0 10px 16px -14px rgba(17,17,17,.4)}
.d3-notif-ico[data-read="0"]{background:var(--px-red-soft);color:var(--px-red-deep);box-shadow:0 12px 20px -14px rgba(216,15,69,.7);animation:d3Bell 3s ease-in-out infinite}
@keyframes d3Bell{0%,90%,100%{transform:rotate(0)}93%{transform:rotate(-9deg)}96%{transform:rotate(9deg)}}
.d3-unread-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--px-red);flex-shrink:0;
  box-shadow:0 0 0 3px rgba(216,15,69,.15);animation:d3Pulse 2s infinite}
@keyframes d3Pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.25)}}
.d3-track{position:relative;height:10px;border-radius:999px;background:var(--px-neutral);overflow:hidden}
.d3-fill{position:relative;height:100%;border-radius:999px;background:linear-gradient(135deg,var(--px-red),var(--px-red-deep));
  box-shadow:0 8px 16px -10px rgba(216,15,69,.8);transition:width .8s var(--px-ease)}
.d3-step{display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:14px;text-decoration:none;color:inherit;
  background:#fff;border:1px solid var(--px-line);box-shadow:var(--px-shadow-soft);transition:transform .2s,box-shadow .2s}
.d3-step:hover{transform:translateY(-2px);box-shadow:var(--px-shadow-red)}
.d3-step-num{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;flex-shrink:0;
  background:var(--px-red-soft);color:var(--px-red-deep);font-size:10px;font-weight:800}
.d3-qa{display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:14px;text-decoration:none;
  font-size:11.5px;font-weight:800;color:var(--px-ink);background:#fff;border:1px solid var(--px-line);
  box-shadow:var(--px-shadow-soft);transition:transform .2s,color .2s,box-shadow .2s}
.d3-qa:hover{transform:perspective(700px) translateY(-3px) rotateY(-2deg);color:var(--px-red-deep);box-shadow:var(--px-shadow-red)}
.d3-qa svg{color:var(--px-red-deep)}
.d3-conn{display:flex;align-items:center;gap:10px;padding:8px;border-radius:14px;text-decoration:none;color:inherit;
  background:#fff;border:1px solid var(--px-line);box-shadow:var(--px-shadow-soft);transition:transform .2s,box-shadow .2s}
.d3-conn:hover{transform:perspective(700px) translateY(-2px) rotateX(1.5deg);box-shadow:var(--px-shadow-red)}
.d3-skel{border-radius:inherit;background:linear-gradient(90deg,var(--px-neutral) 0,#fff 50%,var(--px-neutral) 100%);
  background-size:200% 100%;animation:d3Skel 1.4s infinite}
@keyframes d3Skel{0%{background-position:200% 0}100%{background-position:-200% 0}}
.d3-banner{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border-radius:18px;
  background:linear-gradient(125deg,#fff,var(--px-red-soft));border:1px solid var(--px-red-line);box-shadow:var(--px-shadow-soft)}
.d3-banner-info{display:flex;align-items:center;gap:12px}
.d3-banner-cta{padding:6px 12px;border-radius:999px;font-size:11.5px;font-weight:800;color:var(--px-red-deep);background:#fff;
  border:1px solid var(--px-red-line);text-decoration:none;transition:transform .18s,box-shadow .2s}
.d3-banner-cta:hover{transform:translateY(-2px);box-shadow:var(--px-shadow-red)}
.d3-layout{display:grid;gap:20px;grid-template-columns:minmax(0,1fr);align-items:start}
@media(min-width:1024px){.d3-layout{grid-template-columns:minmax(0,1.7fr) minmax(320px,1fr)}}
.d3-stack{display:grid;gap:20px;align-content:start}
.d3-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:24px 12px;text-align:center;
  border-radius:18px;background:var(--px-neutral);border:1px dashed var(--px-line)}
.d3-empty svg{color:var(--px-red-deep);opacity:.6}
.d3-empty h3{font-family:"Playfair Display",Georgia,serif;font-size:17px;font-weight:600;color:var(--px-ink)}
.d3-empty p{font-size:11.5px;color:var(--px-muted);line-height:1.5}
.d3-empty a{margin-top:6px;font-size:11.5px;font-weight:800;color:var(--px-red-deep);text-decoration:none;display:inline-flex;align-items:center;gap:3px}
.d3-empty a:hover{text-decoration:underline}
.d3-avatar-fallback{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;color:var(--px-red-deep);
  background:var(--px-red-soft);font-family:"Playfair Display",Georgia,serif;font-weight:600}
@media (prefers-reduced-motion:reduce){
  .d3-root *,.d3-float,.d3-twinkle{animation:none!important;transition:none!important}
  .d3-box:hover,.d3-stat:hover,.d3-person:hover,.d3-step:hover,.d3-qa:hover,.d3-conn:hover{transform:none!important}
}
`


/* =========================================================================
   COMPONENTS
   ========================================================================= */
function GlossHeart({ size = 28, style, className = '' }) {
  const id = useMemo(() => `d3gh${Math.random().toString(36).slice(2, 8)}`, [])
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} style={style} aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="35%" cy="28%" r="80%">
          <stop offset="0" stopColor="var(--px-red-soft)" />
          <stop offset=".45" stopColor="var(--px-red)" />
          <stop offset="1" stopColor="var(--px-red-deep)" />
        </radialGradient>
      </defs>
      <path d="M32 58C8 42 3 25 11 14 19 5 29 9 32 18 35 9 45 5 53 14 61 25 56 42 32 58Z" fill={`url(#${id})`} />
      <ellipse cx="21" cy="19" rx="7" ry="4" transform="rotate(-35 21 19)" fill="#fff" opacity=".55" />
    </svg>
  )
}

function Avatar({ id, name, src, size = 44 }) {
  const [step, setStep] = useState(0)
  const sources = src ? [resolveMediaUrl(src), stableAvatar(id)] : [stableAvatar(id)]
  const resolved = sources[step]
  useEffect(() => { setStep(0) }, [id, src])
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      width: size, height: size, borderRadius: '50%', overflow: 'hidden', flexShrink: 0,
      background: 'var(--px-red-soft)',
      boxShadow: '0 0 0 2px #fff,0 0 0 3px var(--px-red-line),0 8px 14px -8px rgba(216,15,69,.4)',
    }}>
      {resolved ? (
        <img
          src={resolved}
          alt={name || ''}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          onError={() => setStep((current) => current + 1)}
          loading="lazy"
        />
      ) : (
        <span className="d3-avatar-fallback" style={{ fontSize: Math.max(11, size / 3) }} aria-hidden="true">{initials(name)}</span>
      )}
    </span>
  )
}

function StatCard({ icon: Icon, label, value, to, tone = 'brand' }) {
  const body = (
    <>
      <span className="d3-stat-ico" data-tone={tone}>
        <Icon size={20} aria-hidden="true" />
      </span>
      <div style={{ minWidth: 0 }}>
        <p className="d3-stat-val" key={value}>{value}</p>
        <p className="d3-stat-lbl">{label}</p>
      </div>
    </>
  )
  return to ? <Link to={to} className="d3-stat px-cine-stat">{body}</Link> : <div className="d3-stat px-cine-stat">{body}</div>
}

function SectionTitle({ title, action, to, icon: Icon }) {
  return (
    <div className="d3-sec-title">
      <h2>{Icon && <Icon size={16} aria-hidden="true" />}{title}</h2>
      {action && to && (
        <Link to={to} className="d3-sec-link">
          {action} <ArrowRight size={11} aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}

function Box({ children, style, className = '', ...rest }) {
  return (
    <div className={`d3-box d3-card-pad px-cine-card px-cine-card--pad ${className}`} style={style} {...rest}>
      {children}
      <span className="d3-floor" aria-hidden="true" />
    </div>
  )
}

function Skeleton({ h = 16, w = '100%', br = 12 }) {
  return <div className="d3-skel" style={{ height: h, width: w, borderRadius: br }} />
}

function PersonCard({ person, sent, sending, onHello }) {
  const [step, setStep] = useState(0)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const sources = person.photoUrl
    ? [resolveMediaUrl(person.photoUrl), stableAvatar(person.id)]
    : [stableAvatar(person.id)]
  const photo = sources[step]
  const location = [person.city, person.country].filter(Boolean).join(', ') || 'Location private'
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

  useEffect(() => { setStep(0) }, [person.id, person.photoUrl])

  return (
    <article className="d3-person px-cine-card" data-px-reveal>
      <Link to={`/member/${person.id}`} className="d3-photo-wrap px-cine-media">
        {photo ? (
          <img
            src={photo}
            alt={person.name || 'Member'}
            loading="lazy"
            onError={() => setStep((current) => current + 1)}
          />
        ) : (
          <span className="d3-photo-placeholder" aria-hidden="true">{initials(person.name)}</span>
        )}
        {person.verified && <span className="d3-photo-badge px-cine-badge"><ShieldCheck size={9} aria-hidden="true" /> Verified</span>}
        {person.online && <span className="d3-photo-online"><span className="dot" /> Online</span>}
      </Link>
      <div className="d3-person-body">
        <Link to={`/member/${person.id}`} className="d3-person-name">
          {person.name}{person.age ? `, ${person.age}` : ''}
        </Link>
        <span className="d3-person-state" data-connected={connected ? 1 : 0}>
          {connected ? 'Connected' : sent ? 'Hello sent' : 'Not connected yet'}
        </span>
        <button
          type="button"
          className="d3-info-toggle"
          aria-expanded={detailsOpen}
          onClick={() => setDetailsOpen((open) => !open)}
        >
          {detailsOpen ? 'Hide details' : 'Member details'}
        </button>
        {detailsOpen && (
          <div className="d3-person-info">
            <p className="d3-person-info-row"><strong>Location</strong><span>{location}</span></p>
            {person.intention && (
              <p className="d3-person-info-row"><strong>Looking for</strong><span>{person.intention}</span></p>
            )}
            {interests.length > 0 && (
              <p className="d3-person-info-row"><strong>Interests</strong><span>{interests.slice(0, 3).join(', ')}</span></p>
            )}
            <p className="d3-person-info-row"><strong>Connection</strong><span>{connected ? 'Connected' : sent ? 'Hello sent' : 'Not connected yet'}</span></p>
          </div>
        )}
        {flags.length > 0 && (
          <div className="d3-person-flags" aria-label="Member badges">
            {flags.slice(0, 3).map((flag) => (
              <span key={flag.key} className="d3-person-flag"><Sparkles size={9} aria-hidden="true" /> {flag.label}</span>
            ))}
          </div>
        )}
        {person.compatibility > 0 && (
          <span className="d3-match-pill px-cine-badge">
            <Heart size={9} fill="#fff" stroke="none" aria-hidden="true" /> {person.compatibility}% match
          </span>
        )}
        <button
          type="button"
          className="d3-hello"
          data-sent={sent ? 1 : 0}
          disabled={sent || sending}
          onClick={() => onHello(person)}
          aria-label={`Say hello to ${person.name}`}
        >
          {sending ? <Loader2 size={12} className="spin" aria-hidden="true" /> : sent ? <Check size={12} aria-hidden="true" /> : <Send size={12} aria-hidden="true" />}
          {sent ? 'Hello sent' : 'Say hello'}
        </button>
      </div>
    </article>
  )
}

/* =========================================================================
   MAIN
   ========================================================================= */
export default function MemberDashboard() {
  const { user } = useAuth()
  const toast = useToast()
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [partial, setPartial] = useState(false)
  const [error, setError] = useState(false)
  const [summary, setSummary] = useState(null)
  const [score, setScore] = useState(null)
  const [suggestions, setSuggestions] = useState([])
  const [notifications, setNotifications] = useState([])
  const [unread, setUnread] = useState(0)
  const [connections, setConnections] = useState([])
  const [sentTo, setSentTo] = useState(() => new Set())
  const [sendingTo, setSendingTo] = useState(null)
  const [helloTarget, setHelloTarget] = useState(null)

  const displayName = user?.displayName || user?.username || 'there'

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true)
    setError(false)

    const results = await Promise.allSettled([
      api.get('/discover/summary'),
      api.get('/discover/profile-score'),
      api.get('/discover', { params: { page: 0, size: 6, minCompatibility: 40 } }),
      api.get('/notifications', { params: { page: 0, size: 5 } }),
      api.get('/notifications/unread-count'),
      api.get('/connection'),
    ])

    const [summaryRes, scoreRes, discoverRes, notificationsRes, unreadRes, connectionsRes] = results
    const failures = results.filter((r) => r.status === 'rejected').length

    if (summaryRes.status === 'fulfilled') setSummary(summaryRes.value.data || null)
    if (scoreRes.status === 'fulfilled') setScore(scoreRes.value.data || null)
    if (discoverRes.status === 'fulfilled') {
      const candidates = discoverRes.value.data?.candidates
      setSuggestions(Array.isArray(candidates)
        ? candidates
          .map((candidate) => ({
            ...normalizeMatch(candidate),
            intention: candidate.intention || '',
            roadManager: Boolean(candidate.roadManager),
            connected: Boolean(candidate.connected),
          }))
          .filter((person) => person.id)
        : [])
    }
    if (notificationsRes.status === 'fulfilled') setNotifications(notificationsRes.value.data?.items || [])
    if (unreadRes.status === 'fulfilled') setUnread(Number(unreadRes.value.data?.count) || 0)
    if (connectionsRes.status === 'fulfilled') {
      const list = connectionsRes.value.data?.connections
      setConnections(Array.isArray(list) ? list : [])
    }

    setPartial(failures > 0 && failures < results.length)
    setError(failures === results.length)
    setLoading(false)
    setRefreshing(false)
  }, [])

  useEffect(() => { load() }, [load])

  const categories = score?.categories || []
  const completedCategories = categories.filter((c) => c.complete).length
  const completionPct = categories.length
    ? Math.round((completedCategories / categories.length) * 100)
    : (user?.profileCompleted ? 100 : 0)
  const nextSteps = (score?.nextSteps || []).slice(0, 4)

  const notificationRows = useMemo(() => notifications.slice(0, 4), [notifications])
  const connectionRows = useMemo(() => connections.slice(0, 4), [connections])
  const suggestionRows = useMemo(() => suggestions.slice(0, 4), [suggestions])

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

  const stats = [
    { label: 'People matching you', value: summary?.newPeopleMatching ?? 0, icon: Users, to: '/discover', tone: 'brand' },
    { label: 'Hellos received', value: summary?.hellosReceived ?? 0, icon: Send, to: '/introduction', tone: 'rose' },
    { label: 'Active connections', value: summary?.connections ?? 0, icon: MessageCircle, to: '/connection', tone: 'emerald' },
    { label: 'Communities', value: summary?.communities ?? 0, icon: Compass, to: '/communities', tone: 'slate' },
  ]

  const floats = [
    { s: 36, top: '6%', left: '3%', d: 0, r: -10 },
    { s: 24, top: '22%', left: '46%', d: 1, r: 12 },
    { s: 30, top: '62%', left: '2%', d: 2, r: -6 },
    { s: 44, top: '48%', left: '92%', d: 0.6, r: 8 },
    { s: 22, top: '86%', left: '38%', d: 1.6, r: 0 },
  ]

  return (
    <div className="d3-root px-cine-page" style={{ fontFamily: '"Plus Jakarta Sans", "DM Sans", ui-sans-serif, system-ui, sans-serif' }}>
      <style>{CSS3D}</style>

      {floats.map((f, i) => (
        <GlossHeart key={i} size={f.s} className="d3-float" style={{ top: f.top, left: f.left, animationDelay: `${f.d}s`, '--r': `${f.r}deg` }} />
      ))}
      <Sparkles className="d3-twinkle" size={18} style={{ top: '14%', left: '36%' }} aria-hidden="true" />
      <Sparkles className="d3-twinkle" size={14} style={{ top: '66%', left: '48%', animationDelay: '1.4s' }} aria-hidden="true" />
      <Sparkles className="d3-twinkle" size={16} style={{ top: '30%', right: '22%', animationDelay: '2.2s' }} aria-hidden="true" />

      <FloatingHearts />

      <div className="d3-wrap">
        <PremiumPageHero
          eyebrow="Your space"
          title={<>{greeting()}, <em>{displayName}</em></>}
          description="Your connections, introductions and profile progress in one calm place. Every meaningful journey begins with showing up."
          visual={<PremiumVisualCollage variant="dashboard" images={['/assets/images/1516589178581-6cd7833ae3b2.jpg', '/assets/images/1529156069898-49953e39b3ac.jpg', '/assets/images/1522673607200-164d1b6ce486.jpg']} />}
          chips={[
            { label: 'Your community', icon: <Users size={13} />, accent: true },
            { label: 'Live updates', icon: <Bell size={13} /> },
          ]}
          actions={[
            {
              label: refreshing ? 'Refreshing…' : 'Refresh',
              onClick: () => load(true),
            },
            { label: 'Discover people', to: '/discover', primary: true },
          ]}
        />

        {partial && !error && (
          <div className="d3-banner px-cine-card" data-px-reveal role="status">
            <span className="d3-banner-info">
              <ShieldCheck size={16} style={{ color: '#b45309', flexShrink: 0 }} aria-hidden="true" />
              <span style={{ fontSize: 12.5, fontWeight: 700, color: '#78350f' }}>
                Some dashboard sections could not refresh. Everything else is live.
              </span>
            </span>
            <button type="button" onClick={() => load(true)} className="d3-banner-cta">Retry</button>
          </div>
        )}

        {error ? (
          <Box style={{ textAlign: 'center', marginTop: 20 }} data-px-reveal>
            <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>Your dashboard could not load</h3>
            <p style={{ marginTop: 6, fontSize: 12, color: '#64748b' }}>Check your connection and try again.</p>
            <button type="button" onClick={() => load()} className="d3-hello" style={{ marginTop: 16, width: 'auto' }}>
              <RefreshCw size={13} aria-hidden="true" /> Try again
            </button>
          </Box>
        ) : (
          <div className="px-cine-section" style={{ display: 'grid', gap: 20 }}>
            <div className="d3-stats px-cine-stat-strip" data-px-reveal>
              {loading
                ? [0, 1, 2, 3].map((i) => (
                    <div key={i} className="d3-stat px-cine-stat" style={{ height: 76 }}>
                      <Skeleton h={42} w={42} br={14} />
                      <div style={{ flex: 1, display: 'grid', gap: 6 }}>
                        <Skeleton h={20} w="55%" br={6} />
                        <Skeleton h={10} w="80%" br={4} />
                      </div>
                    </div>
                  ))
                : stats.map((stat) => <StatCard key={stat.label} {...stat} />)}
            </div>

            {!user?.profileCompleted && (
              <Box data-px-reveal style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="d3-stat-ico" data-tone="brand" style={{ width: 42, height: 42 }}>
                    <ShieldCheck size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <p style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a' }}>Finish your profile to appear in Discover</p>
                    <p style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>A complete profile unlocks better introductions.</p>
                  </div>
                </div>
                <Link to="/setup" className="d3-sec-link">Complete profile <ArrowRight size={11} /></Link>
              </Box>
            )}

            <div className="d3-layout px-cine-split">
              <RevealOnScroll staggerChildren={0.08}>
                <div className="d3-stack px-cine-section">
                  <Box data-px-reveal>
                    <SectionTitle title="People you might connect with" icon={Users} action="See all" to="/discover" />
                    {loading ? (
                      <div className="d3-grid-people px-cine-grid">
                        {[0, 1, 2, 3].map((i) => (
                          <div key={i} style={{ display: 'grid', gap: 8 }}>
                            <Skeleton h={170} br={16} />
                            <Skeleton h={14} w="80%" br={6} />
                            <Skeleton h={10} w="60%" br={4} />
                          </div>
                        ))}
                      </div>
                    ) : suggestionRows.length === 0 ? (
                      <div className="d3-empty px-cine-empty">
                        <Users size={26} aria-hidden="true" />
                        <h3>No suggestions right now</h3>
                        <p>Improve your profile strength below, then check Discover again.</p>
                        <Link to="/discover">Open Discover <ArrowRight size={11} /></Link>
                      </div>
                    ) : (
                      <div className="d3-grid-people px-cine-grid">
                        {suggestionRows.map((person) => (
                          <PersonCard
                            key={person.id}
                            person={person}
                            sent={sentTo.has(person.id)}
                            sending={sendingTo === person.id}
                            onHello={() => setHelloTarget(person)}
                          />
                        ))}
                      </div>
                    )}
                  </Box>

                  <Box data-px-reveal>
                    <SectionTitle title={unread > 0 ? `Notifications · ${unread} unread` : 'Notifications'} icon={Bell} action="View all" to="/notifications" />
                    {loading ? (
                      <div style={{ display: 'grid', gap: 8 }}>
                        {[0, 1, 2].map((i) => <Skeleton key={i} h={54} br={14} />)}
                      </div>
                    ) : notificationRows.length === 0 ? (
                      <div className="d3-empty px-cine-empty">
                        <Bell size={26} aria-hidden="true" />
                        <h3>You are all caught up</h3>
                        <p>New introductions and messages will show here.</p>
                      </div>
                    ) : (
                      <ul className="px-cine-list">
                        {notificationRows.map((n, idx) => (
                          <li key={n.id} style={{ borderTop: idx ? '1px solid rgba(226,232,240,.7)' : 'none' }}>
                            <Link to={notificationTarget(n) || '/notifications'} className="d3-notif">
                              <span className="d3-notif-ico" data-read={n.read ? 1 : 0}>
                                <Bell size={15} aria-hidden="true" />
                              </span>
                              <span style={{ minWidth: 0, flex: 1 }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <span style={{ fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: n.read ? 700 : 800, color: n.read ? '#334155' : '#0f172a' }}>
                                    {n.title}
                                  </span>
                                  {!n.read && <span className="d3-unread-dot" aria-label="Unread" />}
                                </span>
                                <span style={{ display: 'block', marginTop: 2, fontSize: 11.5, color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {n.message}
                                </span>
                              </span>
                              <span style={{ flexShrink: 0, fontSize: 10, fontWeight: 700, color: '#94a3b8' }}>
                                {relativeTime(n.createdAt)}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Box>
                </div>
              </RevealOnScroll>

              <div className="d3-stack px-cine-section">
                <Box data-px-reveal>
                  <SectionTitle title="Profile strength" icon={CheckCircle2} action="Edit" to="/profile" />
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700, color: '#475569' }}>
                    <span>{completedCategories} of {categories.length || 7} areas complete</span>
                    <span style={{ fontSize: 14, fontWeight: 800, color: '#0f172a' }}>{completionPct}%</span>
                  </div>
                  <div className="d3-track" style={{ marginTop: 8 }} role="progressbar" aria-valuenow={completionPct} aria-valuemin={0} aria-valuemax={100}>
                    <div className="d3-fill" style={{ width: `${completionPct}%` }} />
                  </div>
                  {nextSteps.length > 0 ? (
                    <ul style={{ display: 'grid', gap: 8, marginTop: 14 }} className="px-cine-list">
                      {nextSteps.map((step) => (
                        <li key={step.key}>
                          <Link to={STEP_ROUTES[step.key] || '/profile'} className="d3-step px-cine-list-item">
                            <span className="d3-step-num">{step.maximum}</span>
                            <span style={{ flex: 1, fontSize: 11.5, lineHeight: 1.5, color: '#475569' }}>{step.hint}</span>
                            <ArrowRight size={12} style={{ color: '#94a3b8', marginTop: 2, flexShrink: 0 }} aria-hidden="true" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p style={{ marginTop: 14, padding: '10px 12px', borderRadius: 12, background: 'linear-gradient(180deg,#ecfdf5,#d1fae5)', fontSize: 11.5, fontWeight: 700, color: '#065f46', boxShadow: '0 3px 0 #6ee7b7,0 8px 14px -8px rgba(5,150,105,.3),0 1px 0 #fff inset' }}>
                      Your profile is complete. Nice work.
                    </p>
                  )}
                </Box>

                <Box data-px-reveal>
                  <SectionTitle title="Your connections" icon={MessageCircle} action="Open" to="/connection" />
                  {loading ? (
                    <div style={{ display: 'grid', gap: 8 }}>
                      {[0, 1, 2].map((i) => <Skeleton key={i} h={48} br={14} />)}
                    </div>
                  ) : connectionRows.length === 0 ? (
                    <div className="d3-empty px-cine-empty">
                      <MessageCircle size={26} aria-hidden="true" />
                      <h3>No connections yet</h3>
                      <p>Send a hello from Discover to start one.</p>
                    </div>
                  ) : (
                    <ul style={{ display: 'grid', gap: 6 }} className="px-cine-list">
                      {connectionRows.map((connection) => {
                        const other = connection.otherUser || {}
                        const name = other.displayName || other.username || 'Member'
                        return (
                          <li key={connection.connectionId}>
                            <Link to={`/connection?connection=${connection.connectionId}`} className="d3-conn px-cine-list-item">
                              <Avatar id={other.id} name={name} src={other.profileImage} size={36} />
                              <span style={{ minWidth: 0, flex: 1 }}>
                                <span style={{ display: 'block', fontSize: 12.5, fontWeight: 800, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {name}
                                </span>
                                <span style={{ display: 'block', fontSize: 10.5, color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {other.city || other.country || 'Connected'} · {relativeTime(connection.createdAt)}
                                </span>
                              </span>
                              <MessageCircle size={14} style={{ color: '#94a3b8', flexShrink: 0 }} aria-hidden="true" />
                            </Link>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </Box>

                <Box data-px-reveal>
                  <SectionTitle title="Quick actions" icon={Sparkles} />
                  <div className="px-cine-grid px-cine-grid--tight" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8 }}>
                    {[
                      { to: '/discover', label: 'Find people', Icon: Compass },
                      { to: '/introduction', label: 'Introductions', Icon: Send },
                      { to: '/moments', label: 'Stories', Icon: Heart },
                      { to: '/bookings', label: 'Bookings', Icon: CalendarDays },
                      { to: '/wallets', label: 'Wallet', Icon: Wallet },
                      { to: '/profile', label: 'My profile', Icon: UserRound },
                    ].map(({ to, label, Icon }) => (
                      <Link key={to} to={to} className="d3-qa px-cine-list-item">
                        <Icon size={14} aria-hidden="true" /> {label}
                      </Link>
                    ))}
                  </div>
                </Box>
              </div>
            </div>
          </div>
        )}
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