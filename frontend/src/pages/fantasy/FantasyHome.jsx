import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Heart, MapPin, BadgeCheck, X, Sparkles, Search, SlidersHorizontal, MessageCircle,
  Briefcase, GraduationCap, Ruler, Languages, Quote, ChevronLeft, ChevronRight,
  Users, AlertCircle, RefreshCw, Compass, Leaf
} from 'lucide-react'

/* ------------------------------------------------------------------ *
 * API CONFIG — SET THESE TO ROAD.rw's REAL ENDPOINTS (paths are assumptions).
 * ------------------------------------------------------------------ */
const API = {
  profiles: '/api/discover',                  // GET  -> [profile] | { profiles: [...] }
  like: (id) => `/api/discover/${id}/like`,   // POST -> { matched?, conversationId? }
  pass: (id) => `/api/discover/${id}/pass`,   // POST
  message: (id) => `/messages/${id}`,         // route to open a conversation with a user
}

/* ------------------------------------------------------------------ *
 * MOCK DATA
 * Set USE_MOCK = true to always use mocks (dev / demo).
 * If false, the app tries the real API and falls back to mocks on error.
 * ------------------------------------------------------------------ */
const USE_MOCK = false

const MOCK_PROFILES = [
  {
    id: 'u_amara',
    name: 'Amara Uwase',
    age: 27,
    location: 'Kigali, Rwanda',
    distanceKm: 3.4,
    photos: [
      'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=900&q=80',
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=900&q=80',
    ],
    verified: true,
    online: true,
    lastActive: 'Just now',
    isNew: true,
    createdAt: Date.now() - 3 * 864e5,
    compatibility: 0.87,
    bio: 'Product designer by day, playlist curator by night. I love long conversations over coffee, spontaneous road trips to Musanze, and people who laugh easily.',
    interests: ['Music', 'Travel', 'Coffee', 'Photography', 'Design'],
    sharedInterests: ['Music', 'Coffee'],
    occupation: 'Product Designer',
    education: 'University of Rwanda',
    height: '5\'6"',
    languages: ['Kinyarwanda', 'English', 'French'],
    lifestyle: 'Active · Non-smoker',
    personality: 'Curious, warm, ambitious',
    lookingFor: 'Something meaningful',
    loveLanguage: 'Quality time',
    icebreaker: 'What’s the last song that gave you goosebumps?',
  },
  {
    id: 'u_kevin',
    name: 'Kevin Mugisha',
    age: 30,
    location: 'Kigali, Rwanda',
    distanceKm: 6.1,
    photos: [
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=900&q=80',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=900&q=80',
    ],
    verified: true,
    online: false,
    lastActive: '2h ago',
    createdAt: Date.now() - 20 * 864e5,
    compatibility: 0.72,
    bio: 'Software engineer, fitness enthusiast, and amateur chef. I believe good food and good code both need patience. Currently training for my first half-marathon.',
    interests: ['Fitness', 'Tech', 'Hiking', 'Books', 'Cooking'],
    sharedInterests: ['Tech', 'Books'],
    occupation: 'Software Engineer',
    education: 'Carnegie Mellon Africa',
    height: '5\'11"',
    languages: ['Kinyarwanda', 'English'],
    lifestyle: 'Very active · Non-smoker',
    personality: 'Focused, calm, dry humor',
    lookingFor: 'A serious relationship',
    loveLanguage: 'Acts of service',
    icebreaker: 'Tabs or spaces? Be honest.',
  },
  {
    id: 'u_chantal',
    name: 'Chantal Ineza',
    age: 25,
    location: 'Huye, Rwanda',
    distanceKm: 128,
    photos: [
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&q=80',
      'https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?w=900&q=80',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=900&q=80',
    ],
    verified: false,
    online: true,
    lastActive: 'Active now',
    isNew: true,
    createdAt: Date.now() - 1 * 864e5,
    compatibility: 0.91,
    bio: 'Art history student and film buff. Ask me about my favorite Kurosawa film — I promise I will not stop talking. Looking for someone curious about the world.',
    interests: ['Art', 'Film', 'Books', 'Nature', 'Museums'],
    sharedInterests: ['Art', 'Books'],
    occupation: 'Art History Student',
    education: 'University of Rwanda',
    height: '5\'4"',
    languages: ['Kinyarwanda', 'English'],
    lifestyle: 'Creative · Vegetarian',
    personality: 'Dreamy, thoughtful, playful',
    lookingFor: 'Someone to explore with',
    loveLanguage: 'Words of affirmation',
    icebreaker: 'If you could live inside any painting, which would it be?',
  },
  {
    id: 'u_eric',
    name: 'Eric Nshimiyimana',
    age: 29,
    location: 'Musanze, Rwanda',
    distanceKm: 96,
    photos: [
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=900&q=80',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=900&q=80',
    ],
    verified: true,
    online: false,
    lastActive: 'Yesterday',
    createdAt: Date.now() - 45 * 864e5,
    compatibility: 0.68,
    bio: 'Tour guide and photographer. If you love the outdoors and don’t mind a 5am start, we’ll get along. Volcanoes National Park is my second home.',
    interests: ['Travel', 'Nature', 'Photography', 'Food', 'Hiking'],
    sharedInterests: ['Photography', 'Nature'],
    occupation: 'Tour Guide & Photographer',
    education: 'Kigali Independent University',
    height: '5\'10"',
    languages: ['Kinyarwanda', 'English', 'Swahili'],
    lifestyle: 'Outdoorsy · Non-smoker',
    personality: 'Adventurous, easygoing',
    lookingFor: 'Someone who loves the outdoors',
    loveLanguage: 'Quality time',
    icebreaker: 'Sunrise or sunset — which do you pick?',
  },
  {
    id: 'u_grace',
    name: 'Grace Mutoni',
    age: 26,
    location: 'Kigali, Rwanda',
    distanceKm: 2.2,
    photos: [
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=900&q=80',
      'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=900&q=80',
    ],
    verified: true,
    online: true,
    lastActive: 'Active now',
    createdAt: Date.now() - 10 * 864e5,
    compatibility: 0.83,
    bio: 'Radio producer, coffee snob, and vinyl collector. Let’s argue about the best genre of music. I’m usually at a café with a notebook and too many opinions.',
    interests: ['Music', 'Coffee', 'Travel', 'Film', 'Writing'],
    sharedInterests: ['Music', 'Film', 'Coffee'],
    occupation: 'Radio Producer',
    education: 'University of Rwanda',
    height: '5\'5"',
    languages: ['Kinyarwanda', 'English'],
    lifestyle: 'Social · Occasional drinker',
    personality: 'Expressive, witty, warm',
    lookingFor: 'A genuine connection',
    loveLanguage: 'Words of affirmation',
    icebreaker: 'What’s one song you’d play on repeat forever?',
  },
  {
    id: 'u_diane',
    name: 'Diane Mukamana',
    age: 31,
    location: 'Kigali, Rwanda',
    distanceKm: 8.7,
    photos: ['https://images.unsplash.com/photo-1517841905240-472988babdf9?w=900&q=80'],
    verified: true,
    online: false,
    lastActive: '4h ago',
    createdAt: Date.now() - 60 * 864e5,
    compatibility: 0.59,
    bio: 'Doctor, runner, and amateur baker. I spend most of my free time outdoors or in the kitchen. Kindness is non-negotiable.',
    interests: ['Running', 'Cooking', 'Reading', 'Health'],
    sharedInterests: ['Cooking'],
    occupation: 'Physician',
    education: 'University of Rwanda — Medicine',
    height: '5\'7"',
    languages: ['Kinyarwanda', 'English', 'French'],
    lifestyle: 'Active · Non-smoker',
    personality: 'Grounded, kind, driven',
    lookingFor: 'A long-term partner',
    loveLanguage: 'Acts of service',
    icebreaker: 'What’s the last thing you cooked that you were proud of?',
  },
  {
    id: 'u_yves',
    name: 'Yves Habimana',
    age: 28,
    location: 'Kigali, Rwanda',
    distanceKm: 12.3,
    photos: ['https://images.unsplash.com/photo-1531891437562-4301cf35b7e4?w=900&q=80'],
    verified: false,
    online: true,
    lastActive: 'Active now',
    isNew: true,
    createdAt: Date.now() - 2 * 864e5,
    compatibility: 0.77,
    bio: 'Startup founder, part-time DJ, full-time dog person. I love building things and meeting people who think differently.',
    interests: ['Music', 'Startups', 'Dogs', 'Travel', 'Coffee'],
    sharedInterests: ['Music', 'Coffee'],
    occupation: 'Startup Founder',
    education: 'African Leadership University',
    height: '6\'0"',
    languages: ['Kinyarwanda', 'English', 'French'],
    lifestyle: 'Busy · Social drinker',
    personality: 'Ambitious, playful, direct',
    lookingFor: 'Someone with their own thing going on',
    loveLanguage: 'Quality time',
    icebreaker: 'What’s a project you’re weirdly proud of?',
  },
  {
    id: 'u_sandrine',
    name: 'Sandrine Umutoni',
    age: 24,
    location: 'Kigali, Rwanda',
    distanceKm: 5.5,
    photos: [
      'https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?w=900&q=80',
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&q=80',
    ],
    verified: true,
    online: false,
    lastActive: '30m ago',
    createdAt: Date.now() - 5 * 864e5,
    compatibility: 0.81,
    bio: 'Marketing student who loves dancing, film photography, and trying every new restaurant in town. Let’s swap playlists.',
    interests: ['Dancing', 'Photography', 'Food', 'Film', 'Music'],
    sharedInterests: ['Photography', 'Music'],
    occupation: 'Marketing Student',
    education: 'University of Rwanda',
    height: '5\'5"',
    languages: ['Kinyarwanda', 'English'],
    lifestyle: 'Social · Non-smoker',
    personality: 'Bubbly, spontaneous',
    lookingFor: 'Someone fun to grow with',
    loveLanguage: 'Physical touch',
    icebreaker: 'What’s a food you’d travel across the country for?',
  },
  {
    id: 'u_patrick',
    name: 'Patrick Nkurunziza',
    age: 33,
    location: 'Kigali, Rwanda',
    distanceKm: 15.8,
    photos: ['https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=900&q=80'],
    verified: true,
    online: false,
    lastActive: '2 days ago',
    createdAt: Date.now() - 120 * 864e5,
    compatibility: 0.55,
    bio: 'Civil engineer, weekend hiker, lifelong learner. I enjoy thoughtful conversations more than small talk.',
    interests: ['Hiking', 'Engineering', 'Reading', 'History'],
    sharedInterests: ['Reading'],
    occupation: 'Civil Engineer',
    education: 'University of Rwanda',
    height: '5\'11"',
    languages: ['Kinyarwanda', 'English', 'Swahili'],
    lifestyle: 'Quiet · Non-smoker',
    personality: 'Calm, thoughtful, reliable',
    lookingFor: 'A serious relationship',
    loveLanguage: 'Quality time',
    icebreaker: 'What’s a book that changed how you think?',
  },
  {
    id: 'u_liliane',
    name: 'Liliane Uwera',
    age: 29,
    location: 'Kigali, Rwanda',
    distanceKm: 7.1,
    photos: ['https://images.unsplash.com/photo-1509967419530-da38b4704bc6?w=900&q=80'],
    verified: true,
    online: true,
    lastActive: 'Active now',
    createdAt: Date.now() - 14 * 864e5,
    compatibility: 0.86,
    bio: 'Architect with a soft spot for old buildings, new coffee shops, and people who ask good questions.',
    interests: ['Architecture', 'Coffee', 'Art', 'Travel', 'Photography'],
    sharedInterests: ['Coffee', 'Art', 'Photography'],
    occupation: 'Architect',
    education: 'University of Rwanda',
    height: '5\'6"',
    languages: ['Kinyarwanda', 'English', 'French'],
    lifestyle: 'Creative · Social drinker',
    personality: 'Observant, warm, curious',
    lookingFor: 'Something meaningful',
    loveLanguage: 'Words of affirmation',
    icebreaker: 'What’s a building you’ve fallen in love with?',
  },
]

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

