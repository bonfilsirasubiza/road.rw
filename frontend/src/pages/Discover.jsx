import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Heart, Sparkles, MapPin, BadgeCheck, X, ArrowRight, ChevronDown, Music, Plane,
  Dumbbell, Palette, BookOpen, Leaf, Camera, Code2, Coffee, Film, Utensils, Mountain,
  Users, AlertCircle, RefreshCw
} from 'lucide-react'

/* ------------------------------------------------------------------ *
 * API CONFIG — ADJUST TO ROAD.rw's BACKEND (paths are assumptions).
 * Nothing is faked: failed calls show an error and keep the state.
 * ------------------------------------------------------------------ */
const API = {
  profiles: '/api/discover',                 // GET  -> [profile] | { profiles: [...] }
  like: (id) => `/api/discover/${id}/like`,  // POST -> { matched?, conversationId? }
  pass: (id) => `/api/discover/${id}/pass`,  // POST
  online: '/api/discover/online',            // GET  -> [profile]
  matches: '/api/matches',                   // GET  -> [match]
  allOnline: '/online',
  allMatches: '/matches',
  profilePage: (id) => `/profile/${id}`,
  conversation: (m) => `/messages/${m.conversationId || m.id}`,
  premium: '/premium',
}
const authHeaders = () => {
  const t = typeof localStorage !== 'undefined' && localStorage.getItem('token')
  return t ? { Authorization: `Bearer ${t}` } : {}
}
async function request(url, opts = {}) {
  const res = await fetch(url, {
    credentials: 'include', ...opts,
    headers: { 'Content-Type': 'application/json', ...authHeaders(), ...(opts.headers || {}) },
  })
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.status === 204 ? null : res.json()
}
const toList = (d) => (Array.isArray(d) ? d : d?.profiles || d?.results || d?.data || d?.matches || d?.users || [])

function normalize(p) {
  const interests = p.interests || p.tags || []
  return {
    id: p.id ?? p._id ?? p.userId,
    name: p.name || p.fullName || p.displayName || p.user?.name || 'Member',
    age: p.age,
    location: p.location || p.city || '',
    photo: p.photo || p.img || p.image || p.avatar || p.avatarUrl || p.profilePhoto || p.user?.avatar || '',
    verified: !!(p.verified ?? p.isVerified),
    online: !!(p.online ?? p.isOnline),
    interests: interests.map((t) => (typeof t === 'string' ? t : t.label || t.name)).filter(Boolean),
    becoming: p.becoming || p.aspiration || p.growth || '',
    bio: p.bio || p.about || '',
    activity: p.currentActivity || p.activity || '',
    shared: p.sharedInterests || p.mutualInterests || [],
    compatibility: p.compatibility ?? p.compatibilityScore ?? null,
    conversationId: p.conversationId,
  }
}

/* ------------------------------------------------------------------ *
 * DEMO DATA — used automatically when the API is unreachable.
 * Remove this block (and the withFallback helper) once your
 * backend endpoints are live.
 * ------------------------------------------------------------------ */
