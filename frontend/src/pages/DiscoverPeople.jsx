import { useState, useMemo } from 'react'
import { 
  Heart, MapPin, CheckCircle2, X, ArrowRight, Sparkles, 
  Search, SlidersHorizontal, MessageCircle, Star, Briefcase, 
  GraduationCap, Ruler, Languages, ShieldCheck, Quote,
  ChevronRight, Send, Eye, Flame, Gift, HeartHandshake,
  Sun, Zap, BookOpen
} from 'lucide-react'

const DISCOVER_CSS = `
.disc-page {
  background: linear-gradient(180deg, #FFF9FB 0%, #FAFAFA 30%, #FDF6F8 100%);
  font-family: 'Inter', system-ui, sans-serif;
  min-height: 100vh;
  width: 100%;
  position: relative;
}

/* === HIDE ALL SCROLLBARS === */
.disc-page,
.disc-page * {
  scrollbar-width: none !important;
  -ms-overflow-style: none !important;
}
.disc-page *::-webkit-scrollbar {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
}
.disc-page::-webkit-scrollbar {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
}

/* === FLOATING RED HEARTS BACKGROUND === */
.disc-hearts-bg {
  position: fixed;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 0;
}

.floating-heart {
  position: absolute;
  animation: floatUp linear infinite;
  will-change: transform, opacity;
  filter: drop-shadow(0 4px 8px rgba(220, 38, 38, 0.25));
}
.floating-heart svg {
  display: block;
}

@keyframes floatUp {
  0% {
    transform: translateY(110vh) translateX(0) rotate(-15deg) scale(0.4);
    opacity: 0;
  }
  8% { opacity: 1; }
  50% {
    transform: translateY(50vh) translateX(30px) rotate(15deg) scale(1);
    opacity: 0.9;
  }
  92% { opacity: 0.8; }
  100% {
    transform: translateY(-15vh) translateX(-20px) rotate(-25deg) scale(0.6);
    opacity: 0;
  }
}

/* === SPARKLE PARTICLES === */
.sparkle-particle {
  position: absolute;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: radial-gradient(circle, #EF4444, rgba(239,68,68,0.3));
  box-shadow: 0 0 6px rgba(239,68,68,0.6);
  animation: twinkle 2.5s ease-in-out infinite;
}
@keyframes twinkle {
  0%, 100% { opacity: 0.3; transform: scale(0.7); }
  50% { opacity: 1; transform: scale(1.5); }
}

/* === SOFT RED GLOW BLOBS === */
.disc-glow {
  position: fixed;
  border-radius: 50%;
  filter: blur(100px);
  pointer-events: none;
  z-index: 0;
  opacity: 0.35;
}
.glow-1 {
  top: -100px; left: -80px;
  width: 400px; height: 400px;
  background: radial-gradient(circle, #FFB3C6, transparent 70%);
  animation: glowFloat 18s ease-in-out infinite;
}
.glow-2 {
  bottom: 10%; right: -100px;
  width: 450px; height: 450px;
  background: radial-gradient(circle, #FFC2D1, transparent 70%);
  animation: glowFloat 22s ease-in-out infinite reverse;
}
@keyframes glowFloat {
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(40px, -30px) scale(1.1); }
}

/* === PROFILE CARD === */
.disc-profile-card {
  transition: transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.4s ease;
  position: relative;
}
.disc-profile-card:hover {
  transform: translateY(-8px) scale(1.01);
  box-shadow: 0 24px 48px -16px rgba(216,15,69,0.2);
}
.disc-profile-card.top-match {
  border: 1.5px solid rgba(216,15,69,0.15);
}
.disc-profile-card.top-match::after {
  content: '';
  position: absolute;
  inset: -2px;
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(216,15,69,0.1), transparent 50%);
  z-index: -1;
  pointer-events: none;
}

.disc-img-zoom {
  transition: transform 0.8s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.disc-profile-card:hover .disc-img-zoom {
  transform: scale(1.08);
}

/* === HEART PULSE === */
@keyframes heartPulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.15); }
}
.heart-pulse {
  animation: heartPulse 1.8s ease-in-out infinite;
}

/* === SHIMMER TEXT === */
@keyframes shimmer {
  0% { background-position: -200% center; }
  100% { background-position: 200% center; }
}
.shimmer-text {
  background: linear-gradient(90deg, #D80F45 0%, #FF6B9D 25%, #D80F45 50%, #FF6B9D 75%, #D80F45 100%);
  background-size: 200% auto;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: shimmer 3s linear infinite;
}

/* === BUTTONS === */
.btn-romantic {
  background: linear-gradient(135deg, #D80F45 0%, #FF4D7A 50%, #D80F45 100%);
  background-size: 200% auto;
  transition: all 0.4s ease;
  box-shadow: 0 4px 15px rgba(216,15,69,0.3);
  position: relative;
  overflow: hidden;
}
.btn-romantic:hover {
  background-position: right center;
  box-shadow: 0 6px 22px rgba(216,15,69,0.45);
  transform: translateY(-1px);
}
.btn-romantic::before {
  content: '';
  position: absolute;
  top: 0; left: -100%;
  width: 100%; height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
  transition: left 0.6s ease;
}
.btn-romantic:hover::before {
  left: 100%;
}

/* === GLASS CARD === */
.glass-card {
  background: rgba(255, 255, 255, 0.75);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

/* === MATCH RING === */
@keyframes ringPulse {
  0% { box-shadow: 0 0 0 0 rgba(216,15,69,0.4); }
  70% { box-shadow: 0 0 0 10px rgba(216,15,69,0); }
  100% { box-shadow: 0 0 0 0 rgba(216,15,69,0); }
}
.match-ring {
  animation: ringPulse 2s ease-out infinite;
}

/* === INTEREST TAG === */
.interest-tag {
  transition: all 0.25s ease;
}
.interest-tag:hover {
  background: linear-gradient(135deg, #FFF0F4, #FFE6EE);
  color: #D80F45;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(216,15,69,0.12);
}

/* === PHOTO DOTS === */
.photo-dot {
  transition: all 0.3s ease;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(255,255,255,0.5);
}
.photo-dot.active {
  background: white;
  width: 18px;
  border-radius: 3px;
}

/* === ONLINE DOT === */
@keyframes onlinePulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(1.1); }
}
.online-dot {
  animation: onlinePulse 1.5s ease-in-out infinite;
}

/* === ENTRANCE ANIMATIONS === */
@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}
.fade-in-up {
  animation: fadeInUp 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
}

@keyframes fadeInScale {
  from { opacity: 0; transform: scale(0.94); }
  to { opacity: 1; transform: scale(1); }
}
.fade-in-scale {
  animation: fadeInScale 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
}

.stagger-1 { animation-delay: 0.05s; }
.stagger-2 { animation-delay: 0.1s; }
.stagger-3 { animation-delay: 0.15s; }
.stagger-4 { animation-delay: 0.2s; }

/* === GRADIENT BORDER === */
.gradient-border {
  position: relative;
  background: white;
  border-radius: 16px;
}
.gradient-border::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 16px;
  padding: 1.5px;
  background: linear-gradient(135deg, rgba(216,15,69,0.3), rgba(255,107,157,0.1), rgba(216,15,69,0.3));
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
}

/* === BOTTOM CTA === */
.cta-white {
  background: #FFFFFF;
  border: 1.5px solid rgba(216,15,69,0.12);
  box-shadow: 0 12px 40px -12px rgba(216,15,69,0.15);
  position: relative;
  overflow: hidden;
}
.cta-white::before {
  content: '';
  position: absolute;
  top: -50%; left: -50%;
  width: 200%; height: 200%;
  background: conic-gradient(from 0deg, transparent, rgba(216,15,69,0.04), transparent, rgba(255,107,157,0.04), transparent);
  animation: rotateGlow 12s linear infinite;
  pointer-events: none;
}
@keyframes rotateGlow {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* === NO SCROLLBAR === */
.no-scrollbar {
  scrollbar-width: none !important;
  -ms-overflow-style: none !important;
}
.no-scrollbar::-webkit-scrollbar {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
}
`

