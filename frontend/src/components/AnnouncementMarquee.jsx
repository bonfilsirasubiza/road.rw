import { useEffect, useState } from 'react'
import { Megaphone, Pause, Play } from 'lucide-react'

function prefersReduced() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * Announcement ticker for the portal. Sits in a 40px card row under the top
 * bar (parent owns the height/background).
 *
 *  - Default: the ticker starts paused so the announcement is stationary and
 *    fully readable; the play/pause control starts or stops the scroll, and it
 *    also pauses on hover / focus (aria-pressed).
 *  - prefers-reduced-motion: the scroll stops completely; one message shows at
 *    a time and cross-fades every 6s instead.
 *  - The message source is unchanged (passed in by the shell).
 */
export default function AnnouncementMarquee({ messages = [], dark = false }) {
  const [hovering, setHovering] = useState(false)
  const [userPaused, setUserPaused] = useState(true)
  const [reduced, setReduced] = useState(prefersReduced)
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => setReduced(e.matches)
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    }
    return undefined
  }, [])

  useEffect(() => {
    if (index >= messages.length) setIndex(0)
  }, [messages.length, index])

  const paused = hovering || userPaused

  // Reduced motion: swap one message at a time, every 6s, ignore when paused.
  useEffect(() => {
    if (!reduced || paused || messages.length <= 1) return undefined
    const id = setInterval(() => setIndex((i) => (i + 1) % messages.length), 6000)
    return () => clearInterval(id)
  }, [reduced, paused, messages.length])

  if (!messages || messages.length === 0) return null

  const scrollAnimate = !reduced && !paused && messages.length > 1
  const looped = [...messages, ...messages]
  const speed = Math.max(16, Math.min(46, messages.length * 7))

  const textCls = dark ? 'text-shell-muted' : 'text-slate-500'
  const iconCls = dark ? 'text-white/40' : 'text-slate-400'
  const dotCls = dark ? 'text-white/20' : 'text-slate-300'
  const btnCls = dark
    ? 'text-shell-muted hover:bg-white/10 hover:text-white'
    : 'text-slate-400 hover:bg-slate-100 hover:text-slate-800'

  return (
    <div
      data-portal-announcement=""
      className="flex h-10 min-w-0 flex-1 items-center gap-2.5"
    >
      <Megaphone className={`h-4 w-4 shrink-0 ${iconCls}`} aria-hidden="true" />
      <div
        className={`relative min-w-0 flex-1 overflow-hidden ${scrollAnimate ? 'rd-marquee-mask' : ''}`}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        onFocusCapture={() => setHovering(true)}
        onBlurCapture={() => setHovering(false)}
      >
        {reduced ? (
          <p key={index} className={`rd-fade-swap truncate text-xs ${textCls}`} aria-hidden="true">
            {messages[index]}
          </p>
        ) : (
          <div
            aria-hidden="true"
            className={scrollAnimate ? 'rd-anim-marquee flex min-w-max items-center' : 'flex min-w-max items-center'}
            style={scrollAnimate ? { animationDuration: `${speed}s` } : undefined}
          >
            {looped.map((message, i) => (
              <span key={i} className={`flex items-center whitespace-nowrap text-xs ${textCls}`}>
                <span className="px-4">{message}</span>
                <span className={`opacity-60 ${dotCls}`}>·</span>
              </span>
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => setUserPaused((p) => !p)}
        aria-pressed={userPaused}
        aria-label={userPaused ? 'Play announcements' : 'Pause announcements'}
        title={userPaused ? 'Play announcements' : 'Pause announcements'}
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info-500 ${btnCls}`}
      >
        {userPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
      </button>
      <p className="sr-only">{`Platform announcements: ${messages.join('. ')}.`}</p>
    </div>
  )
}
