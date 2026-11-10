import { useState } from 'react'
import { HeartHandshake, Sparkles, UserRound } from 'lucide-react'
import { getImage } from '../../config/images'
import useInterval from '../../hooks/useInterval'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion'
import { discoverCopy } from '../../content/discoverCopy'

const ICONS = { user: UserRound, handshake: HeartHandshake, sparkles: Sparkles }

const BANNERS = [
  getImage('friends meeting', { w: 720, h: 420 }),
  getImage('community walk', { w: 720, h: 420 }),
  getImage('shared table', { w: 720, h: 420 }),
]

/**
 * 3.6 — How it works. Icon-led steps (never number badges) with a warm, human
 * headline image that cross-fades gently, respecting reduced motion.
 */
export default function HowItWorks() {
  const copy = discoverCopy.sections.howItWorks
  const reduced = usePrefersReducedMotion()
  const [index, setIndex] = useState(0)

  useInterval(() => setIndex((i) => (i + 1) % BANNERS.length), reduced ? null : 5000)

  return (
    <section
      aria-label={copy.title}
      className="h-full overflow-hidden rounded-3xl bg-white shadow-portal-sm ring-1 ring-slate-200"
      style={{ backgroundColor: '#FFFFFF' }}
    >
      <div className="relative h-32 w-full overflow-hidden bg-slate-100 sm:h-36">
        {BANNERS.map((img, i) => (
          <img
            key={i}
            src={img.src}
            alt=""
            loading="lazy"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${i === index ? 'opacity-100' : 'opacity-0'}`}
          />
        ))}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" aria-hidden="true" />
      </div>
      <div className="p-5">
        <h2 className="text-lg font-extrabold tracking-tight text-slate-900">{copy.title}</h2>
        <p className="mt-0.5 text-sm text-slate-500">{copy.subtitle}</p>
        <ol className="mt-4 grid gap-4">
          {copy.steps.map((step) => {
            const Icon = ICONS[step.icon] || Sparkles
            return (
              <li key={step.title} className="flex gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FDECEE] text-[#B71C2C]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{step.title}</h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-500">{step.body}</p>
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