/* === FLOATING RED HEARTS BACKGROUND === */
function FloatingHearts() {
  const hearts = useMemo(() => {
    return Array.from({ length: 22 }).map((_, i) => {
      const size = 12 + Math.random() * 26
      const duration = 10 + Math.random() * 14
      const delay = Math.random() * 16
      const left = Math.random() * 100
      // Mix of solid red and gradient-like red shades
      const shades = ['#EF4444', '#DC2626', '#F43F5E', '#E11D48', '#F87171']
      const color = shades[Math.floor(Math.random() * shades.length)]
      const opacity = 0.35 + Math.random() * 0.4
      return { id: i, size, duration, delay, left, color, opacity }
    })
  }, [])

  const sparkles = useMemo(() => {
    return Array.from({ length: 30 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      top: Math.random() * 100,
      delay: Math.random() * 3,
      size: 2 + Math.random() * 3,
    }))
  }, [])

  return (
    <>
      <div className="disc-glow glow-1"></div>
      <div className="disc-glow glow-2"></div>

      <div className="disc-hearts-bg">
        {hearts.map(h => (
          <div
            key={h.id}
            className="floating-heart"
            style={{
              left: `${h.left}%`,
              animationDuration: `${h.duration}s`,
              animationDelay: `${h.delay}s`,
              opacity: h.opacity,
              color: h.color,
            }}
          >
            <Heart size={h.size} fill={h.color} strokeWidth={0} />
          </div>
        ))}
        {sparkles.map(s => (
          <div
            key={s.id}
            className="sparkle-particle"
            style={{
              left: `${s.left}%`,
              top: `${s.top}%`,
              animationDelay: `${s.delay}s`,
              width: `${s.size}px`,
              height: `${s.size}px`,
            }}
          />
        ))}
      </div>
    </>
  )
}

