import { useRef, useState } from 'react'
import { Heart } from 'lucide-react'

/* Like / favourite toggle.
 *
 * The tap response is a short scale punch plus two escaping hearts, all driven
 * by a CSS class the component adds for the length of the animation. Deliberately
 * not a re-render per heart: the pseudo-elements are the hearts, so there are no
 * extra nodes to reconcile and nothing to clean up.
 *
 * `aria-pressed` carries the state, and the label announces the current action
 * rather than the current state, which is the convention for a toggle button. */

export default function HeartButton({
  liked,
  onToggle,
  label = 'Save',
  count,
  className = '',
}) {
  const ref = useRef(null)
  const [popping, setPopping] = useState(false)
  const timer = useRef(0)

  const pop = () => {
    setPopping(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setPopping(false), 660)
  }

  const handle = () => {
    pop()
    onToggle?.()
  }

  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={liked}
      aria-label={liked ? `Remove ${label}` : label}
      onClick={handle}
      className={`rnet-mk-heart-btn rnet-press rnet-ripple relative inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors duration-300 ${
        liked
          ? 'border-primary/30 bg-white/70 text-primary'
          : 'border-slate-200 text-slate-600 hover:border-primary/25 hover:text-primary'
      } ${popping ? 'is-popped' : ''} ${className}`}
      /* `--rnet-mk-heart-x` steers the two escaping hearts apart so they do not
         overlap into a single blob. */
      style={{ '--rnet-mk-heart-x': '-16px' }}
    >
      <Heart
        className="rnet-mk-heart-icon h-4 w-4 shrink-0"
        fill={liked ? 'currentColor' : 'none'}
        aria-hidden="true"
      />
      <span>{label}</span>
      {count != null && <span className="rd-num">{count}</span>}
    </button>
  )
}