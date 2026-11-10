import { useState, useMemo } from 'react'
import { Search, Bookmark, Plus, Check, Users, MessageSquare, Tag, Flame, ChevronDown } from 'lucide-react'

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
    <div className="flex h-screen w-full flex-col overflow-hidden bg-slate-50/50 p-0 text-slate-800">
      <div className="no-scrollbar flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto w-full max-w-6xl space-y-6">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
            <div>
              <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900">
                <span>Communities</span>
                <span className="rounded-full border border-rose-100 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-600">
                  {filteredCommunities.length} Available
                </span>
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Connect with like-minded individuals, join professional circles, and participate in special interest groups.
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="relative w-full md:w-80">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setVisibleCount(PAGE_SIZE) }}
                placeholder="Search communities or tags..."
                aria-label="Search communities"
                className="w-full rounded-full border border-slate-200 bg-white py-2 pl-10 pr-4 text-xs text-slate-800 shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              />
            </div>
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-0.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => { setSelectedCategory(cat); setVisibleCount(PAGE_SIZE) }}
                  aria-pressed={selectedCategory === cat}
                  className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    selectedCategory === cat
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-100/80'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {displayedCommunities.map((comm) => (
              <article
                key={comm.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:shadow-md"
              >
                <div className="relative aspect-[21/9] w-full overflow-hidden bg-slate-100">
                  <img
                    src={comm.image}
                    alt={comm.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                    onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement.style.background = FALLBACK_GRADIENT }}
                  />
                  <div className="absolute left-3 top-3">
                    <span className="flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-md">
                      <Flame className="h-3 w-3 text-rose-400" aria-hidden="true" />
                      {comm.activityBadge}
                    </span>
                  </div>
                  <div className="absolute right-3 top-3">
                    <button
                      type="button"
                      onClick={() => toggleBookmark(comm.id)}
                      aria-label={comm.isBookmarked ? `Remove ${comm.name} bookmark` : `Save ${comm.name}`}
                      className={`rounded-full p-2 backdrop-blur-md transition-colors ${comm.isBookmarked ? 'bg-rose-600 text-white shadow-sm' : 'bg-black/40 text-white hover:bg-black/60'}`}
                    >
                      <Bookmark className="h-3.5 w-3.5 fill-current" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
                  <div className="space-y-2">
                    <span className="inline-block rounded-md border border-rose-100 bg-rose-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-600">
                      {comm.category}
                    </span>
                    <h3 className="text-base font-bold text-slate-900">{comm.name}</h3>
                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-500">{comm.tagline}</p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {comm.tags.map((tag) => (
                      <span key={tag} className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-medium text-slate-600">
                        <Tag className="h-2.5 w-2.5 text-slate-400" aria-hidden="true" />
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
                      className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold shadow-sm transition-all ${
                        comm.isJoined ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' : 'bg-rose-600 text-white hover:bg-rose-700'
                      }`}
                    >
                      {comm.isJoined ? <><Check className="h-3.5 w-3.5" /> <span>Joined</span></> : <><Plus className="h-3.5 w-3.5" /> <span>Join Community</span></>}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {filteredCommunities.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
              <Search className="mx-auto h-7 w-7 text-slate-300" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-slate-700">No communities found</p>
              <p className="mt-1 text-xs text-slate-500">Try a different category, name, or tag.</p>
            </div>
          )}

          {visibleCount < filteredCommunities.length && (
            <div className="flex justify-center pb-4 pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:bg-slate-50 active:scale-95"
              >
                <span>Show More Communities</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
