import { Link } from 'react-router-dom'
import { Users, UserPlus, Camera, MapPin, Radio, ArrowRight, Compass } from 'lucide-react'
import SectionShell, { SectionHeader, GradientText } from './SectionShell'
import { useDark } from './SectionShell'
import useLandingData from './useLandingData'
import SampleBadge from './SampleBadge'
import { SAMPLE_ENABLED, SAMPLE_HUB_STATE } from './sampleLandingData'

/**
 * Road City Hubs at a glance.
 *
 * One card per hub showing its live state: how many members live there, how
 * many joined this week, how much they have shared, and whether the hub has an
 * event coming up. Real hubs come from `/api/public/landing`; the sample set is
 * used only when no real hub has members yet, and is badged as sample.
 */

const PALETTE = ['#E11D2E', '#B71C2C', '#9A1522', '#3D3D3D', '#5C5C5C', '#8A8A8A', '#BDBDBD']

function hue(name = '') {
  let hash = 0
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  return PALETTE[hash % PALETTE.length]
}

function Stat({ icon: Icon, value, label }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-500/10 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-200">
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="rd-num">{value}</span>
      <span className="font-medium opacity-75">{label}</span>
    </span>
  )
}

export default function HubStateCards({ onExplore }) {
  const d = useDark()
  const { hubs, hidden } = useLandingData()

  const real = (hubs || [])
    .filter((h) => h && h.name && Number(h.people) > 0)
    .map((h) => ({
      key: h.name,
      sample: false,
      name: h.name,
      country: null,
      people: Number(h.people) || 0,
      newThisWeek: Number(h.newThisWeek) || 0,
      momentsShared: Number(h.momentsShared) || 0,
      openNow: Boolean(h.nextEvent),
      nextEventTitle: h.nextEvent?.title || null,
      nextEventAt: h.nextEvent?.startsAt || null,
    }))

  const sample = SAMPLE_ENABLED && real.length === 0 ? SAMPLE_HUB_STATE : []
  const cards = [...real, ...sample].slice(0, 8)

  if (hidden('layout.showCityHubsSection')) return null

  if (!cards.length) {
    return (
      <SectionShell className="rnet-container py-20">
        <SectionHeader
          eyebrow="Road City Hubs"
          title={<>One Hub Per <GradientText>City</GradientText></>}
          subtitle="Every hub gathers the members, events and businesses of one city. Hubs open where members already are."
        />
        <div className="glass-card mt-12 rounded-3xl px-6 py-14 text-center sm:px-12">
          <Compass className={`mx-auto h-9 w-9 ${d ? 'text-slate-600' : 'text-slate-300'}`} />
          <p className={`mt-4 text-base font-bold ${d ? 'text-white' : 'text-heading'}`}>
            No hubs are live yet
          </p>
          <p className={`mx-auto mt-2 max-w-md text-sm ${d ? 'text-slate-400' : 'text-slate-500'}`}>
            A hub opens as soon as members start living in that city. The first members in a new city
            are what open it.
          </p>
          <button
            type="button"
            onClick={() => onExplore('/hubs')}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent-gradient px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-primary/25 transition hover:shadow-primary/40"
          >
            Open your city <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </SectionShell>
    )
  }

  return (
    <SectionShell className="rnet-container py-20">
      <SectionHeader
        eyebrow="Road City Hubs"
        title={<>Every Road Has a <GradientText>Home City</GradientText></>}
        subtitle="Live state of each hub â€” who is there, who just arrived, what they have been sharing and what is coming up next."
      />

      <div data-animate-stagger data-stagger-step="100" className="mt-14 grid gap-5 sm:grid-cols-2 sm:gap-8 lg:grid-cols-4">
        {cards.map((hub) => {
          const base = hue(hub.name)
          return (
            <article
              key={hub.key || hub.id || hub.name}
              className="glass-card glass-card-hover group relative flex flex-col overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:-translate-y-1 sm:rounded-3xl sm:p-6"
            >
              <div
                className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full blur-3xl transition duration-300"
                style={{ background: base, opacity: d ? 0.16 : 0.14 }}
              />

              <div className="relative flex items-start justify-between gap-2">
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg transition duration-300 group-hover:scale-105"
                  style={{ background: base }}
                >
                  <MapPin className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
                </span>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  {hub.sample && <SampleBadge label="Sample" />}
                  {hub.openNow && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      <Radio className="h-2.5 w-2.5" /> Live
                    </span>
                  )}
                </div>
              </div>

              <h3 className={`relative mt-4 text-lg font-extrabold tracking-tight ${d ? 'text-white' : 'text-heading'}`}>
                ROAD {hub.name}
              </h3>
              {hub.country && (
                <p className={`relative mt-0.5 text-xs ${d ? 'text-slate-400' : 'text-slate-500'}`}>
                  {hub.country}
                </p>
              )}

              <p className={`relative mt-3 flex items-center gap-1.5 text-sm font-semibold ${d ? 'text-[#9CA3AF]' : 'text-mauve'}`}>
                <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="rd-num">
                  {hub.people === 1 ? '1 member' : `${hub.people.toLocaleString()} members`}
                </span>
                {' '}nearby
              </p>

              <div className="relative mt-3 flex flex-wrap gap-2">
                {hub.newThisWeek > 0 && (
                  <Stat icon={UserPlus} value={hub.newThisWeek} label="new this week" />
                )}
                {hub.momentsShared > 0 && (
                  <Stat icon={Camera} value={hub.momentsShared} label="moments" />
                )}
              </div>

              <div
                className="relative mt-4 border-t pt-4"
                style={{ borderColor: d ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}
              >
                {hub.nextEventTitle ? (
                  <>
                    <p className={`text-[10px] font-bold uppercase tracking-[0.16em] ${d ? 'text-slate-400' : 'text-mauve'}`}>
                      Next up
                    </p>
                    <p className={`mt-1 truncate text-sm font-semibold ${d ? 'text-white' : 'text-heading'}`}>
                      {hub.nextEventTitle}
                    </p>
                  </>
                ) : (
                  <p className={`text-xs ${d ? 'text-slate-500' : 'text-mauve'}`}>
                    Nothing scheduled yet
                  </p>
                )}
              </div>

              <button
                type="button"
                // Must call the handler, not pass it: `onClick={onExplore}` handed
                // requireAuth the click event, sanitizeReturnTo rejected it as a
                // non-string, and the guard returned early â€” so this button did
                // nothing at all instead of opening the account prompt.
                onClick={() => onExplore(`/hubs?city=${encodeURIComponent(hub.name)}`)}
                className="relative mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-light transition hover:gap-2.5 hover:text-white"
              >
                Visit this hub <ArrowRight className="h-4 w-4 transition" aria-hidden="true" />
              </button>
            </article>
          )
        })}
      </div>

      <div data-animate="fade-up" className="mt-12 flex flex-col items-center gap-4 text-center">
        <p className={`text-sm ${d ? 'text-slate-400' : 'text-slate-500'}`}>
          {real.length > 0
            ? `${real.length} ${real.length === 1 ? 'hub is' : 'hubs are'} live right now.`
            : 'Showing sample hubs. Sign in to see the hubs you belong to.'}
        </p>
        <button
          type="button"
          onClick={() => onExplore('/hubs')}
          className="group inline-flex items-center gap-2 rounded-full bg-accent-gradient px-7 py-3 text-sm font-semibold text-white shadow-xl shadow-primary/25 transition hover:shadow-primary/40 hover:scale-[1.02]"
        >
          Find your city <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </button>
      </div>
    </SectionShell>
  )
}
