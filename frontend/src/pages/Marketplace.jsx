import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  MapPin,
  Heart,
  Star,
  ShieldCheck,
  BadgeCheck,
  ArrowRight,
  Coffee,
  Mountain,
  Flower2,
  Compass,
  Ticket,
  Filter,
} from 'lucide-react'

const IMGS = [
  '/assets/images/1516589178581-6cd7833ae3b2.jpg',
  '/assets/images/1521737604893-d14cc237f11d.jpg',
  '/assets/images/1493804714600-6edb1cd93080.jpg',
  '/assets/images/1511795409834-ef04bbd61622.jpg',
]

const CATEGORIES = [
  { id: 'all', label: 'All', Icon: Compass },
  { id: 'food', label: 'Food & Coffee', Icon: Coffee },
  { id: 'outdoors', label: 'Outdoors', Icon: Mountain },
  { id: 'wellness', label: 'Wellness', Icon: Flower2 },
  { id: 'offers', label: 'Offers', Icon: Ticket },
]

const LISTINGS = [
  {
    id: 'coffee-culture-walk',
    title: 'Coffee and Culture Walk',
    provider: 'Kigali Roasters',
    city: 'Kigali',
    price: 'RWF 12,000',
    rating: 4.9,
    reviews: 128,
    category: 'food',
    tag: 'Popular',
    verified: true,
    img: IMGS[0],
  },
  {
    id: 'sunrise-hike',
    title: 'Sunrise Hike & Breakfast',
    provider: 'Volcano Trails',
    city: 'Musanze',
    price: 'RWF 35,000',
    rating: 4.8,
    reviews: 84,
    category: 'outdoors',
    tag: 'Outdoors',
    verified: true,
    img: IMGS[2],
  },
  {
    id: 'yoga-lake',
    title: 'Wellness & Yoga by the Lake',
    provider: 'Serenity Studio',
    city: 'Rubavu',
    price: 'RWF 20,000',
    rating: 4.7,
    reviews: 56,
    category: 'wellness',
    tag: 'Wellness',
    verified: false,
    img: IMGS[3],
  },
  {
    id: 'city-food-tour',
    title: 'City Food Tour',
    provider: 'Nairobi Bites',
    city: 'Nairobi',
    price: 'KES 2,500',
    rating: 4.9,
    reviews: 210,
    category: 'food',
    tag: 'Food',
    verified: true,
    img: IMGS[1],
  },
  {
    id: 'weekend-market',
    title: 'Weekend Market Pass',
    provider: 'Kigali Market Co.',
    city: 'Kigali',
    price: 'RWF 5,000',
    rating: 4.6,
    reviews: 42,
    category: 'offers',
    tag: 'Sponsored',
    verified: false,
    img: IMGS[0],
  },
  {
    id: 'sunset-kayak',
    title: 'Sunset Kayak on Lake Kivu',
    provider: 'Kivu Adventures',
    city: 'Rubavu',
    price: 'RWF 28,000',
    rating: 4.8,
    reviews: 73,
    category: 'outdoors',
    tag: 'Outdoors',
    verified: true,
    img: IMGS[2],
  },
]

