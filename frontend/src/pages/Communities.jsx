import { useState, useMemo } from 'react'
import { Search, Bookmark, Plus, Check, Users, MessageSquare, Tag, Flame, ChevronDown } from 'lucide-react'
import { autoImageFor } from '../utils/autoImage'

const ALL_COMMUNITIES_DATA = [
  {
    id: 'tech-innovators',
    name: 'Tech Innovators & Founders',
    category: 'Tech',
    tagline: 'A collaborative circle for software engineers, startup founders, and AI enthusiasts building the future.',
    image: '/images/communities/tech.jpg',
    membersCount: 4120,
    postsCount: 342,
    tags: ['Software', 'Startups', 'AI'],
    isJoined: true,
    isBookmarked: true,
    activityBadge: 'Most Active',
  },
  {
    id: 'fitness-outdoors',
    name: 'Fitness & Weekend Explorers',
    category: 'Fitness',
    tagline: 'Push your limits together. From morning running clubs to weekend hiking trails and wellness workshops.',
    image: '/images/communities/fitness.jpg',
    membersCount: 2850,
    postsCount: 190,
    tags: ['Running', 'Hiking', 'Wellness'],
    isJoined: false,
    isBookmarked: false,
    activityBadge: 'Trending',
  },
  {
    id: 'culinary-arts',
    name: 'Culinary Arts & Foodies',
    category: 'Lifestyle',
    tagline: 'Discover hidden dining spots, share secret recipes, and join exclusive community tasting events.',
    image: '/images/communities/food.jpg',
    membersCount: 1940,
    postsCount: 125,
    tags: ['Dining', 'Recipes', 'Tasting'],
    isJoined: false,
    isBookmarked: true,
    activityBadge: 'Popular',
  },
  {
    id: 'creative-writers',
    name: 'Authors & Book Club',
    category: 'Creative',
    tagline: 'Deep dive into monthly literature reviews, writing critique circles, and poetry reading nights.',
    image: '/images/communities/books.jpg',
    membersCount: 1510,
    postsCount: 98,
    tags: ['Literature', 'Writing', 'Books'],
    isJoined: false,
    isBookmarked: false,
    activityBadge: 'New',
  },
  {
    id: 'design-masters',
    name: 'UI/UX & Product Design Hub',
    category: 'Tech',
    tagline: 'Share wireframes, critique design systems, and explore modern micro-interactions and typography.',
    image: '/images/communities/design.jpg',
    membersCount: 2310,
    postsCount: 164,
    tags: ['Figma', 'UI/UX', 'Product'],
    isJoined: false,
    isBookmarked: false,
    activityBadge: 'Active',
  },
  {
    id: 'photography-club',
    name: 'Urban & Nature Photographers',
    category: 'Creative',
    tagline: 'Capture the world through your lens. Monthly photo walks, gear reviews, and editing masterclasses.',
    image: '/images/communities/photo.jpg',
    membersCount: 1820,
    postsCount: 112,
    tags: ['Camera', 'Editing', 'Portraits'],
    isJoined: false,
    isBookmarked: true,
    activityBadge: 'Trending',
  },
  {
    id: 'digital-creators',
    name: 'Digital Creators & Storytellers',
    category: 'Creative',
    tagline: 'A space for content creators, designers, and filmmakers to collaborate, learn, and grow their audience.',
    image: '/images/communities/creative.jpg',
    membersCount: 2380,
    postsCount: 214,
    tags: ['Content', 'Design', 'Video'],
    isJoined: false,
    isBookmarked: false,
    activityBadge: 'Growing',
  },
  {
    id: 'music-culture',
    name: 'Music, Culture & Live Events',
    category: 'Lifestyle',
    tagline: 'Share playlists, discover emerging artists, and coordinate meetups around concerts and cultural festivals.',
    image: '/images/communities/music.jpg',
    membersCount: 1675,
    postsCount: 156,
    tags: ['Music', 'Culture', 'Events'],
    isJoined: false,
    isBookmarked: true,
    activityBadge: 'Active',
  },
]

const FALLBACK_GRADIENT = 'linear-gradient(135deg, #fb7185 0%, #334155 100%)'
const PAGE_SIZE = 4