/* Mock-aware request: uses real API unless mock mode is forced or a call fails. */
const MOCK_MODE = { on: USE_MOCK }
async function requestWithMock(url, opts = {}, mockValue) {
  if (MOCK_MODE.on && mockValue !== undefined) return mockValue
  try {
    return await request(url, opts)
  } catch (err) {
    if (mockValue !== undefined) {
      MOCK_MODE.on = true
      return mockValue
    }
    throw err
  }
}

const toList = (d) => (Array.isArray(d) ? d : d?.profiles || d?.results || d?.data || d?.users || [])
const asList = (v) => (Array.isArray(v) ? v : typeof v === 'string' && v ? v.split(',').map((s) => s.trim()) : [])

/* Maps backend fields to one shape. Missing fields stay empty and are simply not shown. */
function normalize(p) {
  const created = p.createdAt || p.joinedAt
  const photos = [p.photo || p.img || p.image || p.avatar || p.avatarUrl || p.profilePhoto || p.user?.avatar, ...asList(p.photos || p.images)]
    .filter(Boolean).filter((v, i, a) => a.indexOf(v) === i)
  const dist = p.distanceKm ?? p.distance
  const distNum = typeof dist === 'number' ? dist : typeof dist === 'string' ? parseFloat(dist) : NaN
  const compat = p.compatibility ?? p.compatibilityScore ?? p.match ?? null
  return {
    id: p.id ?? p._id ?? p.userId,
    name: p.name || p.fullName || p.displayName || p.user?.name || 'Member',
    age: p.age,
    location: p.location || p.city || '',
    distanceKm: Number.isFinite(distNum) ? distNum : null,
    photos,
    verified: !!(p.verified ?? p.isVerified),
    online: !!(p.online ?? p.isOnline),
    lastActive: p.lastActive || '',
    isNew: p.isNew ?? (created ? Date.now() - new Date(created).getTime() < 7 * 864e5 : undefined),
    createdAt: created ? new Date(created).getTime() : null,
    compat: typeof compat === 'number' ? Math.round(compat <= 1 ? compat * 100 : compat) : null,
    bio: p.bio || p.about || '',
    interests: asList(p.interests || p.tags).map((t) => (typeof t === 'string' ? t : t.label || t.name)).filter(Boolean),
    shared: asList(p.sharedInterests || p.mutualInterests),
    occupation: p.occupation || p.job || '',
    education: p.education || '',
    height: p.height || '',
    languages: asList(p.languages),
    lifestyle: p.lifestyle || '',
    personality: p.personality || '',
    lookingFor: p.lookingFor || '',
    loveLanguage: p.loveLanguage || '',
    icebreaker: p.icebreaker || '',
    conversationId: p.conversationId,
  }
}