export default function Marketplace() {
  const [query, setQuery] = useState('')
  const [activeCat, setActiveCat] = useState('all')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return LISTINGS.filter((l) => {
      const matchCat = activeCat === 'all' || l.category === activeCat
      if (!matchCat) return false
      if (!q) return true
      return (
        l.title.toLowerCase().includes(q) ||
        l.provider.toLowerCase().includes(q) ||
        l.city.toLowerCase().includes(q)
      )
    })
  }, [query, activeCat])

  return (
    <div className="px-cine-page">
      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-split">
          <div className="px-cine-head">
            <div>
              <span className="px-cine-badge">
                <Ticket className="h-3 w-3" aria-hidden="true" /> Marketplace
              </span>
              <h1 className="px-cine-title mt-3">
                Local offers &amp; <span className="italic text-[#D61C38]">experiences</span>
              </h1>
              <p className="px-cine-copy">
                Browse verified providers, book an experience, or explore offers near you.
              </p>
            </div>
          </div>
          <div className="px-cine-card px-cine-card--pad">
            <img src={IMGS[1]} alt="" loading="lazy" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.12]" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white via-white/85 to-transparent" aria-hidden="true" />
            <span className="px-cine-floating-mark" style={{ top: -14, right: 18 }} aria-hidden="true">
              <Compass className="h-5 w-5" />
            </span>
            <label className="relative z-10 block">
              <span className="sr-only">Search experiences, providers, cities</span>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search experiences, providers, cities"
                className="w-full rounded-full border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#E0123F] focus:ring-2 focus:ring-[#E0123F]/20"
              />
            </label>
          </div>
        </div>
        <div className="px-cine-stat-strip mt-6">
          <div className="px-cine-stat"><strong>{LISTINGS.length}</strong><span>Curated listings</span></div>
          <div className="px-cine-stat"><strong>{CATEGORIES.length - 1}</strong><span>Moods to explore</span></div>
          <div className="px-cine-stat"><strong>{LISTINGS.filter((l) => l.verified).length}</strong><span>Verified providers</span></div>
        </div>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-head">
          <h2 className="px-cine-title">Explore by mood</h2>
          <p className="px-cine-copy">Curated categories, closer to home.</p>
        </div>
        <div className="px-cine-tabs">
          <span className="inline-flex items-center gap-1 self-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <Filter className="h-3 w-3" aria-hidden="true" /> Filter
          </span>
          {CATEGORIES.map(({ id, label, Icon }) => {
            const active = activeCat === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveCat(id)}
                aria-pressed={active}
                className="inline-flex items-center gap-1.5"
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            )
          })}
        </div>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-grid px-cine-grid--wide">
          {filtered.map((l) => (
            <article key={l.id} className="px-cine-card flex flex-col">
              <div className="px-cine-media">
                <img src={l.img} alt={l.title} loading="lazy" />
                <span className="px-cine-badge absolute left-3 top-3 z-[5]">{l.tag}</span>
                {l.verified && (
                  <span className="absolute right-3 top-3 z-[5] inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 text-[10px] font-extrabold text-emerald-600 shadow">
                    <BadgeCheck className="h-3 w-3" aria-hidden="true" /> Verified
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-serif text-lg font-bold leading-tight text-slate-900">
                  {l.title}
                </h3>
                <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-slate-500">
                  <ShieldCheck className="h-3 w-3 text-[#D61C38]" aria-hidden="true" />
                  {l.provider}
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-slate-500">
                  <MapPin className="h-3 w-3 text-[#D61C38]" aria-hidden="true" /> {l.city}
                </p>

                <div className="mt-3 flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-bold text-amber-600">
                    <Star className="h-3 w-3 fill-amber-500 text-amber-500" aria-hidden="true" />
                    {l.rating.toFixed(1)}
                  </span>
                  <span className="text-slate-400">({l.reviews} reviews)</span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      From
                    </p>
                    <p className="font-serif text-lg font-bold text-[#D61C38]">{l.price}</p>
                  </div>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#E0123F] to-[#B8002F] px-4 py-2 text-xs font-bold text-white shadow transition hover:from-[#D61C38] hover:to-[#9E0027] active:scale-95"
                  >
                    View <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="px-cine-empty">
            <Heart className="h-8 w-8 text-[#D61C38]" aria-hidden="true" />
            <h3>Nothing here yet</h3>
            <p>Try a different search or category.</p>
          </div>
        )}
      </section>

      <section className="px-cine-card px-cine-card--pad" data-px-reveal>
        <img src={IMGS[3]} alt="" loading="lazy" aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 h-full w-1/2 object-cover opacity-[0.18]" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white via-white/85 to-transparent" aria-hidden="true" />
        <span className="px-cine-floating-mark" style={{ top: -16, right: 24 }} aria-hidden="true">
          <Ticket className="h-5 w-5" />
        </span>
        <div className="px-cine-head relative z-10">
          <div>
            <h2 className="px-cine-title">
              Are you a <span className="italic text-[#D61C38]">provider?</span>
            </h2>
            <p className="px-cine-copy">
              List your experience, reach new members, and get paid.
            </p>
          </div>
          <Link
            to="/provider/onboarding"
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#E0123F] to-[#B8002F] px-5 py-2.5 text-sm font-bold text-white shadow transition hover:scale-[1.02] active:scale-95"
          >
            Become a provider <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  )
}
