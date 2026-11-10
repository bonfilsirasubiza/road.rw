import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Heart, Sparkles, MapPin, CheckCircle2, X, ArrowRight, Star,
  Music, Plane, Dumbbell, Palette, BookOpen, Smile, Leaf
} from 'lucide-react'

const DISCOVER_CSS = `
.disc-page {
  background: linear-gradient(135deg, #FFF0F4 0%, #FFE5EC 100%);
  min-height: 100vh;
  font-family: 'Inter', system-ui, sans-serif;
  position: relative;
  padding-bottom: 60px;
  width: 100%;
  overflow-x: hidden;
}

@keyframes float {
  0%, 100% { transform: translateY(0) rotate(0deg); opacity: 0.55; }
  50% { transform: translateY(-22px) rotate(8deg); opacity: 1; }
}
@keyframes softPulse {
  0%, 100% { transform: scale(1); opacity: 0.65; }
  50% { transform: scale(1.15); opacity: 1; }
}
@keyframes heartbeat {
  0%, 100% { transform: scale(1); }
  25% { transform: scale(1.12); }
  50% { transform: scale(0.96); }
  75% { transform: scale(1.06); }
}

.disc-floating-heart {
  position: absolute;
  color: #FF3366;
  animation: float 6s ease-in-out infinite;
  z-index: 0;
  pointer-events: none;
  filter: drop-shadow(0 4px 8px rgba(216,15,69,0.18));
}
.disc-emotion-icon {
  position: absolute;
  color: #D80F45;
  opacity: 0.28;
  pointer-events: none;
  animation: softPulse 5s infinite;
  z-index: 0;
}
.pulse-heart {
  animation: heartbeat 1.8s infinite;
}

/* ——— Cards — reduced height, softer shadow ——— */
.disc-card {
  background: white;
  border-radius: 26px;
  overflow: hidden;
  box-shadow: 0 18px 36px -12px rgba(216,15,69,0.22);
  transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.4s ease;
  position: relative;
  width: 100%;
}
.disc-card:hover {
  transform: translateY(-8px) scale(1.02);
  box-shadow: 0 26px 50px -14px rgba(216,15,69,0.35);
  z-index: 10;
}

/* Center card (lifted) */
.disc-card-center {
  transform: scale(1.04) translateY(-6px);
  z-index: 20;
  box-shadow: 0 28px 55px -16px rgba(216,15,69,0.34);
  border: 1px solid rgba(255,255,255,0.7);
}
.disc-card-center:hover {
  transform: scale(1.07) translateY(-10px);
}

/* Side cards (tilted) */
.disc-card-left {
  transform: rotate(-5deg) translateX(28px) translateY(18px);
  z-index: 10;
}
.disc-card-left:hover {
  transform: rotate(-3deg) translateX(18px) translateY(10px);
}
.disc-card-right {
  transform: rotate(5deg) translateX(-28px) translateY(18px);
  z-index: 10;
}
.disc-card-right:hover {
  transform: rotate(3deg) translateX(-18px) translateY(10px);
}

/* ——— Buttons ——— */
.disc-btn-action {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 16px rgba(0,0,0,0.08);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  cursor: pointer;
  border: none;
}
.disc-btn-action:hover {
  transform: scale(1.12) translateY(-2px);
  box-shadow: 0 12px 24px rgba(216,15,69,0.22);
}
.disc-btn-pass {
  background: white;
  color: #111;
  border: 1px solid #F1DFE5;
}
.disc-btn-like {
  background: linear-gradient(135deg, #FF3366, #D80F45);
  color: white;
  box-shadow: 0 8px 20px rgba(216,15,69,0.35);
}
.disc-btn-like:hover {
  background: linear-gradient(135deg, #FF4D7A, #E01E52);
}

/* ——— Emotion tags ——— */
.emotion-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  background: #FFE5EC;
  color: #B00E3A;
  font-weight: 600;
  font-size: 0.7rem;
  padding: 0.24rem 0.7rem;
  border-radius: 40px;
  transition: all 0.2s;
  white-space: nowrap;
}
.emotion-tag:hover { background: #FFD0DD; }

/* ——— "Becoming" strip ——— */
.becoming-strip {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  background: linear-gradient(120deg, #FFF0F4 0%, #FFD9E4 100%);
  padding: 0.5rem 0.8rem;
  border-radius: 40px;
  margin-top: 0.7rem;
  font-size: 0.68rem;
  font-weight: 500;
  color: #8A1E3C;
  box-shadow: inset 0 1px 3px rgba(255,255,255,0.9);
  line-height: 1.2;
}
.becoming-strip svg { flex-shrink: 0; }

/* ——— Widgets ——— */
.widget-card {
  background: rgba(255,255,255,0.85);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255,255,255,0.7);
  border-radius: 26px;
  box-shadow: 0 15px 30px -12px rgba(216,15,69,0.18);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}
.widget-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 20px 35px -12px rgba(216,15,69,0.28);
}

/* ——— Responsive ——— */
@media (max-width: 1024px) {
  .disc-card-left, .disc-card-right { display: none !important; }
  .disc-card-center {
    position: relative !important;
    transform: none !important;
    margin: 0 auto;
  }
  .disc-card-center:hover { transform: scale(1.02) !important; }
}
`