export default function Hubs() {
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [communities, setCommunities] = useState(ALL_COMMUNITIES_DATA)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  const categories = ['All', 'Tech', 'Fitness', 'Lifestyle', 'Creative']

  const filteredCommunities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return communities.filter((comm) => {
      const matchesCategory = selectedCategory === 'All' || comm.category === selectedCategory
      const matchesSearch = !q
        || comm.name.toLowerCase().includes(q)
        || comm.tagline.toLowerCase().includes(q)
        || comm.tags.some((t) => t.toLowerCase().includes(q))
      return matchesCategory && matchesSearch
    })
  }, [communities, selectedCategory, searchQuery])

  const displayedCommunities = filteredCommunities.slice(0, visibleCount)

  const toggleJoin = (id) => {
    setCommunities((prev) => prev.map((c) => (c.id === id ? { ...c, isJoined: !c.isJoined, membersCount: c.isJoined ? Math.max(0, c.membersCount - 1) : c.membersCount + 1 } : c)))
  }

  const toggleBookmark = (id) => {
    setCommunities((prev) => prev.map((c) => (c.id === id ? { ...c, isBookmarked: !c.isBookmarked } : c)))
  }

  return (
    <div className="px-cine-page">
      <section className="px-cine-section px-cine-card px-cine-card--pad" data-px-reveal>
        <div className="px-cine-split">
          <div>
            <span className="px-cine-badge inline-flex items-center gap-2">
              <Users className="h-3.5 w-3.5" aria-hidden="true" /> Communities
            </span>
            <h1 className="px-cine-title mt-3">
              Find your <span className="italic text-[#D61C38]">people</span>
            </h1>
            <p className="px-cine-copy">
              Connect with like-minded individuals, join professional circles, and participate in special interest groups.
            </p>
            <div className="px-cine-stat-strip mt-6">
              <div className="px-cine-stat"><strong>{filteredCommunities.length}</strong><span>Available circles</span></div>
              <div className="px-cine-stat"><strong>{communities.filter((c) => c.isJoined).length}</strong><span>Joined by you</span></div>
            </div>
          </div>
          <div className="relative min-h-[190px] overflow-hidden rounded-[26px]" aria-hidden="true">
            <img src="/assets/images/1543269865-cbf427effbad.jpg" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-tr from-[#1c1516]/70 via-[#1c1516]/10 to-transparent" />
            <img src="/assets/images/1521737604893-d14cc237f11d.jpg" alt="" loading="lazy" className="absolute -bottom-8 right-[-8%] h-[78%] w-[58%] rotate-6 rounded-[34px] object-cover shadow-2xl ring-[6px] ring-white/80" />
            <span className="px-cine-floating-mark" style={{ bottom: 14, left: 14 }}><Flame className="h-5 w-5" /></span>
          </div>
        </div>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-card px-cine-card--pad">
          <div className="px-cine-head">
            <label className="relative block w-full sm:w-80">
              <span className="sr-only">Search communities</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setVisibleCount(PAGE_SIZE) }}
                placeholder="Search communities or tags..."
                aria-label="Search communities"
                className="w-full rounded-full border border-slate-200 bg-white py-2 pl-10 pr-4 text-xs text-slate-800 shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              />
            </label>
            <div className="px-cine-tabs">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => { setSelectedCategory(cat); setVisibleCount(PAGE_SIZE) }}
                  aria-pressed={selectedCategory === cat}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-grid px-cine-grid--wide">
          {displayedCommunities.map((comm) => (
            <article key={comm.id} className="px-cine-card flex flex-col">
              <div className="px-cine-media">
                <img
                  src={autoImageFor({ id: comm.id, category: comm.category, title: comm.name })}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0"
                  aria-hidden="true"
                />
                <img
                  src={comm.image}
                  alt={comm.name}
                  loading="lazy"
                  className="absolute inset-0"
                  onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement.style.background = FALLBACK_GRADIENT }}
                />
                <span className="px-cine-badge absolute left-3 top-3 shadow-sm backdrop-blur">
                  <Flame className="h-3 w-3" aria-hidden="true" />
                  {comm.activityBadge}
                </span>
                <button
                  type="button"
                  onClick={() => toggleBookmark(comm.id)}
                  aria-label={comm.isBookmarked ? `Remove ${comm.name} bookmark` : `Save ${comm.name}`}
                  className={`absolute right-3 top-3 rounded-full p-2 backdrop-blur-md transition-colors ${comm.isBookmarked ? 'bg-[#D61C38] text-white shadow-sm' : 'bg-black/40 text-white hover:bg-black/60'}`}
                >
                  <Bookmark className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                <div className="space-y-2">
                  <span className="px-cine-badge">{comm.category}</span>
                  <h3 className="px-cine-title text-lg">{comm.name}</h3>
                  <p className="px-cine-copy mt-0 line-clamp-2">{comm.tagline}</p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {comm.tags.map((tag) => (
                    <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-medium text-slate-600">
                      <Tag className="h-2.5 w-2.5 text-[#D61C38]" aria-hidden="true" />
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
                    <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />{comm.membersCount.toLocaleString()}</span>
                    <span className="flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />{comm.postsCount}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleJoin(comm.id)}
                    aria-pressed={comm.isJoined}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold shadow-sm transition ${
                      comm.isJoined ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' : 'bg-gradient-to-r from-[#E0123F] to-[#B8002F] text-white hover:from-[#D61C38] hover:to-[#9E0027]'
                    }`}
                  >
                    {comm.isJoined ? <><Check className="h-3.5 w-3.5" aria-hidden="true" /> <span>Joined</span></> : <><Plus className="h-3.5 w-3.5" aria-hidden="true" /> <span>Join Community</span></>}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {filteredCommunities.length === 0 && (
          <div className="px-cine-empty">
            <Search className="h-7 w-7 text-slate-300" aria-hidden="true" />
            <h3>No communities found</h3>
            <p>Try a different category, name, or tag.</p>
          </div>
        )}

        {visibleCount < filteredCommunities.length && (
          <div className="px-cine-tabs mt-2 justify-center pb-4">
            <button type="button" onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}>
              <span>Show More Communities</span>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
