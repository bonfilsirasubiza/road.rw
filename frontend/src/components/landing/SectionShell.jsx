import { useTheme, themes } from '../../theme/ThemeContext'
import Reveal from '../motion/Reveal'
import { useIsLandingHome } from './LandingMotionContext'

export function useDark() {
  const { theme } = useTheme()
  return theme === themes.dark
}

/**
 * Wrapper for every landing section.
 *
 * Animating here means all six marketing sections (About, How It Works,
 * Features, Safety, Experiences, Community) pick up scroll reveals from a
 * single place instead of each opting in. The heading arrives first, then the
 * body staggers in behind it â€” so a section reads as arriving, not as
 * materialising all at once.
 *
 * The `section` stays the outer element (it is the landmark other code and
 * scroll-margin logic rely on); Reveal lives inside it.
 *
 * `landing` switches to the declarative `data-animate` engine and the glass
 * surfaces. It is read from context rather than passed as a prop: these six
 * sections are all rendered by one shared component, and a DOM `closest()`
 * probe would arrive a render too late â€” long enough to flash the wrong reveal.
 * Outside the landing route the flag is false and nothing here changes.
 */
export default function SectionShell({ children, className = '' }) {
  const d = useDark()
  const landing = useIsLandingHome()

  if (landing) {
    return (
      <section className={`rnet-section ${className}`}>
        <div data-animate-stagger data-stagger-step="110">
          {children}
        </div>
      </section>
    )
  }

  return (
    <section data-mk-page className={`${d ? 'text-white' : 'text-heading'} ${className}`}>
      <Reveal dir="up" className="rd-stagger-children">
        {children}
      </Reveal>
    </section>
  )
}

export function SectionEyebrow({ children }) {
  const d = useDark()
  return (
    <span
      data-animate="fade-up"
      className={`text-[10px] font-semibold uppercase tracking-[0.2em] sm:text-xs ${
        d ? 'text-slate-300' : 'text-slate-500'
      }`}
    >
      {children}
    </span>
  )
}

export function SectionTitle({ children, className = '' }) {
  const d = useDark()
  return (
    <h2
      data-animate="blur-in"
      className={`mt-4 font-serif text-3xl font-normal tracking-tight sm:text-4xl lg:text-5xl ${className} ${
        d ? 'text-white' : 'text-heading'
      }`}
    >
      {children}
    </h2>
  )
}

export function GradientText({ children }) {
  return (
    <span className="italic text-slate-500">
      {children}
    </span>
  )
}

export function SectionSubtitle({ children, className = '' }) {
  const d = useDark()
  return (
    <p
      data-animate="fade-up"
      data-delay="120"
      className={`mt-4 text-sm leading-relaxed sm:mt-5 sm:text-base ${className} ${
        d ? 'text-slate-400' : 'text-slate-600'
      }`}
    >
      {children}
    </p>
  )
}

export function SectionHeader({ eyebrow, title, subtitle, center = true }) {
  return (
    <div
      className={`max-w-2xl ${
        center ? 'mx-auto text-center' : ''
      }`}
    >
      <SectionEyebrow>{eyebrow}</SectionEyebrow>
      <SectionTitle>{title}</SectionTitle>
      {subtitle && <SectionSubtitle>{subtitle}</SectionSubtitle>}
    </div>
  )
}

/**
 * Card surface for the section grids.
 *
 * Unchanged markup: on the rose-light landing page `.glass-card` is re-skinned
 * by landing-motion.css, which also makes it tilt and gain a cursor sheen. So
 * the same component serves both surfaces without a prop.
 */
export function Card({ children, hover = true, className = '' }) {
  return (
    <div
      className={`glass-card rounded-2xl p-5 transition-transform sm:rounded-3xl sm:p-7 ${
        hover ? 'glass-card-hover hover:-translate-y-1' : ''
      } ${className}`}
    >
      {children}
    </div>
  )
}

/**
 * Icon badge. The container is always pure white (#FFFFFF) with the icon
 * rendered in the brand colour on top â€” consistent everywhere in the system.
 */
export function RoundIcon({ Icon, className = '' }) {
  return (
    <div
      className={`flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-md shadow-slate-200/60 ring-2 ring-slate-200/80 ring-offset-2 ring-offset-transparent sm:h-14 sm:w-14 ${className}`}
    >
      <Icon className="h-5 w-5 text-slate-700 sm:h-6 sm:w-6" strokeWidth={1.7} />
    </div>
  )
}

/**
 * Bordered, centred media/icon badge for the About column cards.
 *
 * The About tiles read as a wall of paragraphs; giving each one a framed image
 * or icon in the middle of the card breaks the text up and gives the section a
 * human focal point. The rose ring is the same "border style" used by
 * `RoundIcon`, so the two treatments sit together without clashing.
 */
export function CenterBadge({ Icon, image, alt = '' }) {
  return (
    <div className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-white/80 shadow-[0_20px_40px_-10px_rgba(0,0,0,0.05)] sm:h-24 sm:w-24">
      {image ? (
        <img src={image} alt={alt} loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <Icon className="h-8 w-8 text-slate-700 sm:h-9 sm:w-9" strokeWidth={1.6} />
      )}
    </div>
  )
}