const MOCK_PROFILES = [
  {
    id: 1,
    name: 'Aline Uwimana',
    age: 24,
    location: 'Kigali, Rwanda',
    distance: '2 km away',
    match: 94,
    img: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?q=80&w=800&auto=format&fit=crop',
    bio: 'Coffee enthusiast, weekend hiker, and lover of live music. Looking for someone to share sunsets and deep conversations with.',
    tags: ['Music', 'Travel', 'Fitness'],
    occupation: 'Marketing Manager',
    education: 'University of Rwanda',
    height: '5 ft 6 in',
    languages: 'English, Kinyarwanda',
    verified: true,
    lifestyle: 'Active, Social',
    online: true,
    lastActive: 'Active now',
    responseRate: 98,
    personality: 'Adventurous & Warm',
    lookingFor: 'Something real',
    loveLanguage: 'Quality Time',
    icebreaker: 'What is the last song that gave you goosebumps?'
  },
  {
    id: 2,
    name: 'Diane Mukamana',
    age: 25,
    location: 'Kigali, Rwanda',
    distance: '5 km away',
    match: 88,
    img: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=800&auto=format&fit=crop',
    bio: 'Art curator. Always looking for the next great gallery opening. Let us discuss art, life, and everything in between.',
    tags: ['Art', 'Travel', 'Books'],
    occupation: 'Art Curator',
    education: 'School of Arts',
    height: '5 ft 4 in',
    languages: 'English, French',
    verified: true,
    lifestyle: 'Creative, Calm',
    online: false,
    lastActive: '2h ago',
    responseRate: 92,
    personality: 'Thoughtful & Creative',
    lookingFor: 'A genuine connection',
    loveLanguage: 'Deep Conversations',
    icebreaker: 'If your life were a painting, what colors would dominate?'
  },
  {
    id: 3,
    name: 'Grace Niyonsaba',
    age: 27,
    location: 'Nairobi, Kenya',
    distance: '12 km away',
    match: 91,
    img: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=800&auto=format&fit=crop',
    bio: 'Foodie and amateur chef. Let me cook for you. I believe the best memories are made around a dining table.',
    tags: ['Food', 'Cooking', 'Wine'],
    occupation: 'Chef',
    education: 'Culinary Institute',
    height: '5 ft 7 in',
    languages: 'English, Swahili',
    verified: false,
    lifestyle: 'Foodie, Social',
    online: true,
    lastActive: 'Active now',
    responseRate: 89,
    personality: 'Nurturing & Fun',
    lookingFor: 'Someone to share meals with',
    loveLanguage: 'Acts of Service',
    icebreaker: 'What is your comfort food, and what memory is it tied to?'
  },
  {
    id: 4,
    name: 'Sarah Uwera',
    age: 23,
    location: 'Kigali, Rwanda',
    distance: '3 km away',
    match: 85,
    img: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?q=80&w=800&auto=format&fit=crop',
    bio: 'Yoga instructor. Finding balance in life and love. Looking for a grounded partner to share peaceful moments with.',
    tags: ['Yoga', 'Wellness', 'Nature'],
    occupation: 'Yoga Instructor',
    education: 'Wellness Academy',
    height: '5 ft 5 in',
    languages: 'English, Kinyarwanda',
    verified: true,
    lifestyle: 'Wellness, Outdoors',
    online: false,
    lastActive: '5h ago',
    responseRate: 95,
    personality: 'Calm & Grounded',
    lookingFor: 'Peaceful partnership',
    loveLanguage: 'Physical Touch',
    icebreaker: 'What does your perfect Sunday morning look like?'
  },
  {
    id: 5,
    name: 'Claudine Iradukunda',
    age: 26,
    location: 'Kigali, Rwanda',
    distance: '4 km away',
    match: 93,
    img: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?q=80&w=800&auto=format&fit=crop',
    bio: 'Architect by day, stargazer by night. I believe in building dreams — both in concrete and in love. Looking for someone who appreciates quiet moments and big ideas.',
    tags: ['Design', 'Astronomy', 'Coffee'],
    occupation: 'Architect',
    education: 'Kigali Institute of Science',
    height: '5 ft 6 in',
    languages: 'English, Kinyarwanda, French',
    verified: true,
    lifestyle: 'Creative, Thoughtful',
    online: true,
    lastActive: 'Active now',
    responseRate: 96,
    personality: 'Dreamy & Ambitious',
    lookingFor: 'A co-creator of memories',
    loveLanguage: 'Words of Affirmation',
    icebreaker: 'If you could design your dream home, what would it have?'
  }
]

