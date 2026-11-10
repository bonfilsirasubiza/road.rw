import { Link } from 'react-router-dom'
import { useTheme, themes } from '../theme/ThemeContext'
import { Heart, Globe, Compass, Users, ArrowRight } from 'lucide-react'

const POSSIBILITIES = [
  {
    Icon: Heart,
    title: 'Relationships',
    desc: 'Find love, build serious relationships or get to know someone special.',
    ariaLabel: 'Explore meaningful relationships and find genuine connection'
  },
  {
    Icon: Globe,
    title: 'Global Connections',
    desc: 'Connect locally, nationally, or across continents. Borders don\'t matter.',
    ariaLabel: 'Discover worldwide connections across cultures and distances'
  },
  {
    Icon: Compass,
    title: 'Experiences',
    desc: 'Discover events, travel, wellness, culture and amazing activities.',
    ariaLabel: 'Explore shared experiences and adventures together'
  },
  {
    Icon: Users,
    title: 'Community',
    desc: 'Share stories, photos, interests and good moments together.',
    ariaLabel: 'Join an inclusive community of authentic people'
  }
]

// One accent shared by all four cards, so the row reads as a single set rather
// than four differently-tinted tiles. Solid red tints only — no gradients.
const ACCENT = {
  iconBg: 'bg-[#FDECEE]',
  iconRing: 'ring-[#D92638]/20',
  iconColor: 'text-[#D92638]',
  iconHover: 'group-hover:text-[#B71C2C]',
  ctaColor: 'text-[#D92638]',
  ctaHover: 'group-hover:text-[#B71C2C]',
  glow: 'bg-[#D92638]/10'
}

export default function PossibilitiesGrid() {
  const { theme } = useTheme()
  const d = theme === themes.dark

  return (
    <section className="relative mx-auto max-w-7xl px-5 py-20 sm:px-6 sm:py-24 lg:px-10">
      {/* Subtle warm glow behind section for depth */}
      <div className="pointer-events-none absolute inset-x-0 -top-20 mx-auto h-40 w-[80%] rounded-full bg-rose-400/10 blur-3xl" />
      
      {/* Section header */}
      <div data-animate="blur-in" className="mx-auto max-w-2xl text-center">
        <span
          data-animate="fade-up"
          className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-600"
        >
          What you'll find
        </span>
        <h2
          data-animate="fade-up"
          data-delay="80"
          className="mt-4 font-serif text-3xl font-normal tracking-tight text-slate-900 sm:text-4xl lg:text-5xl"
        >
          Explore Endless{' '}
          <span className="italic text-[#D92638]">Possibilities</span>
        </h2>
        <p
          data-animate="fade-up"
          data-delay="160"
          className="mt-5 text-sm leading-relaxed text-slate-600 sm:text-base"
        >
          Whatever you're here for, there's a place for it on ROAD.rw.
        </p>
      </div>

      {/* Card grid with stagger reveal */}
      <div
        data-animate-stagger
        data-stagger-step="120"
        className="mt-12 grid grid-cols-2 gap-4 sm:mt-14 sm:gap-6 lg:grid-cols-4"
      >
        {POSSIBILITIES.map((item, index) => {
          const c = ACCENT
          return (
            <article
              key={item.title}
              data-animate="fade-up"
              data-delay={index * 120}
              className="group relative flex h-full flex-col rounded-[20px] transition-all duration-300 ease-out"
            >
              {/* Card surface - near-solid white on a solid red hairline border,
                  lifting a few pixels and deepening its border to full accent on
                  hover. */}
              <div className="relative z-10 flex h-full flex-col overflow-hidden rounded-[20px] border-[1.5px] border-[#D92638]/45 bg-white shadow-sm
                group-hover:-translate-y-1 group-hover:border-[#D92638] group-hover:shadow-lg
                transition-all duration-300 ease-out
                focus-within:-translate-y-1 focus-within:border-[#D92638] focus-within:shadow-lg focus-within:ring-2 focus-within:ring-[#D92638]/30
                sm:p-7 p-6"
              >
                {/* Icon in the shared accent */}
                <div className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-full ${c.iconBg} ring-1 ${c.iconRing} transition-all duration-300 ease-out group-hover:scale-105 sm:h-14 sm:w-14`}>
                  <item.Icon className={`h-5 w-5 ${c.iconColor} ${c.iconHover} transition-colors duration-300 sm:h-6 sm:w-6`} strokeWidth={1.7} aria-hidden="true" />
                </div>
                
                {/* Title */}
                <h3 className="relative z-10 mt-5 text-base font-semibold text-slate-900 sm:mt-6 sm:text-lg">
                  {item.title}
                </h3>
                
                {/* Description */}
                <p className="relative z-10 mt-2 flex-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {item.desc}
                </p>
                
                {/* CTA with arrow animation */}
                <Link
                  to="/about"
                  className={`rnet-ripple relative z-10 mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold ${c.ctaColor} ${c.ctaHover} transition-all duration-300 ease-out group-hover:gap-2 sm:mt-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92638]/50 focus-visible:ring-offset-2 rounded-lg px-1 -ml-1`}
                  aria-label={item.ariaLabel}
                >
                  Learn More
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-out group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
                
                {/* Subtle glow accent on hover */}
                <div className={`pointer-events-none absolute -right-8 top-8 h-20 w-20 rounded-full ${c.glow} blur-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100`} aria-hidden="true" />
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
