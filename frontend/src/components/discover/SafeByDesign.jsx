import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, ShieldCheck, Users } from 'lucide-react'
import { getImage } from '../../config/images'
import useInterval from '../../hooks/useInterval'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion'
import { discoverCopy } from '../../content/discoverCopy'

const ICONS = { badge: BadgeCheck, shield: ShieldCheck, users: Users }

const BANNERS = [
  getImage('safety verification', { w: 720, h: 420 }),
  getImage('community meetup', { w: 720, h: 420 }),
  getImage('people walking', { w: 720, h: 420 }),
]

/**
 * 3.6 — Safe by design. Icon-led trust promises, warm copy and a calm
 * cross-fading image, with a link into the Safety centre.
 */
export default function SafeByDesign() {
  const copy = discoverCopy.sections.safeByDesign
  const reduced = usePrefersReducedMotion()
  const [index, setIndex] = useState(0)

  useInterval(() => setIndex((i) => (i + 1) % BANNERS.length), reduced ? null : 5200)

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
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900">
              <ShieldCheck className="h-4 w-4 text-[#B71C2C]" aria-hidden="true" />
              {copy.title}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">{copy.subtitle}</p>
          </div>
          <Link
            to="/safety"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-[#B71C2C] transition hover:bg-[#FDECEE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2"
          >
            {copy.link} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <ul className="mt-4 grid gap-4">
          {copy.items.map((item) => {
            const Icon = ICONS[item.icon] || ShieldCheck
            return (
              <li key={item.title} className="flex gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FDECEE] text-[#B71C2C]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-500">{item.body}</p>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