const FILTERS = ['All', 'Online', 'New', 'Nearby', 'Verified', 'Top Match']
const NEARBY_KM = 10
const TOP_MATCH = 80
const matchesFilter = (p, f) => ({
  All: true, Online: p.online, New: p.isNew === true, Verified: p.verified,
  Nearby: p.distanceKm !== null && p.distanceKm <= NEARBY_KM,
  'Top Match': p.compat !== null && p.compat >= TOP_MATCH,
})[f]
const filterHasData = (list, f) => ({
  All: true, Online: true, Verified: true,
  New: list.some((p) => p.isNew !== undefined),
  Nearby: list.some((p) => p.distanceKm !== null),
  'Top Match': list.some((p) => p.compat !== null),
})[f]

const CSS = `
.dp{--ink:#171717;--ink2:#5f5f66;--ink3:#92929a;--line:#ececee;--warm:#fafafa;--accent:#c8274a;
  position:relative;min-height:100vh;width:100%;overflow-x:hidden;color:var(--ink);padding-bottom:80px;
  font-family:'Inter',system-ui,sans-serif;background:#fff}
.dp *{scrollbar-width:none}.dp *::-webkit-scrollbar{display:none}
.dp-serif{font-family:'Fraunces','Playfair Display',Georgia,serif}

/* ambient light + sparse particles */
@keyframes dpDrift{0%,100%{transform:translate3d(0,0,0)}50%{transform:translate3d(50px,-34px,0)}}
@keyframes dpTw{0%,100%{opacity:.15;transform:scale(.8)}50%{opacity:.7;transform:scale(1.2)}}
.dp-orb{position:absolute;border-radius:50%;filter:blur(90px);pointer-events:none;animation:dpDrift 24s ease-in-out infinite}
.dp-dot{position:absolute;width:4px;height:4px;border-radius:50%;background:#cfcfd4;pointer-events:none;animation:dpTw 6s ease-in-out infinite}

@keyframes dpUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
.dp-enter{opacity:0;animation:dpUp .75s cubic-bezier(.2,.7,.2,1) forwards;animation-delay:var(--d,0s)}
.dp-rev{opacity:0;animation:dpUp .6s cubic-bezier(.2,.7,.2,1) forwards;animation-delay:calc(var(--i,0)*70ms + .15s)}

.dp-persp{perspective:1400px}
.dp-tilt{transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .35s;will-change:transform}
.dp-card{background:#fff;border:1px solid var(--line);border-radius:28px;overflow:hidden;
  box-shadow:0 1px 0 #fff inset,0 24px 50px -30px rgba(23,23,23,.28),0 8px 20px -14px rgba(23,23,23,.12)}
.dp-tilt:hover .dp-card{box-shadow:0 1px 0 #fff inset,0 38px 70px -32px rgba(23,23,23,.4),0 12px 26px -14px rgba(23,23,23,.16)}
.dp-photo{position:relative;overflow:hidden;background:#efeff1}
.dp-photo img.dp-img{position:absolute;inset:-6%;width:112%;height:112%;object-fit:cover;opacity:0;
  transform:translate(calc(var(--px,0)*-12px),calc(var(--py,0)*-12px)) scale(1.06);transition:opacity .8s,transform .5s ease-out}
.dp-photo img.dp-img[data-ready="1"]{opacity:1}
.dp-feed .dp-photo img.dp-img{transition:opacity .8s,transform .9s cubic-bezier(.2,.8,.2,1)}
.dp-feed .dp-tilt:hover img.dp-img{transform:scale(1.1)}
.dp-shade{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,.12),transparent 28%,rgba(0,0,0,.72))}
.dp-sheen{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .3s;mix-blend-mode:soft-light;
  background:radial-gradient(280px circle at var(--mx,50%) var(--my,30%),rgba(255,255,255,.9),transparent 60%)}
.dp-tilt:hover .dp-sheen{opacity:1}
.dp-float{transform:translate(calc(var(--px,0)*8px),calc(var(--py,0)*6px));transition:transform .3s ease-out}
.dp-glass{background:rgba(255,255,255,.78);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.7)}
.dp-glassd{background:rgba(23,23,23,.42);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#fff}

@keyframes dpPing{0%{box-shadow:0 0 0 0 rgba(34,160,90,.5)}100%{box-shadow:0 0 0 8px rgba(34,160,90,0)}}
.dp-live{display:inline-block;width:8px;height:8px;border-radius:50%;background:#22a05a;animation:dpPing 2s infinite}
@keyframes dpRing{from{stroke-dashoffset:var(--c)}to{stroke-dashoffset:var(--o)}}
.dp-ringfg{animation:dpRing 1.2s cubic-bezier(.2,.7,.2,1) .3s both}

.dp-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:500;background:var(--warm);color:var(--ink2);
  border:1px solid var(--line);cursor:pointer;transition:transform .2s,background .2s,color .2s,border-color .2s}
.dp-chip:hover{transform:translateY(-2px);background:#fff;color:var(--ink);border-color:#d6d6da}
.dp-chip[data-shared="1"],.dp-chip[data-on="1"]{background:var(--ink);color:#fff;border-color:var(--ink)}

.dp-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:1px solid var(--line);background:#fff;color:var(--ink);cursor:pointer;font-weight:600;
  transition:transform .2s cubic-bezier(.2,.8,.2,1),box-shadow .25s,background .2s,color .2s,border-color .2s;box-shadow:0 8px 18px -12px rgba(23,23,23,.4)}
.dp-btn:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 14px 24px -12px rgba(23,23,23,.4)}
.dp-btn:active:not(:disabled){transform:scale(.95)}
.dp-btn:disabled{opacity:.5;cursor:not-allowed}
.dp-btn:focus-visible,.dp-chip:focus-visible,.dp-fb:focus-visible,.dp-input:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.dp-dark{background:var(--ink);color:#fff;border-color:var(--ink)}
.dp-dark:hover:not(:disabled){background:#000}
.dp-like[data-on="1"]{background:var(--accent);border-color:var(--accent);color:#fff}
@keyframes dpPop{0%{transform:scale(1)}40%{transform:scale(1.35)}100%{transform:scale(1)}}
.dp-pop{animation:dpPop .5s cubic-bezier(.2,.8,.2,1)}

/* filters */
.dp-bar{position:relative;display:flex;gap:4px;padding:4px;border-radius:999px;background:var(--warm);border:1px solid var(--line);overflow-x:auto;max-width:100%}
.dp-ind{position:absolute;top:4px;bottom:4px;border-radius:999px;background:var(--ink);transition:left .35s cubic-bezier(.2,.8,.2,1),width .35s cubic-bezier(.2,.8,.2,1);box-shadow:0 8px 16px -8px rgba(0,0,0,.5)}
.dp-fb{position:relative;z-index:1;padding:8px 16px;border-radius:999px;font-size:13px;font-weight:600;color:var(--ink2);background:none;border:0;cursor:pointer;white-space:nowrap;transition:color .25s}
.dp-fb[data-on="1"]{color:#fff}
.dp-fb:disabled{opacity:.4;cursor:not-allowed}
.dp-input{width:100%;padding:11px 16px 11px 42px;border-radius:999px;border:1px solid var(--line);background:#fff;font-size:14px;transition:box-shadow .25s,border-color .25s}
.dp-input:focus{outline:none;border-color:#bdbdc4;box-shadow:0 0 0 4px rgba(23,23,23,.06)}
.dp-searchwrap{position:relative;width:240px;transition:width .4s cubic-bezier(.2,.8,.2,1)}
.dp-searchwrap:focus-within{width:320px}
@keyframes dpPopover{from{opacity:0;transform:translateY(-6px) scale(.97)}to{opacity:1;transform:none}}
.dp-popover{position:absolute;right:0;top:calc(100% + 10px);z-index:50;width:280px;padding:18px;border-radius:20px;background:#fff;border:1px solid var(--line);
  box-shadow:0 30px 60px -24px rgba(23,23,23,.35);animation:dpPopover .25s cubic-bezier(.2,.8,.2,1)}

/* like burst + leave + toast + match */
@keyframes dpBurst{0%{opacity:0;transform:translate(0,0) scale(.4)}15%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(1.1) rotate(var(--r))}}
.dp-particle{position:absolute;left:50%;top:40%;color:var(--accent);pointer-events:none;z-index:40;animation:dpBurst 1.1s cubic-bezier(.2,.7,.2,1) forwards}
@keyframes dpLikeOut{to{opacity:0;transform:translateX(120%) rotate(10deg)}}
@keyframes dpPassOut{to{opacity:0;transform:translateX(-120%) rotate(-10deg)}}
@keyframes dpShrink{to{opacity:0;transform:scale(.9)}}
.dp-out-like{animation:dpLikeOut .45s cubic-bezier(.5,0,.8,.4) forwards}
.dp-out-pass{animation:dpPassOut .45s cubic-bezier(.5,0,.8,.4) forwards}
.dp-out-feed{animation:dpShrink .4s ease forwards}
@keyframes dpToast{from{opacity:0;transform:translate(-50%,14px)}to{opacity:1;transform:translate(-50%,0)}}
.dp-toast{position:fixed;left:50%;bottom:26px;z-index:90;animation:dpToast .3s cubic-bezier(.2,.8,.2,1) both;display:flex;gap:8px;align-items:center;
  padding:12px 18px;border-radius:999px;font-size:13px;font-weight:500;color:#fff;background:var(--ink);box-shadow:0 20px 40px -16px rgba(0,0,0,.5);max-width:calc(100vw - 32px)}
.dp-toast[data-k="error"]{background:#8a1c33}
@keyframes dpFade{from{opacity:0}to{opacity:1}}
@keyframes dpScale{from{opacity:0;transform:scale(.9) translateY(10px)}to{opacity:1;transform:none}}
.dp-overlay{position:fixed;inset:0;z-index:95;display:grid;place-items:center;background:rgba(255,255,255,.7);backdrop-filter:blur(8px);animation:dpFade .3s both;padding:20px}
.dp-match{width:min(380px,100%);text-align:center;padding:32px 28px;border-radius:30px;background:#fff;border:1px solid var(--line);box-shadow:0 40px 80px -30px rgba(23,23,23,.45);animation:dpScale .5s cubic-bezier(.2,.8,.2,1) both}

@keyframes dpSkel{0%{background-position:-240px 0}100%{background-position:calc(240px + 100%) 0}}
.dp-skel{background:linear-gradient(90deg,#f1f1f3 0,#fafafb 50%,#f1f1f3 100%);background-size:240px 100%;background-repeat:no-repeat;background-color:#f1f1f3;animation:dpSkel 1.4s infinite;border-radius:14px}

.dp-grid{display:grid;gap:32px;grid-template-columns:minmax(0,1fr)}
@media (min-width:1024px){.dp-grid{grid-template-columns:minmax(0,5fr) minmax(0,7fr)}.dp-sticky{position:sticky;top:24px}}
@media (min-width:1280px){.dp-grid{grid-template-columns:minmax(0,4fr) minmax(0,8fr)}}
@media (max-width:640px){.dp-searchwrap,.dp-searchwrap:focus-within{width:100%}}
@media (prefers-reduced-motion:reduce){.dp *,.dp-toast{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}.dp-enter,.dp-rev{opacity:1}}
`

