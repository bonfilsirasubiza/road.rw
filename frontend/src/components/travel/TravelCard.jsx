import { MapPin, ArrowRight, Users } from 'lucide-react'

const TRAVEL_IMAGES = [
  '/assets/images/1469854523086-cc02fe5d8800.jpg',
  '/assets/images/1488646953014-85cb44e25828.jpg',
  '/assets/images/1500534314209-a25ddb2bd429.jpg',
  '/assets/images/1533130061792-64b345e4a833.jpg',
  '/assets/images/1529156069898-49953e39b3ac.jpg',
  '/assets/images/1519677100203-a0e668c92439.jpg',
]

function travelImageFor(id, title) {
  const key = `${title || ''}-${id || ''}`
  let hash = 0
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) >>> 0
  return TRAVEL_IMAGES[hash % TRAVEL_IMAGES.length]
}

/**
 * One warm, photo-led travel card used across the Passport sections
 * (destinations, itineraries, deals). Fixed media aspect + `h-full` flex column
 * keeps every card in a row exactly the same size.
 */
export default function TravelCard({
  id,
  title,
  subtitle,
  badge,
  blurb,
  meta,
  price,
  priceSuffix,
  was,
  image,
  cover,
  actionLabel = 'See more',
  onAction,
  testId = 'travel-card',
  actionTestId,
}) {
  const fallbackImage = travelImageFor(id, title)
  const cardImage = cover || image || fallbackImage

  return (
    <div
      data-testid={testId}
      className="px-cine-card group flex h-full flex-col"
    >
      <div data-card-media className="px-cine-media">
        <img
          src={cardImage}
          alt={title}
          loading="lazy"
          className="absolute inset-0"
          onError={(ev) => {
            if (ev.currentTarget.getAttribute('src') !== fallbackImage) ev.currentTarget.src = fallbackImage
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-900/25 via-transparent to-transparent" aria-hidden="true" />
        {badge && (
          <span className="px-cine-badge absolute left-3 top-3 shadow-sm backdrop-blur">
            {badge}
          </span>
        )}
        {price != null && (
          <span className="px-cine-badge absolute right-3 top-3 shadow-sm backdrop-blur">
            {price > 0 ? `₣${Number(price).toLocaleString('en-US')}${priceSuffix ? ` ${priceSuffix}` : ''}` : 'Free'}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        {subtitle && (
          <span className="px-cine-badge inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" aria-hidden="true" /> {subtitle}
          </span>
        )}
        <h3 className="mt-2 line-clamp-2 min-h-[2.75rem] text-base font-extrabold leading-snug text-slate-900">{title}</h3>
        {blurb && <p className="mt-1 flex-1 text-sm text-slate-600 line-clamp-2">{blurb}</p>}
        {meta && (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
            <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" /> {meta}
          </p>
        )}
        {was != null && (
          <p className="mt-2 text-xs text-slate-400">
            was <span className="line-through">₣{Number(was).toLocaleString('en-US')}</span>
          </p>
        )}
        {onAction && (
          <button
            type="button"
            onClick={onAction}
            data-testid={actionTestId}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E0123F] to-[#B8002F] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-[#D61C38] hover:to-[#9E0027] active:scale-95"
          >
            {actionLabel} <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  )
}