const MAIN_PROFILE = {
  name: 'Aline Uwimana',
  age: 24,
  location: 'Kigali, Rwanda',
  img: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?q=80&w=800&auto=format&fit=crop',
  tags: [
    { label: 'Music', icon: Music },
    { label: 'Travel', icon: Plane },
    { label: 'Fitness', icon: Dumbbell },
  ],
  becoming: 'Learning photography & becoming a better listener'
}

const LEFT_PROFILE = {
  name: 'Jean Bosco',
  age: 27,
  location: 'Kigali, Rwanda',
  img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=600&auto=format&fit=crop',
  tags: [
    { label: 'Tech', icon: Sparkles },
    { label: 'Sports', icon: Dumbbell },
    { label: 'Music', icon: Music },
  ],
  becoming: 'Building his first startup'
}

const RIGHT_PROFILE = {
  name: 'Diane Mukamana',
  age: 25,
  location: 'Kigali, Rwanda',
  img: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=600&auto=format&fit=crop',
  tags: [
    { label: 'Art', icon: Palette },
    { label: 'Travel', icon: Plane },
    { label: 'Books', icon: BookOpen },
  ],
  becoming: 'Writing her first poetry book'
}

const ONLINE_USERS = [
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=150&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=150&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?q=80&w=150&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1506277886164-e25aa3f4ef7f?q=80&w=150&auto=format&fit=crop'
]

const MATCHES = [
  'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?q=80&w=150&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=150&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=150&auto=format&fit=crop'
]