/* mouse-following tilt; sets CSS vars used for parallax + lighting */
function useTilt(max = 8) {
  const ref = useRef(null)
  const onPointerMove = (e) => {
    if (e.pointerType !== 'mouse' || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    const el = ref.current
    el.style.transform = `rotateY(${px * max}deg) rotateX(${-py * max}deg) translateY(-4px)`
    el.style.setProperty('--px', px.toFixed(3)); el.style.setProperty('--py', py.toFixed(3))
    el.style.setProperty('--mx', `${(px + 0.5) * 100}%`); el.style.setProperty('--my', `${(py + 0.5) * 100}%`)
  }
  const onPointerLeave = () => {
    const el = ref.current; if (!el) return
    el.style.transform = ''; el.style.setProperty('--px', 0); el.style.setProperty('--py', 0)
  }
  return { ref, onPointerMove, onPointerLeave }
}

const initials = (n) => n.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
const lastSeen = (p) => (p.online ? 'Online' : p.lastActive)

function Photo({ p, index = 0, className, style, children }) {
  const [ready, setReady] = useState(false)
  const [broken, setBroken] = useState(false)
  const src = p.photos[index]
  useEffect(() => { setReady(false); setBroken(false) }, [src])
  return (
    <div className={`dp-photo ${className || ''}`} style={style}>
      {src && !broken
        ? <img className="dp-img" src={src} alt={p.name} data-ready={ready ? 1 : 0} onLoad={() => setReady(true)} onError={() => setBroken(true)} draggable={false} />
        : <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 44, fontWeight: 600, color: '#b9b9c0' }}>{initials(p.name)}</div>}
      <div className="dp-shade" /><div className="dp-sheen" />
      {children}
    </div>
  )
}

function CompatRing({ value }) {
  const r = 15, c = 2 * Math.PI * r, o = c * (1 - value / 100)
  return (
    <span title={`${value}% compatibility`} style={{ position: 'relative', width: 40, height: 40, display: 'inline-grid', placeItems: 'center' }}>
      <svg width="40" height="40" viewBox="0 0 40 40" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="20" cy="20" r={r} fill="none" stroke="#e8e8ea" strokeWidth="3" />
        <circle className="dp-ringfg" cx="20" cy="20" r={r} fill="none" stroke="#171717" strokeWidth="3" strokeLinecap="round"
          strokeDasharray={c} style={{ '--c': c, '--o': o }} strokeDashoffset={o} />
      </svg>
      <span style={{ position: 'absolute', fontSize: 10.5, fontWeight: 700 }}>{value}</span>
    </span>
  )
}