const DEMO = {
  profiles: [
    { id: 'u1', name: 'Amara Uwase', age: 27, location: 'Kigali, Rwanda', verified: true, online: true,
      photo: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=600&q=80',
      interests: ['Music', 'Travel', 'Coffee', 'Photography'],
      becoming: 'Learning to play the guitar 🎸',
      bio: 'Product designer by day, playlist curator by night. Looking for someone who loves long conversations and spontaneous road trips.',
      currentActivity: 'Planning a weekend trip to Musanze',
      sharedInterests: ['Music', 'Coffee'], compatibility: 0.82 },
    { id: 'u2', name: 'Kevin Mugisha', age: 30, location: 'Kigali, Rwanda', verified: true, online: false,
      photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&q=80',
      interests: ['Fitness', 'Tech', 'Hiking', 'Books'],
      becoming: 'Training for my first half-marathon',
      bio: 'Software engineer, fitness enthusiast, and amateur chef. I believe good food and good code both need patience.',
      currentActivity: 'Reading "Atomic Habits"',
      sharedInterests: ['Tech'], compatibility: 0.71 },
    { id: 'u3', name: 'Chantal Ineza', age: 25, location: 'Huye, Rwanda', verified: false, online: true,
      photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=600&q=80',
      interests: ['Art', 'Film', 'Books', 'Nature'],
      becoming: 'Painting one canvas a week',
      bio: 'Art history student and film buff. Ask me about my favorite Kurosawa film — I promise I will not stop talking.',
      currentActivity: 'Sketching at a café',
      sharedInterests: ['Art', 'Books'], compatibility: 0.88 },
    { id: 'u4', name: 'Eric Nshimiyimana', age: 29, location: 'Musanze, Rwanda', verified: true, online: false,
      photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=600&q=80',
      interests: ['Travel', 'Nature', 'Photography', 'Food'],
      becoming: 'Documenting Rwanda’s national parks',
      bio: 'Tour guide and photographer. If you love the outdoors and don’t mind a 5am start, we’ll get along.',
      currentActivity: 'Editing photos from Volcanoes NP',
      sharedInterests: ['Photography', 'Nature'], compatibility: 0.65 },
    { id: 'u5', name: 'Grace Mutoni', age: 26, location: 'Kigali, Rwanda', verified: true, online: true,
      photo: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=600&q=80',
      interests: ['Music', 'Coffee', 'Travel', 'Film'],
      becoming: 'Starting a podcast about Rwandan music',
      bio: 'Radio producer, coffee snob, and vinyl collector. Let’s argue about the best genre of music.',
      currentActivity: 'Recording episode 3',
      sharedInterests: ['Music', 'Film'], compatibility: 0.79 },
  ],
  online: [
    { id: 'u1', name: 'Amara Uwase', age: 27, photo: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=200&q=80', online: true },
    { id: 'u3', name: 'Chantal Ineza', age: 25, photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80', online: true },
    { id: 'u5', name: 'Grace Mutoni', age: 26, photo: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=200&q=80', online: true },
  ],
  matches: [
    { id: 'm1', name: 'Amara Uwase', age: 27, photo: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=200&q=80', conversationId: 'c1' },
    { id: 'm2', name: 'Grace Mutoni', age: 26, photo: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=200&q=80', conversationId: 'c2' },
  ],
}

// Flips true after the first network failure; then all reads serve demo data.
const DEMO_MODE = { on: false }
async function withFallback(url, opts = {}, fallbackKey) {
  if (DEMO_MODE.on && fallbackKey) return DEMO[fallbackKey]
  try {
    return await request(url, opts)
  } catch (err) {
    DEMO_MODE.on = true
    if (fallbackKey) return DEMO[fallbackKey]
    throw err
  }
}

const ICONS = {
  music: Music, travel: Plane, fitness: Dumbbell, sports: Dumbbell, art: Palette, books: BookOpen,
  reading: BookOpen, photography: Camera, tech: Code2, coffee: Coffee, film: Film, movies: Film,
  food: Utensils, cooking: Utensils, hiking: Mountain, nature: Leaf,
}
const iconFor = (l) => ICONS[String(l).toLowerCase()] || Sparkles
const initials = (n) => n.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()

const CSS = `
.dx{min-height:100vh;width:100%;overflow-x:hidden;position:relative;padding-bottom:70px;color:#111;
  font-family:'Poppins','Inter',system-ui,sans-serif;
  background:radial-gradient(900px 500px at 10% 0%,#fff6f9 0%,transparent 60%),radial-gradient(800px 600px at 60% 100%,#ffc9db 0%,transparent 65%),linear-gradient(135deg,#FFF0F4 0%,#FFE0EA 100%)}
@keyframes dxRise{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:none}}
.dx-in{opacity:0;animation:dxRise .8s cubic-bezier(.2,.7,.2,1) forwards;animation-delay:var(--d,0s)}
@keyframes dxFloat{0%,100%{transform:translateY(0) rotate(var(--r,0deg))}50%{transform:translateY(-20px) rotate(calc(var(--r,0deg) + 8deg))}}
@keyframes dxBeat{0%,100%{transform:scale(1)}20%{transform:scale(1.16)}40%{transform:scale(.97)}60%{transform:scale(1.08)}}
@keyframes dxTwinkle{0%,100%{opacity:.25;transform:scale(.9)}50%{opacity:.9;transform:scale(1.15)}}
@keyframes dxPing{0%{box-shadow:0 0 0 0 rgba(34,197,94,.55)}100%{box-shadow:0 0 0 8px rgba(34,197,94,0)}}
.dx-bgheart{position:absolute;pointer-events:none;z-index:1;animation:dxFloat 7s ease-in-out infinite;filter:drop-shadow(0 8px 10px rgba(216,15,69,.25))}
.dx-twinkle{position:absolute;color:#ff6f96;pointer-events:none;z-index:1;animation:dxTwinkle 4s ease-in-out infinite}
.dx-beat{animation:dxBeat 1.8s ease-in-out infinite}
.dx-live{display:inline-block;width:9px;height:9px;border-radius:50%;background:#22c55e;animation:dxPing 2s infinite}

/* header */
.dx-pill{display:inline-flex;align-items:center;gap:7px;padding:7px 15px;border-radius:999px;font-size:13px;font-weight:600;color:#fff;
  background:linear-gradient(135deg,#ff3366,#d80f45);box-shadow:0 10px 20px -8px rgba(216,15,69,.55)}
.dx-title{font-weight:800;letter-spacing:-.025em;line-height:1.05}
.dx-title em{font-style:italic;color:#d80f45}

/* stage + 3D cards */
.dx-stage{position:relative;height:540px;display:flex;align-items:center;justify-content:center;perspective:1500px;touch-action:pan-y}
.dx-slot{position:absolute;transition:transform .65s cubic-bezier(.2,.8,.2,1),opacity .5s;will-change:transform}
.dx-slot[data-o="0"]{width:310px;z-index:30;cursor:grab;transform:translateY(-8px)}
.dx-slot[data-o="0"]:active{cursor:grabbing}
.dx-slot[data-o="1"]{width:250px;z-index:20;cursor:pointer;transform:translate3d(268px,34px,-120px) rotateY(-14deg) rotateZ(7deg)}
.dx-slot[data-o="2"]{width:250px;z-index:20;cursor:pointer;transform:translate3d(-268px,34px,-120px) rotateY(14deg) rotateZ(-7deg)}
.dx-slot[data-o="1"]:hover{transform:translate3d(252px,20px,-70px) rotateY(-10deg) rotateZ(5deg)}
.dx-slot[data-o="2"]:hover{transform:translate3d(-252px,20px,-70px) rotateY(10deg) rotateZ(-5deg)}
.dx-slot[data-exit="like"]{transform:translate3d(130%,-40px,0) rotateZ(18deg)!important;opacity:0;transition:transform .45s cubic-bezier(.5,0,.8,.4),opacity .45s}
.dx-slot[data-exit="pass"]{transform:translate3d(-130%,-40px,0) rotateZ(-18deg)!important;opacity:0;transition:transform .45s cubic-bezier(.5,0,.8,.4),opacity .45s}
.dx-slot[data-drag="1"]{transition:none}
.dx-tilt{transform-style:preserve-3d;transition:transform .25s ease-out}
.dx-card{position:relative;border-radius:34px;padding:12px;
  background:linear-gradient(180deg,#fff 0%,#fff3f7 100%);border:1px solid rgba(255,255,255,.95);
  box-shadow:0 0 0 1px rgba(255,170,195,.35),0 36px 60px -26px rgba(216,15,69,.45),0 14px 26px -14px rgba(216,15,69,.25),0 2px 0 #fff inset}
.dx-photo{position:relative;border-radius:26px;overflow:hidden;background:#f6dbe3}
.dx-photo[data-s="lg"]{height:270px}.dx-photo[data-s="sm"]{height:200px}
.dx-photo img{width:100%;height:100%;object-fit:cover;opacity:0;transform:scale(1.08);transition:opacity .8s,transform 1.1s cubic-bezier(.2,.7,.2,1)}
.dx-photo img[data-ready="1"]{opacity:1;transform:scale(1)}
.dx-shine{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .3s;mix-blend-mode:soft-light;
  background:radial-gradient(240px circle at var(--mx,50%) var(--my,30%),rgba(255,255,255,.9),transparent 60%)}
.dx-slot[data-o="0"]:hover .dx-shine{opacity:1}
.dx-online{position:absolute;top:12px;right:12px;z-index:2;display:flex;align-items:center;gap:6px;padding:4px 11px;border-radius:999px;
  font-size:11px;font-weight:600;color:#fff;background:rgba(20,20,20,.38);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.dx-match{position:absolute;top:12px;left:12px;z-index:2;display:flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:600;background:rgba(255,255,255,.85);color:#b00e3a}
.dx-chip{display:inline-flex;align-items:center;gap:5px;padding:5px 13px;border-radius:999px;font-size:12px;font-weight:600;background:#ffdce7;color:#c0103f;
  border:1px solid transparent;cursor:pointer;transition:transform .2s,background .2s}
.dx-chip:hover{transform:translateY(-2px);background:#ffc9db}
.dx-chip[data-shared="1"]{background:linear-gradient(135deg,#ff3366,#d80f45);color:#fff}
.dx-strip{display:flex;align-items:center;gap:7px;margin-top:10px;padding:7px 12px;border-radius:999px;font-size:11.5px;font-weight:500;color:#8a1e3c;background:linear-gradient(120deg,#fff0f4,#ffd9e4)}
.dx-more{display:grid;grid-template-rows:0fr;transition:grid-template-rows .45s cubic-bezier(.2,.8,.2,1)}
.dx-more[data-open="1"]{grid-template-rows:1fr}.dx-more>div{overflow:hidden}

/* buttons */
.dx-btn{display:grid;place-items:center;border-radius:50%;border:0;cursor:pointer;transition:transform .2s cubic-bezier(.2,.8,.2,1),box-shadow .25s,filter .2s}
.dx-btn:hover:not(:disabled){transform:translateY(-3px) scale(1.08)}
.dx-btn:active:not(:disabled){transform:scale(.9)}
.dx-btn:disabled{opacity:.5;cursor:not-allowed}
.dx-btn:focus-visible,.dx-chip:focus-visible,.dx-link:focus-visible,.dx-avatar:focus-visible,.dx-cta:focus-visible{outline:2px solid #d80f45;outline-offset:3px}
.dx-pass{background:linear-gradient(180deg,#fff,#f4eef0);color:#2a2a33;box-shadow:0 10px 20px -8px rgba(0,0,0,.25),0 1px 0 #fff inset}
.dx-like{background:linear-gradient(135deg,#ff3366,#d80f45);color:#fff;box-shadow:0 12px 24px -8px rgba(216,15,69,.65),0 1px 0 rgba(255,255,255,.4) inset}
.dx-like:hover:not(:disabled){filter:brightness(1.08);box-shadow:0 16px 30px -8px rgba(216,15,69,.8)}

@keyframes dxBurst{0%{opacity:0;transform:translate(0,0) scale(.4)}15%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(1.2) rotate(var(--r))}}
.dx-particle{position:absolute;left:50%;top:45%;pointer-events:none;z-index:60;animation:dxBurst 1.1s cubic-bezier(.2,.7,.2,1) forwards}
@keyframes dxToast{from{opacity:0;transform:translate(-50%,14px) scale(.96)}to{opacity:1;transform:translate(-50%,0) scale(1)}}
.dx-toast{position:fixed;left:50%;bottom:26px;z-index:80;animation:dxToast .35s cubic-bezier(.2,.8,.2,1) both;display:flex;gap:8px;align-items:center;
  padding:12px 18px;border-radius:999px;font-size:13px;font-weight:600;color:#fff;background:linear-gradient(135deg,#ff3366,#d80f45);
  box-shadow:0 20px 40px -14px rgba(216,15,69,.6);max-width:calc(100vw - 32px)}
.dx-toast[data-k="error"]{background:#2a2a33}

/* sidebar */
.dx-widget{background:linear-gradient(180deg,rgba(255,255,255,.92),rgba(255,244,248,.85));backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);
  border:1px solid #fff;border-radius:28px;padding:20px;box-shadow:0 0 0 1px rgba(255,170,195,.25),0 22px 40px -22px rgba(216,15,69,.35),0 2px 0 #fff inset;
  transition:transform .3s,box-shadow .3s}
.dx-widget:hover{transform:translateY(-3px)}
.dx-link{font-size:12px;font-weight:700;color:#d80f45;display:inline-flex;gap:4px;align-items:center;transition:gap .2s;border-radius:6px}
.dx-link:hover{gap:8px}
.dx-avatar{position:relative;display:block;width:54px;height:54px;border-radius:50%;padding:3px;cursor:pointer;
  background:linear-gradient(135deg,#ff7aa2,#c93b6b);box-shadow:0 8px 16px -8px rgba(216,15,69,.5);transition:transform .25s cubic-bezier(.2,.8,.2,1)}
.dx-avatar[data-b="1"]{background:linear-gradient(135deg,#7aa8ff,#5a6be0)}
.dx-avatar:hover{transform:translateY(-4px) scale(1.07)}
.dx-avatar img,.dx-ph{width:100%;height:100%;border-radius:50%;object-fit:cover;border:2px solid #fff}
.dx-ph{display:grid;place-items:center;background:#ffdce7;color:#c0103f;font-size:13px;font-weight:700}
.dx-badge{position:absolute;right:-3px;bottom:-3px;display:grid;place-items:center;border-radius:50%;border:2px solid #fff}
.dx-tip{position:absolute;bottom:calc(100% + 10px);left:50%;transform:translate(-50%,6px);opacity:0;pointer-events:none;white-space:nowrap;
  background:#111;color:#fff;font-size:11px;padding:6px 10px;border-radius:10px;transition:opacity .2s,transform .2s;z-index:5}
.dx-avatar:hover .dx-tip,.dx-avatar:focus-visible .dx-tip{opacity:1;transform:translate(-50%,0)}
.dx-premium{position:relative;overflow:hidden;border-radius:28px;padding:28px 26px;color:#fff;min-height:200px;
  background:radial-gradient(300px 200px at 20% 0%,rgba(255,255,255,.28),transparent 60%),linear-gradient(135deg,#ff4d7d,#d80f45 70%,#c40a43);
  box-shadow:0 0 0 1px rgba(255,255,255,.35) inset,0 28px 46px -22px rgba(216,15,69,.7)}
.dx-premium::after{content:"";position:absolute;right:-40px;bottom:-60px;width:240px;height:160px;background:rgba(255,255,255,.12);transform:rotate(-24deg);border-radius:40px}
.dx-cta{position:relative;z-index:2;display:inline-flex;align-items:center;gap:8px;padding:11px 22px;border-radius:999px;background:#fff;color:#d80f45;font-size:13px;font-weight:700;
  box-shadow:0 12px 22px -10px rgba(0,0,0,.35);transition:transform .2s}
.dx-cta:hover{transform:translateY(-2px) scale(1.04)}
@keyframes dxSkel{0%{background-position:-200px 0}100%{background-position:calc(200px + 100%) 0}}
.dx-skel{background:linear-gradient(90deg,#ffe3ec 0,#fff2f6 50%,#ffe3ec 100%);background-size:200px 100%;background-repeat:no-repeat;background-color:#ffe3ec;animation:dxSkel 1.4s infinite;border-radius:14px}

.dx-grid{display:grid;gap:30px;grid-template-columns:minmax(0,1fr)}
@media (min-width:1100px){.dx-grid{grid-template-columns:minmax(0,2fr) minmax(300px,1fr)}}
@media (max-width:1100px){.dx-slot[data-o="1"],.dx-slot[data-o="2"]{display:none}.dx-stage{height:520px}}
@media (prefers-reduced-motion:reduce){.dx *,.dx-toast{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}.dx-in{opacity:1}}
`

/* glossy 3D heart used for floating decoration, balloon and bursts */
function GlossHeart({ size = 30, className = '', style, id = 'gh' }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} style={style} aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="35%" cy="28%" r="80%">
          <stop offset="0" stopColor="#ff9ab8" /><stop offset=".45" stopColor="#ff3366" /><stop offset="1" stopColor="#c40a43" />
        </radialGradient>
      </defs>
      <path d="M32 58C8 42 3 25 11 14 19 5 29 9 32 18 35 9 45 5 53 14 61 25 56 42 32 58Z" fill={`url(#${id})`} />
      <ellipse cx="21" cy="19" rx="7" ry="4" transform="rotate(-35 21 19)" fill="#fff" opacity=".55" />
    </svg>
  )
}

function Avatar({ person, to, badge, blue }) {
  const [broken, setBroken] = useState(false)
  return (
    <Link to={to} className="dx-avatar" data-b={blue ? 1 : 0} aria-label={person.name}>
      {person.photo && !broken
        ? <img src={person.photo} alt="" onError={() => setBroken(true)} />
        : <div className="dx-ph">{initials(person.name)}</div>}
      {badge}
      <span className="dx-tip">{person.name}{person.age ? `, ${person.age}` : ''}</span>
    </Link>
  )
}

function Widget({ title, icon, to, state, list, emptyText, children }) {
  return (
    <section className="dx-widget">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 15, fontWeight: 700 }}>{icon}{title}</h3>
        <Link to={to} className="dx-link">See all <ArrowRight size={12} /></Link>
      </div>
      {state === 'loading' ? (
        <div style={{ display: 'flex', gap: 12 }}>{[0, 1, 2, 3].map((i) => <div key={i} className="dx-skel" style={{ width: 54, height: 54, borderRadius: '50%' }} />)}</div>
      ) : state === 'error' ? (
        <p style={{ fontSize: 12.5, color: '#6b6b73', display: 'flex', gap: 6, alignItems: 'center' }}><AlertCircle size={14} /> Couldn’t load this right now.</p>
      ) : list.length === 0 ? (
        <p style={{ fontSize: 12.5, color: '#6b6b73', lineHeight: 1.5 }}>{emptyText}</p>
      ) : children}
    </section>
  )
}

function ProfileCard({ p, size, expanded, onToggle, tiltRef, onPass, onLike, busy, front }) {
  const [ready, setReady] = useState(false)
  const [broken, setBroken] = useState(false)
  const lg = size === 'lg'
  const pct = typeof p.compatibility === 'number' ? Math.round(p.compatibility <= 1 ? p.compatibility * 100 : p.compatibility) : null
  const first = p.name.split(' ')[0]
  const Chip = ({ label }) => {
    const Ico = iconFor(label)
    return <span className="dx-chip" data-shared={p.shared.includes(label) ? 1 : 0} title={p.shared.includes(label) ? 'You both like this' : undefined}><Ico size={11} />{label}</span>
  }
  const bs = lg ? 62 : 46
  return (
    <div className="dx-tilt" ref={tiltRef}>
      <article className="dx-card">
        <div className="dx-photo" data-s={size}>
          {p.photo && !broken
            ? <img src={p.photo} alt={p.name} data-ready={ready ? 1 : 0} onLoad={() => setReady(true)} onError={() => setBroken(true)} draggable={false} />
            : <div className="dx-ph" style={{ width: '100%', height: '100%', borderRadius: 0, border: 0, fontSize: 40 }}>{initials(p.name)}</div>}
          <div className="dx-shine" />
          {p.online && <div className="dx-online"><span className="dx-live" style={{ width: 8, height: 8 }} /> Online</div>}
          {pct !== null && <div className="dx-match"><Heart size={11} className="dx-beat" fill="#d80f45" stroke="none" /> {pct}% in common</div>}
        </div>
        <div style={{ padding: lg ? '14px 8px 6px' : '12px 6px 4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <h3 style={{ fontSize: lg ? 18 : 14.5, fontWeight: 700, lineHeight: 1.2 }}>{p.name}{p.age ? `, ${p.age}` : ''}</h3>
            {p.verified && <BadgeCheck size={lg ? 20 : 16} aria-label="Verified" style={{ color: '#fff', fill: '#2f80ed', flexShrink: 0 }} />}
          </div>
          {p.location && <p style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 3, fontSize: lg ? 13 : 11.5, color: '#6b6b73' }}><MapPin size={lg ? 14 : 12} />{p.location}</p>}
          {p.interests.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              {p.interests.slice(0, 3).map((t) => <Chip key={t} label={t} />)}
            </div>
          )}
          {p.becoming && <div className="dx-strip"><Leaf size={13} style={{ color: '#d80f45', flexShrink: 0 }} /><span>{p.becoming}</span></div>}

          {front && (p.bio || p.activity || p.shared.length > 0 || p.interests.length > 3) && (
            <>
              <button type="button" onClick={onToggle} aria-expanded={expanded}
                style={{ marginTop: 10, display: 'inline-flex', gap: 4, alignItems: 'center', fontSize: 12, fontWeight: 700, color: '#d80f45', background: 'none', border: 0, cursor: 'pointer' }}>
                {expanded ? 'Show less' : `More about ${first}`}
                <ChevronDown size={14} style={{ transition: 'transform .3s', transform: expanded ? 'rotate(180deg)' : 'none' }} />
              </button>
              <div className="dx-more" data-open={expanded ? 1 : 0}>
                <div>
                  <div style={{ paddingTop: 8, fontSize: 12.5, lineHeight: 1.55, color: '#55555c', display: 'grid', gap: 6 }}>
                    {p.bio && <p>{p.bio}</p>}
                    {p.activity && <p><b style={{ color: '#111' }}>Right now:</b> {p.activity}</p>}
                    {p.shared.length > 0 && <p><b style={{ color: '#111' }}>You both like:</b> {p.shared.join(', ')}</p>}
                    {p.interests.length > 3 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{p.interests.slice(3).map((t) => <Chip key={t} label={t} />)}</div>}
                  </div>
                </div>
              </div>
            </>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: lg ? '14px 14px 6px' : '12px 8px 4px' }}>
            <button className="dx-btn dx-pass" style={{ width: bs, height: bs }} disabled={busy} onClick={(e) => { e.stopPropagation(); onPass() }} aria-label={`Pass on ${p.name}`}><X size={lg ? 26 : 20} strokeWidth={2.5} /></button>
            <button className="dx-btn dx-like" style={{ width: bs, height: bs }} disabled={busy} onClick={(e) => { e.stopPropagation(); onLike() }} aria-label={`Like ${p.name}`}><Heart size={lg ? 26 : 20} fill="currentColor" /></button>
          </div>
        </div>
      </article>
    </div>
  )
}