const COMPATIBILITY_TRAITS = [
  { icon: Heart, label: 'Emotional', color: 'text-pink-500' },
  { icon: Sun, label: 'Optimistic', color: 'text-amber-500' },
  { icon: Zap, label: 'Adventurous', color: 'text-orange-500' },
  { icon: BookOpen, label: 'Thoughtful', color: 'text-blue-500' },
]

export default function DiscoverPeople() {
  const [activeFilter, setActiveFilter] = useState('All')
  const [likedProfiles, setLikedProfiles] = useState([])
  const [activePhotoIndex, setActivePhotoIndex] = useState(0)
  const [hoveredCard, setHoveredCard] = useState(null)
  const [showAll, setShowAll] = useState(false)

  const featured = MOCK_PROFILES[0]
  const otherProfiles = MOCK_PROFILES.slice(1)
  const visibleProfiles = showAll ? otherProfiles : otherProfiles.slice(0, 4)

  const toggleLike = (id) => {
    setLikedProfiles(prev => 
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    )
  }

  return (
    <div className="disc-page">
      <style>{DISCOVER_CSS}</style>

      <FloatingHearts />

      <div className="relative mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 py-8 z-10">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 fade-in-up">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FFF0F4] px-3 py-1.5 text-xs font-bold text-[#D80F45] mb-3 shadow-sm shadow-pink-100">
              <Sparkles size={14} className="heart-pulse" /> Discover
            </div>
            <h1 className="text-3xl sm:text-5xl font-serif font-bold text-[#111] leading-tight">
              Find your <span className="italic shimmer-text">perfect match.</span>
            </h1>
            <p className="text-[#666] mt-3 max-w-lg text-sm sm:text-base leading-relaxed">
              Every great love story starts with a hello. Browse profiles of genuine people 
              looking for meaningful connections and something real.
            </p>
            <div className="flex items-center gap-4 mt-4 text-xs text-gray-500">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-green-400 online-dot"></span>
                1,247 online now
              </span>
              <span className="flex items-center gap-1.5">
                <Heart size={12} className="text-[#D80F45] heart-pulse" fill="#D80F45" />
                3,891 matches made this week
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#D80F45] transition" size={18} />
              <input 
                type="text" 
                placeholder="Search by name, interest..." 
                className="pl-10 pr-4 py-2.5 rounded-full border border-gray-200 bg-white text-sm focus:outline-none focus:border-[#D80F45] focus:ring-2 focus:ring-[#D80F45]/10 transition-all w-full md:w-64 shadow-sm"
              />
            </div>
            <button className="p-2.5 rounded-full border border-gray-200 bg-white hover:bg-[#FFF0F4] hover:border-[#F6C4D1] transition text-gray-600 shadow-sm hover:rotate-180 duration-500">
              <SlidersHorizontal size={20} />
            </button>
          </div>
        </div>

        {/* Featured Story Banner */}
        <div className="mb-8 rounded-2xl bg-gradient-to-r from-[#FFF0F4] via-white to-[#FFF5F7] border border-pink-100 p-4 sm:p-5 flex items-center gap-4 overflow-hidden relative fade-in-up">
          <div className="absolute right-0 top-0 text-[120px] text-pink-200/30 font-serif leading-none select-none">"</div>
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#D80F45] to-[#FF6B9D] flex items-center justify-center flex-shrink-0 shadow-lg shadow-pink-200 heart-pulse">
            <HeartHandshake size={22} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-800">Today's love note</p>
            <p className="text-sm text-gray-600 italic truncate">
              "The best relationships begin with honesty, laughter, and a shared cup of coffee."
            </p>
          </div>
          <button className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-[#D80F45] hover:text-[#B8002F] transition whitespace-nowrap group">
            See stories <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Main Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT: Featured Profile */}
          <div className="lg:col-span-5 xl:col-span-4">
            <div className="sticky top-8">
              <div className="gradient-border bg-white rounded-3xl overflow-hidden shadow-[0_12px_40px_rgb(216,15,69,0.08)] fade-in-scale">
                
                <div className="relative h-[420px] group">
                  <img 
                    src={featured.img} 
                    alt={featured.name} 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent"></div>
                  <div className="absolute inset-0 bg-gradient-to-br from-[#D80F45]/10 to-transparent"></div>
                  
                  <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-full text-sm font-bold text-[#D80F45] shadow-lg flex items-center gap-1.5 match-ring">
                    <Flame size={14} fill="#D80F45" /> {featured.match}% Match
                  </div>
                  
                  {featured.online && (
                    <div className="absolute top-4 right-4 bg-green-500/95 backdrop-blur-sm px-2.5 py-1 rounded-full text-xs font-bold text-white flex items-center gap-1.5 shadow-lg">
                      <span className="w-1.5 h-1.5 rounded-full bg-white online-dot"></span>
                      {featured.lastActive}
                    </div>
                  )}

                  <div className="absolute bottom-24 left-1/2 -translate-x-1/2 flex gap-1.5">
                    {[0,1,2,3].map((i) => (
                      <div key={i} className={`photo-dot ${i === activePhotoIndex ? 'active' : ''}`}></div>
                    ))}
                  </div>

                  <div className="absolute bottom-6 left-6 right-6 text-white">
                    <h2 className="text-3xl font-serif font-bold flex items-center gap-2 flex-wrap">
                      {featured.name}, {featured.age}
                      {featured.verified && (
                        <span className="inline-flex items-center gap-1 bg-blue-500/90 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                          <ShieldCheck size={11} /> Verified
                        </span>
                      )}
                    </h2>
                    <p className="flex items-center gap-1.5 text-sm mt-1.5 opacity-90">
                      <MapPin size={14} /> {featured.location} 
                      <span className="opacity-60">•</span> 
                      <span className="opacity-80">{featured.distance}</span>
                    </p>
                  </div>
                </div>
                
                <div className="p-6">
                  <div className="relative pl-4 mb-5">
                    <Quote size={18} className="absolute -left-1 -top-1 text-[#F6C4D1]" fill="#F6C4D1" />
                    <p className="text-gray-700 text-sm leading-relaxed italic">
                      "{featured.bio}"
                    </p>
                  </div>

                  <div className="flex items-center gap-2 mb-5 p-3 rounded-xl bg-gradient-to-r from-[#FFF5F7] to-white border border-pink-50">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#D80F45] to-[#FF6B9D] flex items-center justify-center flex-shrink-0">
                      <Sparkles size={14} className="text-white" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wider font-bold text-[#D80F45]">Personality</p>
                      <p className="text-sm font-semibold text-gray-800 truncate">{featured.personality}</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 mb-5">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Briefcase size={16} className="text-[#D80F45]" /> <span className="truncate">{featured.occupation}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <GraduationCap size={16} className="text-[#D80F45]" /> <span className="truncate">{featured.education}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Ruler size={16} className="text-[#D80F45]" /> {featured.height}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Languages size={16} className="text-[#D80F45]" /> <span className="truncate">{featured.languages}</span>
                    </div>
                  </div>

                  <div className="mb-5">
                    <p className="text-[10px] uppercase tracking-wider font-bold text-gray-400 mb-2">You both value</p>
                    <div className="flex flex-wrap gap-2">
                      {COMPATIBILITY_TRAITS.map(({ icon: Icon, label, color }) => (
                        <span key={label} className="flex items-center gap-1.5 px-2.5 py-1.5 bg-gray-50 rounded-lg text-xs font-medium text-gray-700 border border-gray-100 hover:border-pink-200 hover:bg-pink-50/50 transition cursor-default">
                          <Icon size={12} className={color} /> {label}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-5">
                    {featured.tags.map(tag => (
                      <span key={tag} className="interest-tag px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-semibold cursor-pointer">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2 mb-6 text-xs">
                    <div className="bg-[#FFF5F7] rounded-lg p-2.5 border border-pink-50">
                      <p className="text-[9px] uppercase tracking-wider font-bold text-[#D80F45] mb-0.5">Love language</p>
                      <p className="font-semibold text-gray-800">{featured.loveLanguage}</p>
                    </div>
                    <div className="bg-blue-50/50 rounded-lg p-2.5 border border-blue-100/50">
                      <p className="text-[9px] uppercase tracking-wider font-bold text-blue-500 mb-0.5">Looking for</p>
                      <p className="font-semibold text-gray-800">{featured.lookingFor}</p>
                    </div>
                  </div>

                  <div className="mb-6 p-3 rounded-xl bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-100/50">
                    <p className="text-[10px] uppercase tracking-wider font-bold text-purple-500 mb-1 flex items-center gap-1">
                      <Gift size={11} /> Icebreaker
                    </p>
                    <p className="text-xs text-gray-700 italic">"{featured.icebreaker}"</p>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <button className="flex-1 flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 py-3 rounded-xl font-bold text-sm hover:bg-gray-50 hover:border-gray-300 transition">
                      <X size={18} /> Pass
                    </button>
                    <button 
                      onClick={() => toggleLike(featured.id)}
                      className="flex-1 btn-romantic flex items-center justify-center gap-2 text-white py-3 rounded-xl font-bold text-sm"
                    >
                      <Heart size={18} fill={likedProfiles.includes(featured.id) ? "white" : "none"} /> 
                      {likedProfiles.includes(featured.id) ? 'Liked' : 'Like'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="glass-card rounded-xl p-3 text-center border border-gray-100 hover:border-pink-200 transition">
                  <Eye size={14} className="text-[#D80F45] mx-auto mb-1" />
                  <p className="text-lg font-bold text-gray-900">{featured.responseRate}%</p>
                  <p className="text-[9px] uppercase tracking-wider text-gray-500">Response</p>
                </div>
                <div className="glass-card rounded-xl p-3 text-center border border-gray-100 hover:border-pink-200 transition">
                  <Heart size={14} className="text-[#D80F45] mx-auto mb-1" />
                  <p className="text-lg font-bold text-gray-900">{featured.match}%</p>
                  <p className="text-[9px] uppercase tracking-wider text-gray-500">Match</p>
                </div>
                <div className="glass-card rounded-xl p-3 text-center border border-gray-100 hover:border-pink-200 transition">
                  <Star size={14} className="text-amber-500 mx-auto mb-1" fill="#F59E0B" />
                  <p className="text-lg font-bold text-gray-900">4.9</p>
                  <p className="text-[9px] uppercase tracking-wider text-gray-500">Rating</p>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Feed */}
          <div className="lg:col-span-7 xl:col-span-8">
            
            <div className="flex gap-2 overflow-x-auto pb-4 mb-4 no-scrollbar">
              {['All', 'Online', 'New', 'Nearby', 'Verified', 'Top Match'].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  className={`px-5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all ${
                    activeFilter === filter 
                      ? 'bg-[#111] text-white shadow-lg' 
                      : 'bg-white text-gray-600 border border-gray-200 hover:border-[#D80F45] hover:text-[#D80F45] hover:-translate-y-0.5'
                  }`}
                >
                  {filter === 'Top Match' && <Flame size={12} className="inline mr-1" />}
                  {filter}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Sparkles size={16} className="text-[#D80F45]" />
                People you might connect with
              </h3>
              <span className="text-xs text-gray-500">
                Showing {visibleProfiles.length} of {otherProfiles.length} profiles
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {visibleProfiles.map((profile, idx) => (
                <div 
                  key={profile.id} 
                  onMouseEnter={() => setHoveredCard(profile.id)}
                  onMouseLeave={() => setHoveredCard(null)}
                  className={`disc-profile-card bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm flex flex-col fade-in-up stagger-${(idx % 4) + 1} ${
                    profile.match >= 90 ? 'top-match' : ''
                  }`}
                >
                  <div className="relative h-[260px] overflow-hidden">
                    <img 
                      src={profile.img} 
                      alt={profile.name} 
                      className="disc-img-zoom w-full h-full object-cover"
                    />
                    
                    <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-full text-xs font-bold text-[#D80F45] shadow-sm flex items-center gap-1">
                      {profile.match >= 90 && <Flame size={11} fill="#D80F45" />}
                      {profile.match}% Match
                    </div>
                    
                    {profile.verified && (
                      <div className="absolute top-3 right-3 bg-blue-500 text-white p-1.5 rounded-full shadow-sm">
                        <ShieldCheck size={14} />
                      </div>
                    )}

                    {profile.online && (
                      <div className="absolute bottom-3 right-3 bg-green-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <span className="w-1 h-1 rounded-full bg-white online-dot"></span>
                        Online
                      </div>
                    )}

                    <div className="absolute bottom-3 left-3 bg-black/50 backdrop-blur-sm text-white text-[10px] font-medium px-2 py-0.5 rounded-full flex items-center gap-1">
                      <MapPin size={10} /> {profile.distance}
                    </div>
                  </div>
                  
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-bold text-xl text-gray-900 flex items-center gap-1.5">
                        {profile.name}, {profile.age}
                        {profile.verified && <CheckCircle2 className="text-blue-500 h-4 w-4" />}
                      </h3>
                    </div>
                    <p className="text-sm text-gray-500 flex items-center gap-1 mb-3">
                      <MapPin size={14} /> {profile.location}
                    </p>
                    
                    <div className="inline-flex items-center gap-1 px-2 py-1 bg-gradient-to-r from-pink-50 to-purple-50 rounded-md text-[10px] font-bold text-purple-600 mb-3 self-start border border-purple-100">
                      <Sparkles size={10} /> {profile.personality}
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-gray-600 mb-4">
                      <span className="flex items-center gap-1"><Briefcase size={12} className="text-gray-400"/> {profile.occupation}</span>
                      <span className="flex items-center gap-1"><Ruler size={12} className="text-gray-400"/> {profile.height}</span>
                    </div>

                    <p className="text-sm text-gray-600 line-clamp-2 mb-4 flex-1 leading-relaxed">
                      {profile.bio}
                    </p>

                    <div className={`overflow-hidden transition-all duration-300 ${
                      hoveredCard === profile.id ? 'max-h-24 mb-3' : 'max-h-0'
                    }`}>
                      <div className="p-2.5 rounded-lg bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-100/50">
                        <p className="text-[9px] uppercase tracking-wider font-bold text-purple-500 mb-0.5">Opener</p>
                        <p className="text-xs text-gray-700 italic line-clamp-2">"{profile.icebreaker}"</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100">
                      <button className="p-2.5 rounded-full bg-gray-50 text-gray-600 hover:bg-gray-200 hover:text-gray-800 transition hover:scale-110">
                        <X size={18} />
                      </button>
                      <button 
                        onClick={() => toggleLike(profile.id)}
                        className={`p-2.5 rounded-full transition hover:scale-110 ${
                          likedProfiles.includes(profile.id) 
                            ? 'bg-[#D80F45] text-white shadow-lg shadow-pink-200' 
                            : 'bg-[#FFF0F4] text-[#D80F45] hover:bg-[#FFE6EE]'
                        }`}
                      >
                        <Heart size={18} fill={likedProfiles.includes(profile.id) ? "white" : "currentColor"} />
                      </button>
                      <button className="p-2.5 rounded-full bg-blue-50 text-blue-500 hover:bg-blue-100 transition hover:scale-110">
                        <MessageCircle size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {!showAll && otherProfiles.length > 4 && (
              <div className="mt-8 flex flex-col items-center gap-3">
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <span className="h-px w-8 bg-gray-200"></span>
                  <span className="italic">You've seen 4 of {otherProfiles.length} profiles nearby</span>
                  <span className="h-px w-8 bg-gray-200"></span>
                </div>
                <button 
                  onClick={() => setShowAll(true)}
                  className="group flex items-center gap-2 text-sm font-bold text-white btn-romantic px-8 py-3 rounded-full"
                >
                  Show more profiles 
                  <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </button>
                <p className="text-[10px] text-gray-400 flex items-center gap-1">
                  <Heart size={10} className="text-[#D80F45] heart-pulse" fill="#D80F45" /> 
                  {otherProfiles.length - 4} more {otherProfiles.length - 4 === 1 ? 'person is' : 'people are'} waiting to meet you
                </p>
              </div>
            )}

            {showAll && (
              <div className="mt-8 flex justify-center">
                <button 
                  onClick={() => setShowAll(false)}
                  className="text-xs font-semibold text-gray-500 hover:text-[#D80F45] transition underline underline-offset-4"
                >
                  Show less
                </button>
              </div>
            )}

          </div>
        </div>

        {/* === BOTTOM CTA (WHITE, COMPACT) === */}
        <div className="mt-14 cta-white rounded-2xl p-6 sm:p-8 relative z-10">
          <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#D80F45] to-[#FF6B9D] flex items-center justify-center flex-shrink-0 shadow-lg shadow-pink-200 heart-pulse">
                <Heart size={26} className="text-white" fill="white" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-serif font-bold text-gray-900 mb-1">
                  Your person is out there.
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 max-w-md">
                  Be yourself. The right connection will feel like coming home.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button className="px-5 py-2.5 btn-romantic text-white rounded-full font-bold text-sm">
                Start matching
              </button>
              <button className="px-5 py-2.5 bg-white text-[#D80F45] border border-[#F6C4D1] rounded-full font-bold text-sm hover:bg-[#FFF0F4] transition flex items-center gap-1.5">
                <Send size={13} /> Love note
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}