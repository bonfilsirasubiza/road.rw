import { useState, useEffect, useRef } from 'react'
import {
  Heart, Check, Send, MessageCircle, Sparkles, Users, Search, Camera, Ticket,
  RotateCcw, MapPin, HeartHandshake, Info, ArrowRight,
} from 'lucide-react'
import { useInView, prefersReducedMotion } from './motion'

/* ==========================================================================
 * PRODUCT PREVIEWS
 * Every preview is self-contained, uses ILLUSTRATIVE SAMPLE content only,
 * calls no API, and says so on screen. Replace sample data with real
 * data/hooks where the real feature exists.
 * ======================================================================== */

const IMGS = [
  '/assets/images/1516589178581-6cd7833ae3b2.jpg',
  '/assets/images/1521737604893-d14cc237f11d.jpg',
  '/assets/images/1493804714600-6edb1cd93080.jpg',
  '/assets/images/1511795409834-ef04bbd61622.jpg',
]
const EASE = 'ease-[cubic-bezier(.2,.7,.2,1)]'

function DemoFrame({ children, className = '' }) {
  return (
    <div className={`mkp-glass relative overflow-hidden rounded-3xl p-4 pt-9 sm:p-6 sm:pt-10 ${className}`}>
      <span className="absolute right-3 top-3 z-[4] inline-flex items-center gap-1 rounded-full border border-[#F6C4D1] bg-white/90 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#B8002F]">
        <Info size={10} aria-hidden="true" /> Illustrative preview
      </span>
      {children}
    </div>
  )
}

function SmallBtn({ children, onClick, primary = false, label }) {
  return (
    <button type="button" onClick={onClick} aria-label={label}
      className={`mkp-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-5 py-2 text-sm font-bold transition duration-200 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D80F45] focus-visible:ring-offset-2 ${primary ? 'bg-gradient-to-r from-[#E0123F] to-[#B8002F] text-white shadow-[0_10px_22px_-8px_rgba(216,15,69,.65)] hover:-translate-y-0.5' : 'border-2 border-[#F6C4D1] bg-white text-[#D80F45] hover:border-[#D80F45]'}`}>
      {children}
    </button>
  )
}

function Avatar({ src, className = '' }) {
  return <img src={src} alt="" loading="lazy" decoding="async" className={`rounded-full border-[3px] border-white object-cover shadow-md ${className}`} />
}

/* ----------------------------------------------------------- People Discovery */
const PROFILES = [
  { name: 'Amina', age: 29, city: 'Kigali', match: 91, tags: ['Travel', 'Coffee', 'Wellness'], img: IMGS[0] },
  { name: 'Jonas', age: 31, city: 'Nairobi', match: 84, tags: ['Food', 'Culture', 'Music'], img: IMGS[1] },
  { name: 'Lea', age: 27, city: 'Brussels', match: 78, tags: ['Hiking', 'Books'], img: IMGS[2] },
]