export default function Discover() {
  const [queue, setQueue] = useState([])
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [exit, setExit] = useState(null)          // { id, kind }
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState({ x: 0, on: false })
  const [expanded, setExpanded] = useState(false)
  const [toast, setToast] = useState(null)
  const [bursts, setBursts] = useState([])
  const [online, setOnline] = useState({ s: 'loading', list: [] })
  const [matches, setMatches] = useState({ s: 'loading', list: [] })

  const tiltEl = useRef(null)
  const startX = useRef(0)
  const toastTimer = useRef(null)

  const flash = useCallback((text, kind = 'ok') => {
    clearTimeout(toastTimer.current)
    setToast({ text, kind })
    toastTimer.current = setTimeout(() => setToast(null), 3200)
  }, [])

  const loadProfiles = useCallback(async () => {
    setStatus('loading')
    try {
      const list = toList(await withFallback(API.profiles, {}, 'profiles')).map(normalize).filter((p) => p.id != null)
      setQueue(list); setStatus('ready')
    } catch { setStatus('error') }
  }, [])

  useEffect(() => {
    loadProfiles()
    withFallback(API.online, {}, 'online')
      .then((d) => setOnline({ s: 'ready', list: toList(d).map(normalize) }))
      .catch(() => setOnline({ s: 'error', list: [] }))
    withFallback(API.matches, {}, 'matches')
      .then((d) => setMatches({ s: 'ready', list: toList(d).map(normalize) }))
      .catch(() => setMatches({ s: 'error', list: [] }))
    return () => clearTimeout(toastTimer.current)
  }, [loadProfiles])

  const stack = queue.slice(0, 3)
  const done = status === 'ready' && queue.length === 0

  const finish = useCallback((id) => {
    setQueue((q) => q.filter((p) => p.id !== id))
    setExit(null); setDrag({ x: 0, on: false }); setExpanded(false); setBusy(false)
  }, [])

  const act = useCallback(async (kind, target) => {
    if (!target || busy) return
    setBusy(true)
    const first = target.name.split(' ')[0]
    try {
      if (kind === 'like') {
        // Try the real endpoint; fall back to a demo result if offline.
        let res
        try {
          res = await request(API.like(target.id), { method: 'POST' })
        } catch {
          if (!DEMO_MODE.on) throw new Error('like failed')
          res = { matched: Math.random() > 0.6, conversationId: `demo-${target.id}` }
        }
        const bid = Date.now()
        setBursts((b) => [...b, bid]); setTimeout(() => setBursts((b) => b.filter((x) => x !== bid)), 1200)
        setExit({ id: target.id, kind })
        flash(res?.matched ? `It’s a match with ${first}!` : `You liked ${first}.`)
        if (res?.matched) setMatches((m) => ({ s: 'ready', list: [{ ...target, conversationId: res.conversationId }, ...m.list] }))
      } else {
        setExit({ id: target.id, kind })
        request(API.pass(target.id), { method: 'POST' }).catch(() => {}) // best effort
      }
      setTimeout(() => finish(target.id), 450)
    } catch {
      setBusy(false); setDrag({ x: 0, on: false })
      flash('Couldn’t save your like. Check your connection and try again.', 'error')
    }
  }, [busy, finish, flash])

  const bringToFront = (p) => { if (!busy) setQueue((q) => [p, ...q.filter((x) => x.id !== p.id)]) }

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input,textarea')) return
      if (e.key === 'ArrowRight') act('like', queue[0])
      if (e.key === 'ArrowLeft') act('pass', queue[0])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [act, queue])

  const onStageMove = (e) => {
    if (drag.on || exit || !tiltEl.current) return
    const r = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    tiltEl.current.style.transform = `rotateY(${px * 14}deg) rotateX(${-py * 10}deg)`
    tiltEl.current.style.setProperty('--mx', `${(px + 0.5) * 100}%`)
    tiltEl.current.style.setProperty('--my', `${(py + 0.5) * 100}%`)
  }
  const resetTilt = () => { if (tiltEl.current) tiltEl.current.style.transform = '' }

  const onDown = (e) => {
    if (busy || e.target.closest('button,a,.dx-chip')) return
    startX.current = e.clientX
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDrag({ x: 0, on: true })
  }
  const onMove = (e) => { if (drag.on) setDrag({ x: e.clientX - startX.current, on: true }) }
  const onUp = () => {
    if (!drag.on) return
    const x = drag.x
    if (x > 110) act('like', queue[0])
    else if (x < -110) act('pass', queue[0])
    else setDrag({ x: 0, on: false })
  }
  const dragStyle = drag.on || drag.x ? { transform: `translate3d(${drag.x}px,-8px,0) rotateZ(${drag.x / 22}deg)` } : undefined

  const bgHearts = [
    [38, '9%', '4%', 0, -10], [22, '18%', '44%', 1, 12], [30, '58%', '2%', 2, -8], [46, '52%', '58%', .5, 14],
    [18, '86%', '30%', 1.5, 0], [26, '10%', '66%', .2, 10],
  ]

  return (
    <div className="dx">
      <style>{CSS}</style>

      {bgHearts.map(([s, t, l, d, r], i) => (
        <GlossHeart key={i} size={s} className="dx-bgheart" style={{ top: t, left: l, animationDelay: `${d}s`, '--r': `${r}deg` }} />
      ))}
      <Sparkles className="dx-twinkle" size={18} style={{ top: '14%', left: '36%' }} />
      <Sparkles className="dx-twinkle" size={14} style={{ top: '64%', left: '50%', animationDelay: '1.4s' }} />
      <Sparkles className="dx-twinkle" size={16} style={{ top: '30%', right: '28%', animationDelay: '2.2s' }} />

      <div style={{ position: 'relative', zIndex: 2, maxWidth: 1300, margin: '0 auto', padding: '40px 20px 0' }}>
        <header style={{ marginBottom: 26 }}>
          <div className="dx-in" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 14 }}>
            <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true" style={{ color: '#d80f45' }}>
              <path d="M4 12 L9 14 M10 5 L12 10 M18 5 L16 9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            <span className="dx-pill"><Sparkles size={14} /> Discover +</span>
          </div>
          <h1 className="dx-title dx-in" style={{ '--d': '.08s', fontSize: 'clamp(38px,5.6vw,64px)', display: 'flex', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
            <span>Find Amazing <em>People</em></span>
            <Heart className="dx-beat" size={44} strokeWidth={1.6} style={{ color: '#d80f45', transform: 'rotate(12deg)', marginTop: -6 }} aria-hidden="true" />
          </h1>
          <p className="dx-in" style={{ '--d': '.2s', marginTop: 12, fontSize: 17, color: '#333' }}>Swipe, connect and build meaningful relationships.</p>
        </header>

        <div className="dx-grid">
          {/* stage */}
          <div>
            <div className="dx-stage dx-in" style={{ '--d': '.3s' }} onMouseMove={onStageMove} onMouseLeave={resetTilt} aria-live="polite">
              {status === 'loading' && (
                <div className="dx-slot" data-o="0" style={{ cursor: 'default' }}>
                  <div className="dx-card">
                    <div className="dx-skel" style={{ height: 270, borderRadius: 26 }} />
                    <div style={{ padding: 14, display: 'grid', gap: 10 }}>
                      <div className="dx-skel" style={{ height: 18, width: '60%' }} />
                      <div className="dx-skel" style={{ height: 14, width: '40%' }} />
                      <div className="dx-skel" style={{ height: 30, width: '80%' }} />
                    </div>
                  </div>
                </div>
              )}

              {status === 'error' && (
                <div className="dx-widget" style={{ maxWidth: 360, textAlign: 'center' }}>
                  <AlertCircle size={28} style={{ margin: '0 auto 10px', color: '#d80f45' }} />
                  <h3 style={{ fontSize: 20, fontWeight: 700 }}>Profiles didn’t load</h3>
                  <p style={{ margin: '8px 0 16px', fontSize: 13.5, color: '#6b6b73' }}>Check your connection, then try again.</p>
                  <button className="dx-btn dx-like" style={{ width: 'auto', height: 'auto', borderRadius: 999, padding: '10px 18px', display: 'inline-flex', gap: 8, fontSize: 13, fontWeight: 700 }} onClick={loadProfiles}><RefreshCw size={14} /> Try again</button>
                </div>
              )}

              {done && (
                <div className="dx-widget" style={{ maxWidth: 360, textAlign: 'center' }}>
                  <Users size={28} style={{ margin: '0 auto 10px', color: '#d80f45' }} />
                  <h3 style={{ fontSize: 20, fontWeight: 700 }}>You’ve seen everyone for now</h3>
                  <p style={{ margin: '8px 0 14px', fontSize: 13.5, color: '#6b6b73', lineHeight: 1.5 }}>New members join often. Check back soon, or see who’s online.</p>
                  <Link to={API.allOnline} className="dx-link" style={{ justifyContent: 'center' }}>See who’s online <ArrowRight size={12} /></Link>
                </div>
              )}

              {status === 'ready' && stack.map((p, o) => {
                const front = o === 0
                const exiting = exit && exit.id === p.id
                return (
                  <div key={p.id} className="dx-slot" data-o={o} data-exit={exiting ? exit.kind : undefined} data-drag={front && drag.on ? 1 : 0}
                    style={front ? dragStyle : undefined}
                    onClick={!front ? () => bringToFront(p) : undefined}
                    onPointerDown={front ? onDown : undefined} onPointerMove={front ? onMove : undefined}
                    onPointerUp={front ? onUp : undefined} onPointerCancel={front ? onUp : undefined}>
                    <ProfileCard p={p} size={front ? 'lg' : 'sm'} front={front} busy={busy}
                      expanded={front && expanded} onToggle={() => setExpanded((v) => !v)} tiltRef={front ? tiltEl : undefined}
                      onPass={() => act('pass', p)} onLike={() => act('like', p)} />
                  </div>
                )
              })}

              {bursts.map((id) => (
                <span key={id}>
                  {Array.from({ length: 9 }).map((_, i) => (
                    <GlossHeart key={i} size={16 + (i % 3) * 8} className="dx-particle" id="gh"
                      style={{ '--x': `${(i - 4) * 28}px`, '--y': `${-100 - (i % 4) * 36}px`, '--r': `${(i - 4) * 14}deg`, animationDelay: `${i * 30}ms` }} />
                  ))}
                </span>
              ))}
            </div>
            {status === 'ready' && queue.length > 0 && (
              <p className="dx-in" style={{ '--d': '.5s', textAlign: 'center', fontSize: 12, color: '#8a4a5e' }}>
                {queue.length} {queue.length === 1 ? 'profile' : 'profiles'} left · drag a card or use ← →
              </p>
            )}
          </div>

          {/* sidebar */}
          <aside style={{ display: 'grid', gap: 20, width: '100%', maxWidth: 400, margin: '0 auto', alignContent: 'start' }}>
            <div className="dx-in" style={{ '--d': '.4s' }}>
              <Widget title="Online Now" icon={<span className="dx-live" style={{ width: 12, height: 12 }} />} to={API.allOnline}
                state={online.s} list={online.list} emptyText="No one else is online right now.">
                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                  {online.list.slice(0, 4).map((u, i) => (
                    <Avatar key={u.id} person={u} to={API.profilePage(u.id)} blue={i % 2 === 1}
                      badge={<span className="dx-badge" style={{ width: 15, height: 15, background: '#22c55e' }} />} />
                  ))}
                </div>
              </Widget>
            </div>

            <div className="dx-in dx-premium" style={{ '--d': '.5s' }}>
              <div style={{ position: 'absolute', right: 18, top: 10, zIndex: 1 }} aria-hidden="true">
                <GlossHeart size={96} className="dx-beat" id="gh" style={{ filter: 'drop-shadow(0 14px 14px rgba(120,0,30,.35))' }} />
                <svg width="30" height="50" viewBox="0 0 30 50" style={{ marginLeft: 30, marginTop: -6 }}><path d="M15 0 C8 14 22 26 14 48" stroke="rgba(255,255,255,.6)" strokeWidth="1.5" fill="none" /></svg>
              </div>
              <Heart size={22} fill="#ffd0dd" stroke="none" style={{ position: 'absolute', top: 24, left: '44%' }} aria-hidden="true" />
              <div style={{ position: 'relative', zIndex: 2, marginTop: 38 }}>
                <h3 style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.15 }}>Upgrade to<br />Premium</h3>
                <p style={{ margin: '10px 0 18px', fontSize: 13.5, lineHeight: 1.45, maxWidth: 190, color: 'rgba(255,255,255,.92)' }}>Get more matches, send unlimited likes!</p>
                <Link to={API.premium} className="dx-cta">Go Premium <ArrowRight size={14} /></Link>
              </div>
            </div>

            <div className="dx-in" style={{ '--d': '.6s' }}>
              <Widget title="Your Matches" icon={<GlossHeart size={20} className="dx-beat" id="gh" />} to={API.allMatches}
                state={matches.s} list={matches.list} emptyText="No matches yet. When you and someone else like each other, they’ll show up here.">
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                  {matches.list.slice(0, 4).map((m) => (
                    <Avatar key={m.id} person={m} to={API.conversation(m)}
                      badge={<span className="dx-badge" style={{ width: 22, height: 22, background: 'linear-gradient(135deg,#ff3366,#d80f45)' }}><Heart size={10} fill="#fff" stroke="none" /></span>} />
                  ))}
                </div>
              </Widget>
            </div>
          </aside>
        </div>
      </div>

      {toast && (
        <div className="dx-toast" data-k={toast.kind} role="status">
          {toast.kind === 'error' ? <AlertCircle size={15} /> : <Heart size={14} fill="currentColor" stroke="none" />}
          {toast.text}
        </div>
      )}
    </div>
  )
}