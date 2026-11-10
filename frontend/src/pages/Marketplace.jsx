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
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#E0123F] to-[#B8002F] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-sm">
            <Ticket className="h-3 w-3" /> Marketplace
          </span>
          <h1 className="mt-3 font-serif text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
            Local offers & <span className="italic text-[#D61C38]">experiences</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-500 sm:text-base">
            Browse verified providers, book an experience, or explore offers near you.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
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
        </div>
      </div>

      {/* Category chips */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <Filter className="h-3 w-3" /> Filter
        </span>
        {CATEGORIES.map(({ id, label, Icon }) => {
          const active = activeCat === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveCat(id)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                active
                  ? 'border-[#D61C38] bg-gradient-to-r from-[#E0123F] to-[#B8002F] text-white shadow'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-[#D61C38] hover:text-[#D61C38]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          )
        })}
      </div>

      {/* Listing grid */}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((l) => (
          <article
            key={l.id}
            className="group flex flex-col overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-[#F6C4D1] hover:shadow-lg"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-rose-50">
              <img
                src={l.img}
                alt={l.title}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-[#B71C2C] shadow">
                {l.tag}
              </span>
              {l.verified && (
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 text-[10px] font-extrabold text-emerald-600 shadow">
                  <BadgeCheck className="h-3 w-3" /> Verified
                </span>
              )}
            </div>

            <div className="flex flex-1 flex-col p-4">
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
        <div className="mt-10 rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
          <Heart className="mx-auto h-8 w-8 text-[#D61C38]" aria-hidden="true" />
          <p className="mt-3 font-serif text-lg font-bold text-slate-900">
            Nothing here yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try a different search or category.
          </p>
        </div>
      )}

      {/* CTA */}
      <section className="mt-12 flex flex-col items-start justify-between gap-4 rounded-[2rem] border border-[#F6C4D1] bg-gradient-to-br from-[#FFF0F4] via-white to-[#FFE0E8] px-6 py-8 shadow-lg shadow-rose-500/10 sm:flex-row sm:items-center sm:px-10">
        <div>
          <h2 className="font-serif text-2xl font-bold text-slate-900">
            Are you a <span className="italic text-[#D61C38]">provider?</span>
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            List your experience, reach new members, and get paid.
          </p>
        </div>
        <Link
          to="/provider/onboarding"
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#E0123F] to-[#B8002F] px-5 py-2.5 text-sm font-bold text-white shadow transition hover:scale-[1.02] active:scale-95"
        >
          Become a provider <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </div>
  )
}