function Burst({ n }) {
  return (
    <span aria-hidden="true">
      {Array.from({ length: 9 }).map((_, i) => (
        <Heart key={`${n}-${i}`} className="dp-particle" size={14 + (i % 3) * 6} fill="currentColor" stroke="none"
          style={{ '--x': `${(i - 4) * 26}px`, '--y': `${-90 - (i % 4) * 32}px`, '--r': `${(i - 4) * 14}deg`, animationDelay: `${i * 30}ms` }} />
      ))}
    </span>
  )
}

function InfoRow({ icon: Icon, children }) {
  return <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--ink2)', minWidth: 0 }}><Icon size={15} style={{ flexShrink: 0, color: 'var(--ink3)' }} /><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{children}</span></div>
}

function Featured({ p, liked, busy, leaving, burst, onLike, onPass }) {
  const tilt = useTilt(7)
  const [photoIdx, setPhotoIdx] = useState(0)
  const [drag, setDrag] = useState({ x: 0, on: false })
  const startX = useRef(0)
  useEffect(() => { setPhotoIdx(0) }, [p.id])

  const down = (e) => { if (busy || e.target.closest('button,a,.dp-chip')) return; startX.current = e.clientX; e.currentTarget.setPointerCapture?.(e.pointerId); setDrag({ x: 0, on: true }) }
  const move = (e) => { if (drag.on) setDrag({ x: e.clientX - startX.current, on: true }) }
  const up = () => {
    if (!drag.on) return
    const x = drag.x; setDrag({ x: 0, on: false })
    if (x > 110) onLike(); else if (x < -110) onPass()
  }
  const first = p.name.split(' ')[0]
  const facts = [
    p.occupation && [Briefcase, p.occupation], p.education && [GraduationCap, p.education],
    p.height && [Ruler, p.height], p.languages.length > 0 && [Languages, p.languages.join(', ')],
  ].filter(Boolean)
  const intents = [['Personality', p.personality], ['Looking for', p.lookingFor], ['Love language', p.loveLanguage], ['Lifestyle', p.lifestyle]].filter(([, v]) => v)
  let i = 0

  return (
    <div className="dp-persp" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      style={{ touchAction: 'pan-y', transform: drag.on ? `translateX(${drag.x}px) rotate(${drag.x / 30}deg)` : undefined, transition: drag.on ? 'none' : 'transform .4s cubic-bezier(.2,.8,.2,1)' }}>
      <div key={p.id} className={leaving ? `dp-out-${leaving}` : 'dp-enter'} style={{ position: 'relative' }}>
        <div className="dp-tilt" ref={tilt.ref} onPointerMove={tilt.onPointerMove} onPointerLeave={tilt.onPointerLeave}>
          <article className="dp-card">
            <Photo p={p} index={photoIdx} style={{ height: 460 }}>
              <div className="dp-float" style={{ position: 'absolute', top: 14, left: 14, right: 14, zIndex: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {p.compat !== null ? <div className="dp-glass" style={{ padding: 3, borderRadius: 999 }}><CompatRing value={p.compat} /></div> : <span />}
                {lastSeen(p) && (
                  <div className="dp-glassd" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 999, fontSize: 11.5, fontWeight: 600 }}>
                    {p.online && <span className="dp-live" />}{lastSeen(p)}
                  </div>
                )}
              </div>
              {p.photos.length > 1 && (
                <>
                  <button type="button" className="dp-btn dp-glass" aria-label="Previous photo" onClick={() => setPhotoIdx((x) => (x - 1 + p.photos.length) % p.photos.length)}
                    style={{ position: 'absolute', left: 10, top: '45%', width: 34, height: 34, borderRadius: '50%', zIndex: 3 }}><ChevronLeft size={18} /></button>
                  <button type="button" className="dp-btn dp-glass" aria-label="Next photo" onClick={() => setPhotoIdx((x) => (x + 1) % p.photos.length)}
                    style={{ position: 'absolute', right: 10, top: '45%', width: 34, height: 34, borderRadius: '50%', zIndex: 3 }}><ChevronRight size={18} /></button>
                  <div style={{ position: 'absolute', bottom: 96, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 6, zIndex: 3 }}>
                    {p.photos.map((_, k) => <span key={k} style={{ height: 5, width: k === photoIdx ? 18 : 5, borderRadius: 3, background: k === photoIdx ? '#fff' : 'rgba(255,255,255,.55)', transition: 'width .3s' }} />)}
                  </div>
                </>
              )}
              <div className="dp-float" style={{ position: 'absolute', left: 22, right: 22, bottom: 20, zIndex: 3, color: '#fff' }}>
                <h2 className="dp-serif" style={{ fontSize: 32, fontWeight: 600, lineHeight: 1.1, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {p.name}{p.age ? `, ${p.age}` : ''}
                  {p.verified && <BadgeCheck size={22} aria-label="Verified" style={{ color: '#fff', fill: '#2f80ed' }} />}
                </h2>
                {(p.location || p.distanceKm !== null) && (
                  <p style={{ marginTop: 6, fontSize: 13, display: 'flex', alignItems: 'center', gap: 5, opacity: .95 }}>
                    <MapPin size={14} />{p.location}{p.location && p.distanceKm !== null ? ' · ' : ''}{p.distanceKm !== null ? `${p.distanceKm} km away` : ''}
                  </p>
                )}
              </div>
            </Photo>

            <div style={{ padding: '22px 24px 24px', display: 'grid', gap: 18 }}>
              {p.bio && (
                <div className="dp-rev" style={{ '--i': i++, position: 'relative', paddingLeft: 24 }}>
                  <Quote size={16} fill="#e1e1e5" stroke="none" style={{ position: 'absolute', left: 0, top: 3 }} />
                  <p style={{ fontSize: 14.5, lineHeight: 1.65, color: 'var(--ink2)' }}>{p.bio}</p>
                </div>
              )}
              {intents.length > 0 && (
                <div className="dp-rev" style={{ '--i': i++, display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 10 }}>
                  {intents.map(([k, v]) => (
                    <div key={k} style={{ padding: '10px 12px', borderRadius: 14, background: 'var(--warm)', border: '1px solid var(--line)' }}>
                      <p style={{ fontSize: 11, color: 'var(--ink3)', fontWeight: 600 }}>{k}</p>
                      <p style={{ marginTop: 2, fontSize: 13, fontWeight: 600 }}>{v}</p>
                    </div>
                  ))}
                </div>
              )}
              {facts.length > 0 && (
                <div className="dp-rev" style={{ '--i': i++, display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 10 }}>
                  {facts.map(([Ico, t]) => <InfoRow key={t} icon={Ico}>{t}</InfoRow>)}
                </div>
              )}
              {p.interests.length > 0 && (
                <div className="dp-rev" style={{ '--i': i++ }}>
                  <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink3)', marginBottom: 8 }}>{p.shared.length ? 'Interests · shared ones are filled' : 'Interests'}</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                    {p.interests.map((t) => <span key={t} className="dp-chip" tabIndex={0} data-shared={p.shared.includes(t) ? 1 : 0}>{t}</span>)}
                  </div>
                </div>
              )}
              {p.icebreaker && (
                <div className="dp-rev" style={{ '--i': i++, padding: '14px 16px', borderRadius: 16, background: 'var(--warm)', border: '1px solid var(--line)' }}>
                  <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink3)', display: 'flex', gap: 6, alignItems: 'center' }}><MessageCircle size={13} /> Conversation starter</p>
                  <p className="dp-serif" style={{ marginTop: 6, fontSize: 15.5, lineHeight: 1.5, fontStyle: 'italic' }}>“{p.icebreaker}”</p>
                </div>
              )}
              <div className="dp-rev" style={{ '--i': i++, display: 'flex', gap: 10 }}>
                <button className="dp-btn" style={{ flex: 1, height: 50, borderRadius: 16, fontSize: 14 }} disabled={busy} onClick={onPass} aria-label={`Pass on ${first}`}><X size={18} /> Pass</button>
                <Link to={API.message(p.id)} className="dp-btn" style={{ width: 50, height: 50, borderRadius: 16 }} aria-label={`Message ${first}`}><MessageCircle size={18} /></Link>
                <button className="dp-btn dp-dark dp-like" data-on={liked ? 1 : 0} style={{ flex: 1.4, height: 50, borderRadius: 16, fontSize: 14 }} disabled={busy || liked} onClick={onLike} aria-label={`Like ${first}`}>
                  <Heart size={18} fill={liked ? 'currentColor' : 'none'} /> {liked ? 'Liked' : 'Like'}
                </button>
              </div>
            </div>
          </article>
        </div>
        {burst > 0 && <Burst n={burst} />}
      </div>
    </div>
  )
}