export function DiscoveryDemo() {
  const [a, setA] = useState(0)
  const [open, setOpen] = useState(false)
  const n = PROFILES.length
  const next = () => { setOpen(false); setA((v) => (v + 1) % n) }
  return (
    <DemoFrame>
      <div className="relative mx-auto h-[350px] w-full max-w-[290px]" style={{ perspective: 1000 }}>
        {PROFILES.map((p, i) => {
          const pos = (i - a + n) % n
          return (
            <article key={p.name} aria-hidden={pos !== 0}
              style={{ transform: `translate3d(0,${pos * 16}px,${-pos * 40}px) scale(${1 - pos * 0.05})`, zIndex: 10 - pos, opacity: 1 - pos * 0.2 }}
              className={`absolute inset-0 overflow-hidden rounded-3xl border-4 border-white bg-[#FFE0E8] shadow-[0_24px_40px_-20px_rgba(184,0,47,.55)] transition-[transform,opacity] duration-500 ${EASE}`}>
              <img src={p.img} alt="" loading="lazy" decoding="async" className={`absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ${pos === 0 ? 'scale-105' : 'scale-100'}`} />
              <div className="absolute inset-0 bg-gradient-to-t from-[#3a0012]/80 via-[#3a0012]/10 to-transparent" aria-hidden="true" />
              <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-extrabold text-[#D80F45]"><Heart size={11} fill="currentColor" aria-hidden="true" /> {p.match}% match</span>
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <p className="font-serif text-2xl font-bold leading-tight">{p.name}, {p.age}</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-white/85"><MapPin size={12} aria-hidden="true" /> {p.city}</p>
                <div className={`grid transition-[grid-template-rows,opacity] duration-500 ${EASE} ${open && pos === 0 ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                  <ul className="flex flex-wrap gap-1.5 overflow-hidden pt-2">
                    {p.tags.map((t) => <li key={t} className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold backdrop-blur">{t}</li>)}
                  </ul>
                </div>
              </div>
            </article>
          )
        })}
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <SmallBtn onClick={() => setOpen((v) => !v)}>{open ? 'Hide interests' : 'Show interests'}</SmallBtn>
        <SmallBtn primary onClick={next}>Next profile <ArrowRight size={15} aria-hidden="true" /></SmallBtn>
      </div>
    </DemoFrame>
  )
}

/* ------------------------------------------------------------------- Stories */
const STORIES = [
  { name: 'Amina', img: IMGS[0], caption: 'Sunday market walk' },
  { name: 'Jonas', img: IMGS[1], caption: 'Trying a new recipe' },
  { name: 'Lea', img: IMGS[2], caption: 'Sunrise hike' },
  { name: 'Grace', img: IMGS[3], caption: 'Coffee with friends' },
]
const RING_R = 29
const RING_C = 2 * Math.PI * RING_R

export function StoriesDemo() {
  const [ref, inView] = useInView({ threshold: 0.3 })
  const [a, setA] = useState(0)
  const reduced = prefersReducedMotion()
  const advance = () => setA((v) => (v + 1) % STORIES.length)
  const s = STORIES[a]
  return (
    <DemoFrame>
      <div ref={ref}>
        <div className="flex justify-center gap-3 sm:gap-4" role="group" aria-label="Story previews">
          {STORIES.map((st, i) => (
            <button key={st.name} type="button" onClick={() => setA(i)} aria-pressed={i === a} aria-label={`View ${st.name}'s story`}
              className="group flex flex-col items-center gap-1.5 rounded-2xl p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D80F45]">
              <span className="relative grid h-[68px] w-[68px] place-items-center">
                <svg viewBox="0 0 68 68" className="absolute inset-0 -rotate-90" aria-hidden="true">
                  <circle cx="34" cy="34" r={RING_R} fill="none" stroke="#FBE0E7" strokeWidth="4" />
                  <circle key={`${i}-${a}`} cx="34" cy="34" r={RING_R} fill="none" stroke="#D80F45" strokeWidth="4" strokeLinecap="round"
                    strokeDasharray={RING_C} className={i === a && inView && !reduced ? 'mkp-ring-go' : ''}
                    style={{ '--c': RING_C, strokeDashoffset: i < a || (i === a && (reduced || !inView)) ? 0 : RING_C }} />
                </svg>
                <img src={st.img} alt="" loading="lazy" decoding="async" className="h-[54px] w-[54px] rounded-full border-2 border-white object-cover transition-transform duration-300 group-hover:scale-110" />
              </span>
              <span className={`text-xs font-bold ${i === a ? 'text-[#D80F45]' : 'text-[#555]'}`}>{st.name}</span>
            </button>
          ))}
        </div>
        <div className="relative mx-auto mt-5 aspect-[4/5] w-full max-w-[250px] overflow-hidden rounded-3xl border-4 border-white shadow-[0_24px_40px_-20px_rgba(184,0,47,.55)]">
          <img key={s.name} src={s.img} alt={`${s.name}'s sample story: ${s.caption}`} loading="lazy" decoding="async" className="mkp-panel-in absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#3a0012]/70 via-transparent to-[#3a0012]/30" aria-hidden="true" />
          <div className="absolute inset-x-3 top-3 h-1 overflow-hidden rounded-full bg-white/35" aria-hidden="true">
            <div key={a} onAnimationEnd={advance} className={`h-full w-full rounded-full bg-white ${inView && !reduced ? 'mkp-bar' : ''}`} style={inView && !reduced ? undefined : { transform: 'scaleX(1)' }} />
          </div>
          <div className="absolute inset-x-3 top-6 flex items-center gap-2 text-white">
            <img src={s.img} alt="" className="h-7 w-7 rounded-full border-2 border-white object-cover" loading="lazy" />
            <span className="text-xs font-extrabold">{s.name}</span>
          </div>
          <p className="absolute inset-x-3 bottom-3 text-sm font-semibold text-white">{s.caption}</p>
        </div>
      </div>
    </DemoFrame>
  )
}

/* ------------------------------------------------------------------- Matches */
export function MatchDemo() {
  const [ref, inView] = useInView({ threshold: 0.4 })
  const [met, setMet] = useState(prefersReducedMotion)
  const [run, setRun] = useState(0)
  useEffect(() => {
    if (!inView || prefersReducedMotion()) return undefined
    const t = setTimeout(() => setMet(true), 700)
    return () => clearTimeout(t)
  }, [inView, run])
  const replay = () => { if (!prefersReducedMotion()) setMet(false); setRun((v) => v + 1) }
  const card = (p, side) => (
    <div className={`w-[42%] max-w-[150px] shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-[0_20px_34px_-16px_rgba(184,0,47,.55)] transition-transform duration-[1100ms] ${EASE}`}
      style={{ transform: `translateX(${met ? 0 : side * 60}px) rotate(${met ? side * 5 : side * 12}deg)`, zIndex: 2 }}>
      <div className="aspect-[3/4] overflow-hidden bg-[#FFE0E8]"><img src={p.img} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" /></div>
      <p className="px-2.5 py-2 text-xs font-extrabold text-[#111]">{p.name}, {p.age}</p>
    </div>
  )
  return (
    <DemoFrame>
      <div ref={ref} className="py-2">
        <div className="relative flex items-center justify-center gap-0">
          {card(PROFILES[0], -1)}
          <div className="relative z-[3] -mx-3 grid h-14 w-14 shrink-0 place-items-center">
            {met && <span aria-hidden="true" className="mkp-popin absolute inset-0 rounded-full bg-[#D80F45]/15" />}
            <span className={`grid h-12 w-12 place-items-center rounded-full border border-[#F6C4D1] bg-white shadow-xl transition duration-500 ${met ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`}>
              <Heart size={22} fill="#D80F45" className={`text-[#D80F45] ${met ? 'mkp-beat' : ''}`} aria-hidden="true" />
            </span>
          </div>
          {card(PROFILES[1], 1)}
        </div>
        <div className={`mt-5 text-center transition-all duration-700 ${met ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`} aria-live="polite">
          <p className="font-serif text-xl font-bold text-[#D80F45]">It is a match</p>
          <p className="mt-0.5 text-sm text-[#555]">Both people said yes. Now you can say hello.</p>
        </div>
        <div className="mt-4 flex justify-center"><SmallBtn onClick={replay}><RotateCcw size={14} aria-hidden="true" /> Replay</SmallBtn></div>
      </div>
    </DemoFrame>
  )
}

/* -------------------------------------------------- Connections + Introductions */
export function IntroductionDemo() {
  const [step, setStep] = useState(0) // 0 idle, 1 pending, 2 accepted
  useEffect(() => {
    if (step !== 1) return undefined
    const t = setTimeout(() => setStep(2), 1800)
    return () => clearTimeout(t)
  }, [step])
  const msg = ['You decide who can reach you.', 'Waiting for a reply. Nothing is sent without consent.', 'Accepted. You can now message each other.'][step]
  return (
    <DemoFrame>
      <div className="mx-auto max-w-sm py-2">
        <div className="flex items-center">
          <div className="text-center"><Avatar src={IMGS[3]} className="h-16 w-16" /><p className="mt-1 text-xs font-bold">You</p></div>
          <div className="relative mx-2 h-10 flex-1" aria-hidden="true">
            <div className="absolute left-0 right-0 top-1/2 h-0.5 -translate-y-1/2 bg-[#FBE0E7]" />
            <div className={`absolute left-0 top-1/2 h-0.5 -translate-y-1/2 origin-left bg-[repeating-linear-gradient(90deg,#D80F45_0_6px,transparent_6px_10px)] transition-[width] duration-[1600ms] ${EASE}`} style={{ width: ['0%', '55%', '100%'][step] }} />
            <span className={`absolute left-1/2 top-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[#F6C4D1] bg-white shadow-md transition duration-500 ${step === 2 ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`}>
              <Heart size={16} fill="#D80F45" className="text-[#D80F45]" />
            </span>
          </div>
          <div className="text-center"><Avatar src={IMGS[0]} className="h-16 w-16" /><p className="mt-1 text-xs font-bold">Amina</p></div>
        </div>
        <div className="mkp-glass mt-5 rounded-2xl p-4 text-center" aria-live="polite">
          <p key={step} className="mkp-msg-in text-sm font-semibold text-[#111]">{msg}</p>
        </div>
        <div className="mt-4 flex justify-center gap-3">
          {step === 0 && <SmallBtn primary onClick={() => setStep(1)}><Send size={14} aria-hidden="true" /> Send introduction</SmallBtn>}
          {step === 1 && <span className="inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-[#B8002F]"><span className="mkp-dot" /><span className="mkp-dot [animation-delay:.15s]" /><span className="mkp-dot [animation-delay:.3s]" /> Pending</span>}
          {step === 2 && <><span className="mkp-popin inline-flex min-h-[44px] items-center gap-1.5 text-sm font-extrabold text-green-700"><Check size={16} aria-hidden="true" /> Connected</span><SmallBtn onClick={() => setStep(0)}><RotateCcw size={14} aria-hidden="true" /> Replay</SmallBtn></>}
        </div>
      </div>
    </DemoFrame>
  )
}

/* ----------------------------------------------------------------- Messaging */
const SCRIPT = [
  { from: 'them', text: 'Hi! Your coffee walk story made me smile.' },
  { from: 'me', text: 'Thank you! Would you join the next one?' },
  { from: 'them', text: 'I would love that.' },
]

export function MessagingDemo() {
  const [ref, inView] = useInView({ threshold: 0.35 })
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? SCRIPT.length : 0))
  const [typing, setTyping] = useState(false)
  const [run, setRun] = useState(0)
  const replay = () => { if (!prefersReducedMotion()) { setShown(0); setTyping(false) } setRun((v) => v + 1) }
  useEffect(() => {
    if (!inView || prefersReducedMotion()) return undefined
    const timers = []
    let t = 600
    SCRIPT.forEach((m, i) => {
      if (m.from === 'them') { timers.push(setTimeout(() => setTyping(true), t)); t += 1300 }
      timers.push(setTimeout(() => { setTyping(false); setShown(i + 1) }, t))
      t += 1000
    })
    return () => timers.forEach(clearTimeout)
  }, [inView, run])
  return (
    <DemoFrame>
      <div ref={ref} className="mx-auto max-w-sm">
        <div className="flex items-center gap-3 border-b border-[#F3E3E8] pb-3">
          <Avatar src={IMGS[0]} className="h-10 w-10" />
          <div><p className="text-sm font-extrabold">Amina</p><p className="flex items-center gap-1.5 text-xs font-semibold text-[#555]"><span className="mkp-online h-2 w-2 rounded-full bg-green-500" aria-hidden="true" /> Online</p></div>
        </div>
        <div className="flex min-h-[210px] flex-col gap-2.5 py-4" aria-label="Sample conversation">
          {SCRIPT.slice(0, shown).map((m, i) => (
            <p key={i} className={`mkp-msg-in max-w-[82%] rounded-2xl px-3.5 py-2 text-sm leading-snug ${m.from === 'me' ? 'self-end rounded-br-md bg-gradient-to-r from-[#E0123F] to-[#B8002F] text-white' : 'self-start rounded-bl-md bg-[#FFF0F4] text-[#111]'}`}>{m.text}</p>
          ))}
          {typing && <p className="mkp-msg-in flex w-fit items-center gap-1 self-start rounded-2xl rounded-bl-md bg-[#FFF0F4] px-3.5 py-3" aria-label="Typing"><span className="mkp-dot" /><span className="mkp-dot [animation-delay:.15s]" /><span className="mkp-dot [animation-delay:.3s]" /></p>}
        </div>
        <div className="flex justify-center"><SmallBtn onClick={replay}><RotateCcw size={14} aria-hidden="true" /> Replay</SmallBtn></div>
      </div>
    </DemoFrame>
  )
}

/* ------------------------------------------------------------- Advertisements */
const ADS = [
  { img: '/assets/images/1517248135467-4c7edcad34c4.jpg', title: 'A local offer from a verified provider', sub: 'Sample sponsored card' },
  { img: '/assets/images/1449965408869-eaa3f722e40d.jpg', title: 'Experiences near you, hosted locally', sub: 'Sample sponsored card' },
]

export function AdDemo() {
  const [ref, inView] = useInView({ threshold: 0.3 })
  const [a, setA] = useState(0)
  useEffect(() => {
    if (!inView || prefersReducedMotion()) return undefined
    const t = setInterval(() => setA((v) => (v + 1) % ADS.length), 4500)
    return () => clearInterval(t)
  }, [inView])
  return (
    <DemoFrame>
      <div ref={ref} className="mx-auto max-w-sm">
        <article className="overflow-hidden rounded-3xl border-2 border-dashed border-[#F6C4D1] bg-white shadow-[0_20px_36px_-22px_rgba(216,15,69,.5)]">
          <div className="relative aspect-[16/10] bg-[#FFF0F4]">
            {ADS.map((ad, i) => (
              <img key={ad.img} src={ad.img} alt={i === a ? ad.title : ''} aria-hidden={i !== a} loading="lazy" decoding="async"
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${i === a ? 'opacity-100' : 'opacity-0'}`} />
            ))}
            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#111] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white"><Ticket size={11} aria-hidden="true" /> Sponsored</span>
          </div>
          <div className="p-4">
            <p key={a} className="mkp-msg-in font-serif text-lg font-bold leading-tight">{ADS[a].title}</p>
            <p className="mt-1 text-xs font-semibold text-[#555]">{ADS[a].sub}. Always labelled, never mixed with profiles.</p>
            <div className="mt-3 flex items-center justify-between">
              <div className="flex gap-2" role="group" aria-label="Choose card">
                {ADS.map((ad, i) => (
                  <button key={ad.img} type="button" aria-label={`Show card ${i + 1}`} aria-pressed={i === a} onClick={() => setA(i)}
                    className="grid h-6 w-6 place-items-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D80F45]"><span className={`h-2 rounded-full transition-all duration-300 ${i === a ? 'w-6 bg-[#D80F45]' : 'w-2 bg-[#F6C4D1]'}`} /></button>
                ))}
              </div>
              <span className="text-sm font-bold text-[#D80F45]">View offer</span>
            </div>
          </div>
        </article>
      </div>
    </DemoFrame>
  )
}

/* ------------------------------------------------------------ Fantasy Centre */
const FANTASY = [
  { Icon: Sparkles, title: 'Icebreaker', back: 'A light, playful question that makes the first hello easy.' },
  { Icon: Heart, title: 'This or that', back: 'Quick choices that reveal taste, humour and common ground.' },
  { Icon: Users, title: 'Shared wish', back: 'Pick something you would both like to do and plan it together.' },
]

export function FantasyDemo() {
  const [flipped, setFlipped] = useState([false, false, false])
  const toggle = (i) => setFlipped((f) => f.map((v, j) => (j === i ? !v : v)))
  return (
    <DemoFrame>
      <p className="mb-4 text-center text-sm font-semibold text-[#555]">Tap or hover a card to flip it</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {FANTASY.map(({ Icon, title, back }, i) => (
          <div key={title} className="mkp-flip h-[170px]" data-flipped={flipped[i]}>
            <button type="button" onClick={() => toggle(i)} aria-pressed={flipped[i]} aria-label={`${title}: ${back}`}
              className="mkp-flip-in block w-full rounded-3xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D80F45] focus-visible:ring-offset-2">
              <span className="mkp-face grid place-content-center justify-items-center gap-2 rounded-3xl border border-[#F6C4D1] bg-gradient-to-br from-white to-[#FFE6EC] p-4 shadow-[0_18px_30px_-18px_rgba(216,15,69,.5)]">
                <span className="mkp-icon mkp-float-soft grid h-12 w-12 place-items-center rounded-2xl border border-[#F6C4D1] text-[#D80F45]"><Icon size={22} aria-hidden="true" /></span>
                <span className="text-base font-extrabold text-[#111]">{title}</span>
              </span>
              <span className="mkp-face mkp-face-back grid place-content-center rounded-3xl bg-gradient-to-br from-[#E0123F] to-[#B8002F] p-4 text-center text-sm font-semibold leading-snug text-white shadow-[0_18px_30px_-18px_rgba(184,0,47,.7)]">{back}</span>
            </button>
          </div>
        ))}
      </div>
    </DemoFrame>
  )
}

/* ----------------------------------------------------------------- Community */
const ACTIVITY = [
  { Icon: HeartHandshake, text: 'Circle: Travel Lovers', sub: 'Trip ideas and weekend escapes' },
  { Icon: MessageCircle, text: 'Discussion: Weekend activities for new friends', sub: 'Open conversation' },
  { Icon: Sparkles, text: 'Experience: Sunrise Yoga by the Lake', sub: 'Wellness' },
]

export function CommunityDemo() {
  const [going, setGoing] = useState(false)
  return (
    <DemoFrame>
      <div className="mx-auto grid max-w-md gap-3">
        <article className="rounded-2xl border border-[#F6C4D1] bg-white p-4 shadow-[0_16px_28px_-20px_rgba(216,15,69,.5)]">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#D80F45]">Upcoming experience</p>
          <h4 className="mt-1 font-serif text-lg font-bold">Coffee and Culture Walk</h4>
          <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-[#555]"><MapPin size={12} className="text-[#D80F45]" aria-hidden="true" /> Kigali, Rwanda</p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex -space-x-2" aria-hidden="true">{IMGS.slice(0, 3).map((s) => <Avatar key={s} src={s} className="h-7 w-7 !border-2" />)}</div>
            <button type="button" aria-pressed={going} onClick={() => setGoing((v) => !v)}
              className={`mkp-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition duration-200 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D80F45] focus-visible:ring-offset-2 ${going ? 'bg-green-600 text-white' : 'border-2 border-[#F6C4D1] text-[#D80F45] hover:border-[#D80F45]'}`}>
              {going ? <><Check size={15} className="mkp-popin" aria-hidden="true" /> Added to your plans</> : <>I am interested</>}
            </button>
          </div>
        </article>
        <ul className="grid gap-2">
          {ACTIVITY.map(({ Icon, text, sub }, i) => (
            <li key={text} className="mkp-msg-in mkp-glass flex items-center gap-3 rounded-2xl px-3.5 py-2.5" style={{ animationDelay: `${i * 120}ms` }}>
              <span className="mkp-icon grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#F6C4D1] text-[#D80F45]"><Icon size={17} aria-hidden="true" /></span>
              <span className="min-w-0"><span className="block truncate text-sm font-bold">{text}</span><span className="block text-xs text-[#555]">{sub}</span></span>
            </li>
          ))}
        </ul>
      </div>
    </DemoFrame>
  )
}

/* ------------------------------------------------- Feature showcase (tabs) */
const SHOWCASE = [
  { id: 'discovery', label: 'Discovery', Icon: Search, title: 'Meet people who fit your life', text: 'Browse profiles built around values, lifestyle and intent, so you see the person behind the photo before you say hello.', Demo: DiscoveryDemo },
  { id: 'stories', label: 'Stories', Icon: Camera, title: 'See everyday life, not just a profile', text: 'Share small moments and view others\' stories. A glimpse of real life makes the first conversation easier.', Demo: StoriesDemo },
  { id: 'matches', label: 'Matches', Icon: Heart, title: 'Matches you can understand', text: 'When two people fit, you see a clear score and the reasons behind it.', Demo: MatchDemo },
  { id: 'intro', label: 'Introductions', Icon: Users, title: 'Say hello with consent', text: 'An introduction is a request, not a message. Nothing opens until both people accept.', Demo: IntroductionDemo },
  { id: 'messages', label: 'Messaging', Icon: MessageCircle, title: 'Conversation that starts well', text: 'Chat once both people accept, with clear typing and delivery cues.', Demo: MessagingDemo },
  { id: 'ads', label: 'Advertisements', Icon: Ticket, title: 'Local offers, clearly labelled', text: 'Promotions from trusted providers are always marked as sponsored and kept apart from people.', Demo: AdDemo },
  { id: 'fantasy', label: 'Fantasy Centre', Icon: Sparkles, title: 'Playful ways to spark a connection', text: 'Light, optional prompts that turn a first hello into a real conversation.', Demo: FantasyDemo },
  { id: 'community', label: 'Community', Icon: HeartHandshake, title: 'Circles and shared plans', text: 'Join circles, follow discussions and find experiences to share with people you meet.', Demo: CommunityDemo },
]

export function FeatureShowcase() {
  const [i, setI] = useState(0)
  const tabRefs = useRef([])
  const cur = SHOWCASE[i]
  const onKey = (e) => {
    const last = SHOWCASE.length - 1
    let n = null
    if (e.key === 'ArrowRight') n = i === last ? 0 : i + 1
    else if (e.key === 'ArrowLeft') n = i === 0 ? last : i - 1
    else if (e.key === 'Home') n = 0
    else if (e.key === 'End') n = last
    if (n == null) return
    e.preventDefault()
    setI(n)
    tabRefs.current[n]?.focus()
  }
  return (
    <div>
      <div role="tablist" aria-label="Feature previews" onKeyDown={onKey}
        className="mkp-scroll -mx-5 mb-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0">
        {SHOWCASE.map(({ id, label, Icon }, n) => (
          <button key={id} ref={(el) => { tabRefs.current[n] = el }} type="button" role="tab" id={`fs-t-${id}`} aria-selected={n === i} aria-controls="fs-panel" tabIndex={n === i ? 0 : -1} onClick={() => setI(n)}
            className={`mkp-tab inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D80F45] focus-visible:ring-offset-2 ${n === i ? 'border-[#D80F45] bg-gradient-to-r from-[#E0123F] to-[#B8002F] text-white shadow-[0_10px_20px_-8px_rgba(216,15,69,.65)]' : 'border-[#F6C4D1] bg-white text-[#555] hover:border-[#D80F45] hover:text-[#D80F45]'}`}>
            <Icon size={14} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>
      <div key={cur.id} id="fs-panel" role="tabpanel" aria-labelledby={`fs-t-${cur.id}`} className="mkp-panel-in grid items-center gap-5 md:grid-cols-[1fr_1.15fr] md:gap-8">
        <div>
          <h3 className="font-serif text-2xl font-bold leading-tight sm:text-3xl">{cur.title}</h3>
          <p className="mt-3 max-w-[46ch] text-base leading-relaxed text-[#555]">{cur.text}</p>
        </div>
        <cur.Demo />
      </div>
    </div>
  )
}