export default function Discover() {
  const [liked, setLiked] = useState(false)
  const [passed, setPassed] = useState(false)

  return (
    <div className="disc-page">
      <style>{DISCOVER_CSS}</style>

      {/* Floating hearts — emotion layer */}
      <Heart className="disc-floating-heart" size={38} style={{ top: '9%', left: '4%', animationDelay: '0s' }} fill="#FF3366" />
      <Heart className="disc-floating-heart" size={22} style={{ top: '18%', right: '7%', animationDelay: '1s' }} fill="#FF3366" />
      <Heart className="disc-floating-heart" size={28} style={{ bottom: '18%', left: '9%', animationDelay: '2s' }} fill="#FF3366" />
      <Heart className="disc-floating-heart" size={46} style={{ top: '58%', right: '4%', animationDelay: '0.5s' }} fill="#FF3366" />
      <Heart className="disc-floating-heart" size={18} style={{ bottom: '9%', right: '38%', animationDelay: '1.5s' }} fill="#FF3366" />
      <Heart className="disc-floating-heart" size={15} style={{ top: '34%', left: '13%', animationDelay: '0.8s' }} fill="#FF3366" />
      <Heart className="disc-floating-heart" size={13} style={{ top: '48%', left: '7%', animationDelay: '2.5s' }} fill="#FF3366" />
      <Heart className="disc-floating-heart" size={20} style={{ top: '74%', right: '18%', animationDelay: '1.2s' }} fill="#FF3366" />
      <Heart className="disc-floating-heart" size={16} style={{ top: '14%', left: '44%', animationDelay: '3s' }} fill="#FF3366" />
      <Heart className="disc-floating-heart" size={26} style={{ bottom: '28%', right: '33%', animationDelay: '0.2s' }} fill="#FF3366" />

      {/* Emotion accents */}
      <Sparkles className="disc-emotion-icon" size={18} style={{ top: '12%', left: '38%', animationDelay: '0.6s' }} />
      <Sparkles className="disc-emotion-icon" size={14} style={{ top: '66%', right: '26%', animationDelay: '1.4s' }} />
      <Star className="disc-emotion-icon" size={16} style={{ bottom: '22%', left: '22%', animationDelay: '0.9s' }} />
      <Smile className="disc-emotion-icon" size={20} style={{ top: '44%', right: '14%', animationDelay: '2.1s' }} />

      <div className="mx-auto max-w-[1300px] px-4 sm:px-6 lg:px-8 pt-10 relative z-10">

        {/* Header */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF3366] to-[#D80F45] px-4 py-1.5 text-xs font-bold text-white shadow-lg mb-4">
            <Sparkles size={14} /> Discover +
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-[#111] leading-tight font-serif tracking-tight flex items-center gap-4 flex-wrap">
            Find Amazing <span className="text-[#D80F45] italic">People</span>
            <Heart className="pulse-heart text-[#D80F45] h-10 w-10 sm:h-14 sm:w-14" fill="#D80F45" stroke="none" />
          </h1>
          <p className="mt-4 text-lg text-[#444] max-w-xl flex items-center gap-2">
            <Heart size={16} className="text-[#D80F45]" fill="#D80F45" />
            Swipe, connect and build meaningful relationships.
          </p>
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">

          {/* LEFT: Swipe cards */}
          <div className="lg:col-span-8 relative h-[440px] sm:h-[480px] flex items-center justify-center">

            {/* Left card */}
            <div className="disc-card disc-card-left w-[220px] absolute hidden md:block">
              <div className="relative h-[200px]">
                <img src={LEFT_PROFILE.img} alt={LEFT_PROFILE.name} className="w-full h-full object-cover" />
                <div className="absolute top-3 right-3 flex items-center gap-1 bg-white/85 backdrop-blur-sm px-2 py-1 rounded-full text-[10px] font-bold text-green-600">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> Online
                </div>
              </div>
              <div className="p-3.5 bg-white">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm">{LEFT_PROFILE.name}, {LEFT_PROFILE.age}</h3>
                  <CheckCircle2 className="text-blue-500 h-4 w-4" />
                </div>
                <p className="text-[11px] text-gray-500 flex items-center gap-1 mt-1"><MapPin size={11} /> {LEFT_PROFILE.location}</p>
                <div className="flex flex-wrap gap-1 mt-2">
                  {LEFT_PROFILE.tags.map(t => (
                    <span key={t.label} className="emotion-tag"><t.icon size={10} />{t.label}</span>
                  ))}
                </div>
                <div className="becoming-strip">
                  <Leaf size={11} className="text-[#D80F45]" />
                  <span>{LEFT_PROFILE.becoming}</span>
                </div>
                <div className="flex justify-between mt-3">
                  <button className="disc-btn-action disc-btn-pass w-9 h-9"><X size={18} /></button>
                  <button className="disc-btn-action disc-btn-like w-9 h-9"><Heart size={18} fill="currentColor" /></button>
                </div>
              </div>
            </div>

            {/* Center card */}
            <div className="disc-card disc-card-center w-[290px] sm:w-[320px] relative md:absolute z-20">
              <div className="relative h-[260px]">
                <img src={MAIN_PROFILE.img} alt={MAIN_PROFILE.name} className="w-full h-full object-cover" />
                <div className="absolute top-3 right-3 flex items-center gap-1 bg-white/85 backdrop-blur-sm px-3 py-1 rounded-full text-[11px] font-bold text-green-600">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> Online
                </div>
                <div className="absolute bottom-3 left-3 flex gap-2">
                  <Smile size={18} className="text-white drop-shadow-md" />
                  <Heart size={18} className="text-pink-200 drop-shadow-md" fill="#FFB6C1" />
                </div>
              </div>
              <div className="p-4 bg-white">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-lg">{MAIN_PROFILE.name}, {MAIN_PROFILE.age}</h3>
                  <CheckCircle2 className="text-blue-500 h-5 w-5" />
                </div>
                <p className="text-xs text-gray-500 flex items-center gap-1 mt-1"><MapPin size={13} /> {MAIN_PROFILE.location}</p>
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {MAIN_PROFILE.tags.map(t => (
                    <span key={t.label} className="emotion-tag"><t.icon size={11} />{t.label}</span>
                  ))}
                </div>
                <div className="becoming-strip">
                  <Leaf size={12} className="text-[#D80F45]" />
                  <span>{MAIN_PROFILE.becoming}</span>
                </div>
                <div className="flex justify-between mt-4">
                  <button
                    className="disc-btn-action disc-btn-pass"
                    onClick={() => setPassed(true)}
                    aria-label="Pass"
                  >
                    <X size={22} />
                  </button>
                  <button
                    className="disc-btn-action disc-btn-like"
                    onClick={() => setLiked(true)}
                    aria-label="Like"
                  >
                    <Heart size={22} fill={liked ? 'white' : 'currentColor'} />
                  </button>
                </div>
                {(liked || passed) && (
                  <p className="text-[11px] text-center mt-2 font-semibold text-[#D80F45]">
                    {liked ? '❤️ You liked Aline!' : '↩️ Passed — someone better awaits.'}
                  </p>
                )}
              </div>
            </div>

            {/* Right card */}
            <div className="disc-card disc-card-right w-[220px] absolute hidden md:block">
              <div className="relative h-[200px]">
                <img src={RIGHT_PROFILE.img} alt={RIGHT_PROFILE.name} className="w-full h-full object-cover" />
                <div className="absolute top-3 right-3 flex items-center gap-1 bg-white/85 backdrop-blur-sm px-2 py-1 rounded-full text-[10px] font-bold text-green-600">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> Online
                </div>
              </div>
              <div className="p-3.5 bg-white">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm">{RIGHT_PROFILE.name}, {RIGHT_PROFILE.age}</h3>
                  <CheckCircle2 className="text-blue-500 h-4 w-4" />
                </div>
                <p className="text-[11px] text-gray-500 flex items-center gap-1 mt-1"><MapPin size={11} /> {RIGHT_PROFILE.location}</p>
                <div className="flex flex-wrap gap-1 mt-2">
                  {RIGHT_PROFILE.tags.map(t => (
                    <span key={t.label} className="emotion-tag"><t.icon size={10} />{t.label}</span>
                  ))}
                </div>
                <div className="becoming-strip">
                  <Leaf size={11} className="text-[#D80F45]" />
                  <span>{RIGHT_PROFILE.becoming}</span>
                </div>
                <div className="flex justify-between mt-3">
                  <button className="disc-btn-action disc-btn-pass w-9 h-9"><X size={18} /></button>
                  <button className="disc-btn-action disc-btn-like w-9 h-9"><Heart size={18} fill="currentColor" /></button>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Sidebar */}
          <div className="lg:col-span-4 flex flex-col gap-5 w-full max-w-sm mx-auto lg:mx-0">

            {/* Online now */}
            <div className="widget-card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></span>
                  <h3 className="font-bold text-gray-900 text-sm">Online Now</h3>
                </div>
                <Link to="#" className="text-[11px] font-bold text-[#D80F45] flex items-center gap-1 hover:gap-2 transition-all">
                  See all <ArrowRight size={12} />
                </Link>
              </div>
              <div className="flex justify-between gap-2">
                {ONLINE_USERS.map((src, i) => (
                  <div key={i} className="relative">
                    <img src={src} alt="Online user" className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm" />
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></span>
                  </div>
                ))}
              </div>
            </div>

            {/* Premium */}
            <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#FF3366] to-[#D80F45] p-6 text-white shadow-xl shadow-[#D80F45]/30">
              <Heart className="absolute -top-4 -right-4 text-white/20 h-28 w-28 rotate-12" fill="currentColor" />
              <Heart className="absolute bottom-4 right-10 text-white/30 h-7 w-7" fill="currentColor" />
              <Heart className="absolute top-9 right-18 text-white/20 h-5 w-5" fill="currentColor" />
              <div className="relative z-10">
                <h3 className="text-xl font-bold mb-1.5">Upgrade to<br/>Premium</h3>
                <p className="text-xs text-white/90 mb-5 max-w-[190px]">Get more matches, send unlimited likes!</p>
                <button className="bg-white text-[#D80F45] px-5 py-2 rounded-full font-bold text-xs shadow-lg hover:scale-105 transition-transform flex items-center gap-1.5">
                  Go Premium <ArrowRight size={14} />
                </button>
              </div>
            </div>

            {/* Matches */}
            <div className="widget-card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Heart size={16} className="text-[#D80F45]" fill="#D80F45" />
                  <h3 className="font-bold text-gray-900 text-sm">Your Matches</h3>
                </div>
                <Link to="#" className="text-[11px] font-bold text-[#D80F45] flex items-center gap-1 hover:gap-2 transition-all">
                  See all <ArrowRight size={12} />
                </Link>
              </div>
              <div className="flex justify-between gap-2">
                {MATCHES.map((src, i) => (
                  <div key={i} className="relative">
                    <img src={src} alt="Match" className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm" />
                    <div className="absolute -bottom-1 -right-1 bg-[#D80F45] text-white p-1 rounded-full border-2 border-white">
                      <Heart size={9} fill="white" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}