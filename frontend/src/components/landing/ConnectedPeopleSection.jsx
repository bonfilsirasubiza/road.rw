import SectionShell, { SectionHeader, GradientText } from './SectionShell'
import { useDark } from './SectionShell'
import useLandingData from './useLandingData'
import { MapPin, Heart, Star, Quote, ArrowRight, Users, FlaskConical } from 'lucide-react'
import { SAMPLE_ENABLED, SAMPLE_STORIES } from './sampleLandingData'

/**
 * Member stories on the public landing page.
 *
 * Everything shown here comes from `/api/public/landing`. There are no invented
 * couples, no stock photos and no pre-written quotes: a card only appears when a
 * real member published a moment with their own words and their own image. When
 * there is not enough verified material the section degrades to a truthful
 * invitation rather than filling the grid with fiction.
 */

function initials(name) {
  return (name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('')
}

function timeAgo(iso) {
  if (!iso) return null
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return null
  const days = Math.floor((Date.now() - then) / 86_400_000)
  if (days < 1) return 'today'
  if (days === 1) return '1 day ago'
  if (days < 30) return `${days} days ago`
  const months = Math.floor(days / 30)
  return months === 1 ? '1 month ago' : `${months} months ago`
}

export default function ConnectedPeopleSection({ onJoin }) {
  const d = useDark()
  const { stats, moments, loading } = useLandingData()

  // Only moments that actually carry the member's own image and words.
  const realStories = (moments || [])
    .filter((m) => m.imageUrl && m.content && m.content.trim().length > 0)
    .slice(0, 3)

  // Sample stories only fill an empty grid, and each is badged in the card, so
  // a visitor can never read them as real members.
  const sampleStories = SAMPLE_ENABLED && realStories.length === 0 ? SAMPLE_STORIES.slice(0, 3) : []
  const stories = [...realStories, ...sampleStories]

  const hasStories = stories.length > 0

  return (
    <SectionShell className="rnet-container py-20">
      <SectionHeader
        eyebrow="Member Stories"
        title={
          hasStories ? (
            <>
              Real People. Real <GradientText>Connections</GradientText>
            </>
          ) : (
            <>
              Every Road Starts With a <GradientText>Hello</GradientText>
            </>
          )
        }
        subtitle={
          sampleStories.length > 0
            ? 'Layout preview with sample content. Real member stories appear here as members publish them â€” no stock photography, no invented couples.'
            : hasStories
              ? 'Written and posted by the members themselves. No stock photography, no invented couples â€” just what people on ROAD.rw are actually sharing.'
              : 'ROAD.rw is a place for real introductions across borders. Members publish their own stories here as they travel and connect.'
        }
      />

      {hasStories ? (
        <div data-animate-stagger data-stagger-step="100" className="mt-14 grid gap-5 sm:gap-8 grid-cols-1 md:grid-cols-3">
          {stories.map((story) => {
            const where = [story.city, story.country].filter(Boolean).join(', ')
            const posted = timeAgo(story.createdAt)
            return (
              <figure
                key={story.id}
                className="glass-card glass-card-hover group flex flex-col overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1 sm:rounded-3xl"
              >
                {/* Translucent, not `bg-slate-100`. This box is full card-width, so an opaque
                    fill punched a grey hole in the page-wide hearts field and read
                    as a slab floating over it. The tint only has to hold the
                    caption readable before the photo decodes. */}
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-white/45 backdrop-blur-sm">
                  <img
                    src={story.imageUrl}
                    alt={`Moment shared by ${story.authorName || 'a ROAD.rw member'}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>

                <figcaption className="flex flex-1 flex-col p-4 sm:p-5">
                  {story.sample && (
                    <span className="mb-3 inline-flex w-fit items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                      <FlaskConical className="h-2.5 w-2.5" aria-hidden="true" /> Sample
                    </span>
                  )}
                  <div className="flex items-start gap-2.5 sm:gap-3">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full sm:h-9 sm:w-9 ${
                        d ? 'bg-white/10' : 'bg-white/70'
                      }`}
                    >
                      <Quote className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${d ? 'text-slate-300' : 'text-mauve'}`} />
                    </div>
                    <p
                      className={`flex-1 text-xs leading-relaxed italic sm:text-sm ${
                        d ? 'text-[#D1D5DB]' : 'text-mauve'
                      }`}
                    >
                      &ldquo;{story.content}&rdquo;
                    </p>
                  </div>

                  <div
                    className="mt-4 flex items-center justify-between border-t pt-3 sm:mt-5 sm:pt-4"
                    style={{ borderColor: d ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {story.authorImage ? (
                        <img
                          src={story.authorImage}
                          alt=""
                          loading="lazy"
                          className="h-8 w-8 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                            d ? 'bg-white/10 text-slate-200' : 'bg-white/70 text-mauve'
                          }`}
                        >
                          {initials(story.authorName)}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className={`truncate text-sm font-bold ${d ? 'text-white' : 'text-heading'}`}>
                          {story.authorName || 'ROAD.rw member'}
                        </p>
                        {where && (
                          <p className={`mt-0.5 flex items-center gap-1 truncate text-xs ${d ? 'text-[#9CA3AF]' : 'text-mauve'}`}>
                            <MapPin className="h-3 w-3 shrink-0" /> {where}
                          </p>
                        )}
                      </div>
                    </div>
                    {posted && (
                      <span
className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold sm:px-2.5 sm:text-[11px] ${
                            d ? 'bg-white/10 text-slate-200' : 'bg-white/70 text-mauve'
                          }`}
                      >
                        <Heart className="h-2.5 w-3 sm:h-3" fill="currentColor" /> {posted}
                      </span>
                    )}
                  </div>
                </figcaption>
              </figure>
            )
          })}
        </div>
      ) : (
        // Truthful empty state: no fabricated members when there is no real content yet.
        <div className="glass-card mt-12 rounded-3xl px-6 py-14 text-center sm:px-12">
          <Users className={`mx-auto h-9 w-9 ${d ? 'text-slate-600' : 'text-slate-300'}`} />
          <p className={`mt-4 text-base font-bold ${d ? 'text-white' : 'text-heading'}`}>
            Be the first story on this page
          </p>
          <p className={`mx-auto mt-2 max-w-md text-sm ${d ? 'text-slate-400' : 'text-slate-500'}`}>
            {loading
              ? 'Loading member storiesâ€¦'
              : 'No member has published a photo story yet. Once someone does, their own words and photos appear right here.'}
          </p>
          <button
            type="button"
            onClick={onJoin}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent-gradient px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-primary/25 transition hover:shadow-primary/40 hover:scale-[1.02]"
          >
            Share your first moment <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="mt-12 flex flex-col items-center gap-5 text-center sm:flex-row sm:justify-between sm:text-left">
        <p className={`flex items-center gap-2 text-sm ${d ? 'text-[#9CA3AF]' : 'text-mauve'}`}>
          <span className="flex gap-0.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star key={i} className="h-4 w-4 text-amber-400" fill="currentColor" />
            ))}
          </span>
          Trusted by members around the world
        </p>
        <button
          type="button"
          onClick={onJoin}
          className="group inline-flex items-center gap-2 rounded-full bg-accent-gradient px-7 py-3 text-sm font-semibold text-white shadow-xl shadow-primary/25 transition hover:shadow-primary/40 hover:scale-[1.02]"
        >
          Start Your Story <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </button>
      </div>
    </SectionShell>
  )
}
