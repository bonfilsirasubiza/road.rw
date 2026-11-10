import { Link } from 'react-router-dom'
import { Check, ArrowRight } from 'lucide-react'

/**
 * "From online to real life" — a two-column reflection on what a lasting
 * connection turns into. A single photograph of real people carries the left
 * column and the copy, checklist and CTA sit beside it, on a warm blush band
 * that separates the section from the white field around it.
 *
 * The photograph is hot-linked from Unsplash on purpose: this is a fixed
 * editorial image, not member content, so it does not belong in the local
 * member-image pool.
 */
const MEMORY_POINTS = [
  'Discover experiences you both enjoy',
  'Build trust before meeting',
  'Make space for memories that matter',
]

export default function DestinationsSection() {
  return (
    <section className="bg-[#f0e8e5]">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-16 lg:grid-cols-2 lg:gap-14 lg:px-10 lg:py-20">
        <div data-animate="fade-up">
          <img
            src="https://images.unsplash.com/photo-1511988617509-a57c8a288659?auto=format&fit=crop&w=1200&q=85"
            alt="Friends laughing together during a city walk at golden hour"
            loading="lazy"
            className="h-72 w-full rounded-[26px] object-cover shadow-xl shadow-slate-900/10 sm:h-96 lg:h-full lg:min-h-[440px]"
          />
        </div>

        <div data-animate="blur-in">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E11D2E]">
            From online to real life
          </span>
          <h2 className="mt-4 font-serif text-3xl font-normal tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Good conversations deserve{' '}
            <span className="italic text-[#D92638]">great memories.</span>
          </h2>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
            A coffee, a city walk, a shared adventure or a quiet dinner. ROAD.rw
            helps connections move beyond the screen, one thoughtful experience at
            a time.
          </p>
          <ul className="mt-7 space-y-3">
            {MEMORY_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3 text-sm text-slate-700 sm:text-base">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D92638] text-white">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                </span>
                {point}
              </li>
            ))}
          </ul>
          <Link
            to="/register"
            className="rnet-ripple rnet-shine group mt-8 inline-flex items-center gap-2 rounded-full bg-[#D92638] px-8 py-3.5 text-sm font-semibold text-white shadow-xl shadow-[#D92638]/25 transition duration-300 hover:-translate-y-0.5 hover:bg-[#B71C2C]"
          >
            Explore Your Road
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