function FeedCard({ p, idx, liked, busy, leaving, onView, onLike, onPass }) {
  const tilt = useTilt(6)
  return (
    <div className={`dp-persp ${leaving ? 'dp-out-feed' : 'dp-enter'}`} style={{ '--d': `${Math.min(idx, 6) * 0.06}s` }}>
      <div className="dp-tilt" ref={tilt.ref} onPointerMove={tilt.onPointerMove} onPointerLeave={tilt.onPointerLeave} style={{ height: '100%' }}>
        <article className="dp-card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <button type="button" onClick={onView} aria-label={`View ${p.name}'s profile`} style={{ all: 'unset', cursor: 'pointer', display: 'block' }}>
            <Photo p={p} style={{ aspectRatio: '4 / 3.4' }}>
              <div style={{ position: 'absolute', top: 12, left: 12, right: 12, zIndex: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {p.compat !== null ? <span className="dp-glass" style={{ padding: '4px 10px', borderRadius: 999, fontSize: 11.5, fontWeight: 700 }}>{p.compat}% match</span> : <span />}
                {lastSeen(p) && <span className="dp-glassd" style={{ padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>{p.online && <span className="dp-live" style={{ width: 7, height: 7 }} />}{lastSeen(p)}</span>}
              </div>
              {p.distanceKm !== null && <span className="dp-glassd" style={{ position: 'absolute', bottom: 12, left: 12, zIndex: 3, padding: '4px 10px', borderRadius: 999, fontSize: 11, display: 'flex', gap: 4, alignItems: 'center' }}><MapPin size={11} />{p.distanceKm} km</span>}
            </Photo>
          </button>
          <div style={{ padding: '16px 18px 18px', display: 'flex', flexDirection: 'column', flex: 1 }}>
            <h3 className="dp-serif" style={{ fontSize: 20, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
              {p.name}{p.age ? `, ${p.age}` : ''}{p.verified && <BadgeCheck size={17} aria-label="Verified" style={{ color: '#fff', fill: '#2f80ed' }} />}
            </h3>
            {p.location && <p style={{ marginTop: 3, fontSize: 12.5, color: 'var(--ink3)', display: 'flex', gap: 4, alignItems: 'center' }}><MapPin size={12} />{p.location}</p>}
            {p.occupation && <p style={{ marginTop: 8, fontSize: 12.5, color: 'var(--ink2)', display: 'flex', gap: 6, alignItems: 'center' }}><Briefcase size={13} />{p.occupation}</p>}
            {p.bio && <p style={{ marginTop: 10, fontSize: 13.5, lineHeight: 1.55, color: 'var(--ink2)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.bio}</p>}
            {p.interests.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                {p.interests.slice(0, 3).map((t) => <span key={t} className="dp-chip" data-shared={p.shared.includes(t) ? 1 : 0}>{t}</span>)}
                {p.interests.length > 3 && <span className="dp-chip" onClick={onView}>+{p.interests.length - 3}</span>}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 16 }}>
              <button className="dp-btn" style={{ width: 42, height: 42, borderRadius: '50%' }} disabled={busy} onClick={onPass} aria-label={`Pass on ${p.name}`}><X size={18} /></button>
              <Link to={API.message(p.id)} className="dp-btn" style={{ width: 42, height: 42, borderRadius: '50%' }} aria-label={`Message ${p.name}`}><MessageCircle size={17} /></Link>
              <button className="dp-btn dp-like" data-on={liked ? 1 : 0} style={{ width: 42, height: 42, borderRadius: '50%' }} disabled={busy || liked} onClick={onLike} aria-label={`Like ${p.name}`}>
                <Heart size={18} fill={liked ? 'currentColor' : 'none'} className={liked ? 'dp-pop' : ''} />
              </button>
            </div>
          </div>
        </article>
      </div>
    </div>
  )
}

export default function DiscoverPeople() {
  const [profiles, setProfiles] = useState([])
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('best')
  const [ageMin, setAgeMin] = useState('')
  const [ageMax, setAgeMax] = useState('')
  const [pop, setPop] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [visible, setVisible] = useState(6)
  const [liked, setLiked] = useState(() => new Set())   // only ids the server confirmed
  const [busy, setBusy] = useState(() => new Set())
  const [leaving, setLeaving] = useState({})            // id -> 'like' | 'pass'
  const [burst, setBurst] = useState({ id: null, n: 0 })
  const [matchInfo, setMatchInfo] = useState(null)
  const [toast, setToast] = useState(null)

  const toastTimer = useRef(null)
  const barRef = useRef(null)
  const btnRefs = useRef({})
  const [ind, setInd] = useState({ left: 4, width: 0 })

  const flash = useCallback((text, kind = 'ok') => {
    clearTimeout(toastTimer.current); setToast({ text, kind })
    toastTimer.current = setTimeout(() => setToast(null), 3200)
  }, [])

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      const raw = await requestWithMock(API.profiles, {}, MOCK_PROFILES)
      const list = toList(raw).map(normalize).filter((p) => p.id != null)
      setProfiles(list); setStatus('ready')
    } catch { setStatus('error') }
  }, [])
  useEffect(() => { load(); return () => clearTimeout(toastTimer.current) }, [load])

  /* real filtering + search + sort over loaded data */
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const min = parseInt(ageMin, 10), max = parseInt(ageMax, 10)
    let list = profiles.filter((p) => matchesFilter(p, filter))
    if (q) list = list.filter((p) => [p.name, p.location, p.occupation, p.bio, ...p.interests].join(' ').toLowerCase().includes(q))
    if (Number.isFinite(min)) list = list.filter((p) => p.age == null || p.age >= min)
    if (Number.isFinite(max)) list = list.filter((p) => p.age == null || p.age <= max)
    if (sort === 'match') list = [...list].sort((a, b) => (b.compat ?? -1) - (a.compat ?? -1))
    if (sort === 'new') list = [...list].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
    return list
  }, [profiles, filter, query, sort, ageMin, ageMax])

  useEffect(() => { setVisible(6) }, [filter, query, sort, ageMin, ageMax])

  const featured = filtered.find((p) => p.id === selectedId) || filtered[0]
  const feed = filtered.filter((p) => p.id !== featured?.id)
  const shown = feed.slice(0, visible)
  const onlineCount = profiles.filter((p) => p.online).length
  const hasMatchData = profiles.some((p) => p.compat !== null)
  const hasNewData = profiles.some((p) => p.createdAt)

  /* sliding filter indicator */
  useLayoutEffect(() => {
    const el = btnRefs.current[filter]
    if (el) setInd({ left: el.offsetLeft, width: el.offsetWidth })
  }, [filter, status, profiles.length])

  const remove = useCallback((id) => {
    setProfiles((l) => l.filter((p) => p.id !== id))
    setLeaving(({ [id]: _, ...rest }) => rest)
    setBusy((s) => { const n = new Set(s); n.delete(id); return n })
    setSelectedId((cur) => (cur === id ? null : cur))
  }, [])

  const act = useCallback(async (kind, p) => {
    if (busy.has(p.id)) return
    setBusy((s) => new Set(s).add(p.id))
    const first = p.name.split(' ')[0]
    try {
      if (kind === 'like') {
        // Mock result: ~35% of the time it's a match, so you can test that flow.
        const mockResult = { matched: Math.random() < 0.35, conversationId: `mock-${p.id}` }
        const res = await requestWithMock(API.like(p.id), { method: 'POST' }, mockResult)
        setLiked((s) => new Set(s).add(p.id))
        setBurst((b) => ({ id: p.id, n: b.n + 1 }))
        if (res?.matched) setMatchInfo({ ...p, conversationId: res.conversationId })
        else flash(`You liked ${first}.`)
        setTimeout(() => { setLeaving((l) => ({ ...l, [p.id]: 'like' })); setTimeout(() => remove(p.id), 450) }, res?.matched ? 900 : 800)
      } else {
        setLeaving((l) => ({ ...l, [p.id]: 'pass' }))
        requestWithMock(API.pass(p.id), { method: 'POST' }, null).catch(() => {})
        setTimeout(() => remove(p.id), 450)
      }
    } catch {
      setBusy((s) => { const n = new Set(s); n.delete(p.id); return n })
      flash('Couldn’t save your like. Check your connection and try again.', 'error')
    }
  }, [busy, flash, remove])

  const viewProfile = (p) => {
    setSelectedId(p.id)
    if (typeof window !== 'undefined' && window.innerWidth < 1024) window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const clearAll = () => { setFilter('All'); setQuery(''); setAgeMin(''); setAgeMax(''); setSort('best') }
  const filtersActive = filter !== 'All' || query || ageMin || ageMax || sort !== 'best'

  const dots = [['14%', '6%', 0], ['26%', '93%', 2], ['58%', '4%', 4], ['76%', '90%', 1], ['44%', '50%', 3]]

  return (
    <div className="dp">
      <style>{CSS}</style>
      <div className="dp-orb" style={{ width: 480, height: 480, top: -140, left: -120, background: '#f4f1ec' }} />
      <div className="dp-orb" style={{ width: 420, height: 420, top: '45%', right: -140, background: '#f1f0f3', animationDelay: '-9s' }} />
      {dots.map(([t, l, d], i) => <span key={i} className="dp-dot" style={{ top: t, left: l, animationDelay: `${d}s` }} />)}

      <div style={{ position: 'relative', zIndex: 2, maxWidth: 1400, margin: '0 auto', padding: '40px 20px 0' }}>
        {/* header */}
        <header className="dp-enter" style={{ display: 'flex', flexWrap: 'wrap', gap: 20, justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 26 }}>
          <div>
            <h1 className="dp-serif" style={{ fontSize: 'clamp(34px,5vw,56px)', fontWeight: 600, lineHeight: 1.05, letterSpacing: '-.02em' }}>Discover people</h1>
            <p style={{ marginTop: 12, maxWidth: 520, fontSize: 16, lineHeight: 1.6, color: 'var(--ink2)' }}>Read a little about someone, see what you share, and say hello.</p>
            {status === 'ready' && profiles.length > 0 && (
              <p style={{ marginTop: 12, fontSize: 13, color: 'var(--ink3)', display: 'flex', gap: 14, alignItems: 'center' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Users size={14} />{profiles.length} {profiles.length === 1 ? 'person' : 'people'} to discover</span>
                {onlineCount > 0 && <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="dp-live" />{onlineCount} online</span>}
              </p>
            )}
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', position: 'relative', width: '100%', maxWidth: 'max-content' }}>
            <div className="dp-searchwrap">
              <Search size={17} style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink3)' }} />
              <input className="dp-input" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, interest, city" aria-label="Search profiles" />
            </div>
            <button className="dp-btn" style={{ width: 44, height: 44, borderRadius: '50%', flexShrink: 0 }} onClick={() => setPop((v) => !v)} aria-expanded={pop} aria-label="More filters">
              <SlidersHorizontal size={18} style={{ transition: 'transform .4s', transform: pop ? 'rotate(90deg)' : 'none' }} />
            </button>
            {pop && (
              <div className="dp-popover" role="dialog" aria-label="More filters">
                <p style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>Age</p>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <input className="dp-input" style={{ padding: '9px 12px' }} type="number" min="18" inputMode="numeric" placeholder="Min" value={ageMin} onChange={(e) => setAgeMin(e.target.value)} aria-label="Minimum age" />
                  <span style={{ color: 'var(--ink3)' }}>to</span>
                  <input className="dp-input" style={{ padding: '9px 12px' }} type="number" min="18" inputMode="numeric" placeholder="Max" value={ageMax} onChange={(e) => setAgeMax(e.target.value)} aria-label="Maximum age" />
                </div>
                <p style={{ fontSize: 13, fontWeight: 700, margin: '18px 0 10px' }}>Sort by</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                  <button className="dp-chip" data-on={sort === 'best' ? 1 : 0} onClick={() => setSort('best')}>Recommended</button>
                  {hasMatchData && <button className="dp-chip" data-on={sort === 'match' ? 1 : 0} onClick={() => setSort('match')}>Best match</button>}
                  {hasNewData && <button className="dp-chip" data-on={sort === 'new' ? 1 : 0} onClick={() => setSort('new')}>Newest</button>}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 18 }}>
                  <button className="dp-chip" onClick={clearAll}>Reset all</button>
                  <button className="dp-btn dp-dark" style={{ padding: '8px 18px', borderRadius: 999, fontSize: 13 }} onClick={() => setPop(false)}>Done</button>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* filter bar */}
        <div className="dp-enter" style={{ '--d': '.1s', marginBottom: 24 }}>
          <div className="dp-bar" ref={barRef} role="tablist" aria-label="Filter profiles">
            <span className="dp-ind" style={{ left: ind.left, width: ind.width }} />
            {FILTERS.map((f) => {
              const enabled = status !== 'ready' || filterHasData(profiles, f)
              return (
                <button key={f} ref={(el) => (btnRefs.current[f] = el)} className="dp-fb" role="tab" aria-selected={filter === f} data-on={filter === f ? 1 : 0}
                  disabled={!enabled} title={enabled ? undefined : 'Not available for these profiles'} onClick={() => setFilter(f)}>{f}</button>
              )
            })}
          </div>
        </div>

        {/* common ground (only from real shared-interest data) */}
        {featured?.shared.length > 0 && (
          <div key={featured.id} className="dp-enter" style={{ '--d': '.15s', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 24, padding: '14px 18px', borderRadius: 20, background: 'var(--warm)', border: '1px solid var(--line)' }}>
            <Sparkles size={18} />
            <p style={{ fontSize: 14, fontWeight: 600 }}>You and {featured.name.split(' ')[0]} both like</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>{featured.shared.map((t) => <span key={t} className="dp-chip" data-on="1">{t}</span>)}</div>
          </div>
        )}

        {/* states */}
        {status === 'loading' && (
          <div className="dp-grid">
            <div className="dp-skel" style={{ height: 720, borderRadius: 28 }} />
            <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', alignContent: 'start' }}>
              {[0, 1, 2, 3].map((i) => <div key={i} className="dp-skel" style={{ height: 420, borderRadius: 28 }} />)}
            </div>
          </div>
        )}

        {status === 'error' && (
          <div style={{ textAlign: 'center', padding: '70px 20px' }}>
            <AlertCircle size={30} style={{ margin: '0 auto 12px' }} />
            <h2 className="dp-serif" style={{ fontSize: 26, fontWeight: 600 }}>Profiles didn’t load</h2>
            <p style={{ margin: '8px 0 18px', color: 'var(--ink2)', fontSize: 14.5 }}>Check your connection, then try again.</p>
            <button className="dp-btn dp-dark" style={{ padding: '11px 20px', borderRadius: 999, fontSize: 14 }} onClick={load}><RefreshCw size={15} /> Try again</button>
          </div>
        )}

        {status === 'ready' && !featured && (
          <div style={{ textAlign: 'center', padding: '70px 20px' }}>
            <Compass size={30} style={{ margin: '0 auto 12px' }} />
            <h2 className="dp-serif" style={{ fontSize: 26, fontWeight: 600 }}>{profiles.length === 0 ? 'You’ve seen everyone for now' : 'No one matches these filters'}</h2>
            <p style={{ margin: '8px auto 18px', maxWidth: 380, color: 'var(--ink2)', fontSize: 14.5, lineHeight: 1.55 }}>
              {profiles.length === 0 ? 'New members join often. Check back soon.' : 'Try a different search or clear your filters.'}
            </p>
            {filtersActive && profiles.length > 0 && <button className="dp-btn dp-dark" style={{ padding: '11px 20px', borderRadius: 999, fontSize: 14 }} onClick={clearAll}>Clear filters</button>}
          </div>
        )}

        {status === 'ready' && featured && (
          <div className="dp-grid">
            <div>
              <div className="dp-sticky">
                <Featured p={featured} liked={liked.has(featured.id)} busy={busy.has(featured.id)} leaving={leaving[featured.id]}
                  burst={burst.id === featured.id ? burst.n : 0}
                  onLike={() => act('like', featured)} onPass={() => act('pass', featured)} />
                <p style={{ marginTop: 14, textAlign: 'center', fontSize: 12, color: 'var(--ink3)' }}>Drag the card sideways to pass or like</p>
              </div>
            </div>

            <div className="dp-feed">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 18, gap: 12, flexWrap: 'wrap' }}>
                <h2 className="dp-serif" style={{ fontSize: 24, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10 }}><Leaf size={18} /> People you might connect with</h2>
                <span style={{ fontSize: 13, color: 'var(--ink3)' }}>{feed.length === 0 ? 'No one else yet' : `Showing ${shown.length} of ${feed.length}`}</span>
              </div>
              <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,280px),1fr))' }}>
                {shown.map((p, idx) => (
                  <FeedCard key={p.id} p={p} idx={idx} liked={liked.has(p.id)} busy={busy.has(p.id)} leaving={leaving[p.id]}
                    onView={() => viewProfile(p)} onLike={() => act('like', p)} onPass={() => act('pass', p)} />
                ))}
              </div>
              {shown.length < feed.length && (
                <div style={{ marginTop: 32, textAlign: 'center' }}>
                  <button className="dp-btn dp-dark" style={{ padding: '12px 26px', borderRadius: 999, fontSize: 14 }} onClick={() => setVisible((v) => v + 6)}>
                    Show more people
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {matchInfo && (
        <div className="dp-overlay" role="dialog" aria-label="It's a match" onClick={() => setMatchInfo(null)}>
          <div className="dp-match" onClick={(e) => e.stopPropagation()}>
            <div style={{ width: 96, height: 96, borderRadius: '50%', margin: '0 auto 18px', padding: 4, background: 'linear-gradient(135deg,#171717,#8a8a92)', boxShadow: '0 20px 40px -18px rgba(0,0,0,.5)' }}>
              {matchInfo.photos[0]
                ? <img src={matchInfo.photos[0]} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', border: '3px solid #fff' }} />
                : <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: '#fff', display: 'grid', placeItems: 'center', fontWeight: 700 }}>{initials(matchInfo.name)}</div>}
            </div>
            <Heart className="dp-pop" size={26} fill="#c8274a" stroke="none" style={{ margin: '0 auto 8px' }} />
            <h2 className="dp-serif" style={{ fontSize: 28, fontWeight: 600 }}>It’s a match</h2>
            <p style={{ margin: '8px 0 22px', fontSize: 14.5, lineHeight: 1.55, color: 'var(--ink2)' }}>You and {matchInfo.name.split(' ')[0]} liked each other. Say hello while it’s fresh.</p>
            <div style={{ display: 'grid', gap: 10 }}>
              <Link to={matchInfo.conversationId ? `/messages/${matchInfo.conversationId}` : API.message(matchInfo.id)} className="dp-btn dp-dark" style={{ height: 48, borderRadius: 16, fontSize: 14 }}><MessageCircle size={16} /> Send a message</Link>
              <button className="dp-btn" style={{ height: 48, borderRadius: 16, fontSize: 14 }} onClick={() => setMatchInfo(null)}>Keep discovering</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="dp-toast" data-k={toast.kind} role="status">
          {toast.kind === 'error' ? <AlertCircle size={15} /> : <Heart size={14} fill="currentColor" stroke="none" />}
          {toast.text}
        </div>
      )}
    </div>
  )
}