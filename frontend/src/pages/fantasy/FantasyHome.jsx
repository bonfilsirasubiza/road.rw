import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Sparkles, BookOpen, Layers, CalendarDays, Heart, ShieldCheck, Send,
  ArrowRight, Compass, Brain, UserRound, Plus,
} from 'lucide-react'
import { SectionCard, Skeleton, ErrorState, EmptyState, Button, Badge, ProgressBar } from '../../components/ui'
import { getFantasyDashboard } from '../../api/fantasy'

export default function FantasyHome() {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    getFantasyDashboard()
      .then(setData)
      .catch(setError)
      .finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])

  if (loading) {
    return (
      <div className="px-cine-page">
        <Skeleton className="h-28 w-full" />
        <div className="px-cine-grid">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error) {
    return (
      <ErrorState
        className="px-cine-empty"
        title="Could not load your Fantasy Centre"
        message={error?.message || 'Please try again.'}
        onRetry={load}
      />
    )
  }

  const counts = data?.counts || {}
  const profile = data?.profile || {}
  const sections = data?.sections || []
  const completions = Math.min(100, Math.max(0, counts.profileCompleteness ?? profile.completeness ?? 0))

  const stats = [
    { label: 'Saved ideas', value: counts.saved ?? 0, to: '/fantasy/saved', Icon: Heart },
    { label: 'Journal entries', value: counts.journal ?? 0, to: '/fantasy/journal', Icon: BookOpen },
    { label: 'Collections', value: counts.collections ?? 0, to: '/fantasy/collections', Icon: Layers },
    { label: 'Upcoming plans', value: counts.upcomingPlans ?? 0, to: '/fantasy/planner', Icon: CalendarDays },
    { label: 'Matches', value: counts.matches ?? 0, to: '/fantasy/matches', Icon: Sparkles },
    { label: 'Pending invitations', value: counts.pendingInvitations ?? 0, to: '/fantasy/invitations', Icon: Send },
  ]

  return (
    <div className="px-cine-page">
      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-card overflow-hidden">
          <div className="px-cine-split">
            <div className="bg-gradient-to-br from-brand-600 via-brand-500 to-rose-400 p-8 text-white sm:p-10">
              <span className="px-cine-badge border-white/25 bg-white/15 text-white">
                <Heart className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> Adults 18+ · Consent first
              </span>
              <h1 className="px-cine-title mt-4 !text-white">Fantasy Centre</h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/85">
                A private space to explore ideas, keep a journal, plan experiences and discover like-minded adults.
                Nothing is shared unless you choose it.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  leftIcon={<Compass className="h-4 w-4" />}
                  onClick={() => navigate('/fantasy/browse')}
                >
                  Explore ideas
                </Button>
                <Button
                  variant="secondary"
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => navigate('/fantasy/new')}
                >
                  Share an idea
                </Button>
              </div>
            </div>
            <div className="px-cine-media !aspect-auto h-full min-h-[220px]">
              <img
                src="/assets/images/1519671482749-fd09be7ccebf.jpg"
                alt=""
                aria-hidden="true"
                loading="lazy"
              />
            </div>
          </div>

          <div className="px-cine-grid px-cine-card--pad">
            <div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold text-heading">Profile completeness</p>
                <span className="text-sm font-bold text-brand-700">{completions}%</span>
              </div>
              <ProgressBar value={completions} className="mt-2" />
              <p className="px-cine-copy mt-2">
                {completions === 0
                  ? 'Create your fantasy profile to unlock matching.'
                  : completions < 100
                    ? 'Add a few more details so matches are more meaningful.'
                    : 'Your profile is complete. You can pause discovery at any time.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  to="/fantasy/profile"
                  className="px-cine-badge no-underline transition-transform hover:-translate-y-0.5"
                >
                  <UserRound className="h-3.5 w-3.5" aria-hidden="true" /> Edit profile
                </Link>
                <Link
                  to="/fantasy/assistant"
                  className="px-cine-badge no-underline transition-transform hover:-translate-y-0.5"
                >
                  <Brain className="h-3.5 w-3.5" aria-hidden="true" /> Ask the assistant
                </Link>
              </div>
            </div>
            <div className="rounded-[22px] border border-line bg-white/70 p-4 text-xs text-slate-600 backdrop-blur-md">
              <p className="font-bold text-heading">Privacy by default</p>
              <p className="px-cine-copy mt-1">{data?.privacyNotice}</p>
              <p className="mt-3 inline-flex items-center gap-1.5 font-semibold text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Adult-gated · blocks enforced server-side
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-head">
          <div>
            <h2 className="px-cine-title">Your centre at a glance</h2>
            <p className="px-cine-copy">Every number comes from your own private activity.</p>
          </div>
        </div>
        <div className="px-cine-stat-strip">
          {stats.map(({ label, value, to, Icon }) => (
            <Link key={label} to={to} className="group block no-underline">
              <div className="px-cine-stat transition-all duration-300 group-hover:-translate-y-1 group-hover:border-brand-200 group-hover:shadow-[0_20px_40px_-28px_rgba(216,15,69,0.7)]">
                <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-grid px-cine-grid--tight">
          <SectionCard className="px-cine-card px-cine-card--pad">
            <div className="px-cine-head">
              <h2 className="px-cine-title !text-xl">Upcoming plans</h2>
              <Link to="/fantasy/planner" className="px-cine-badge no-underline">Open planner</Link>
            </div>
            <div className="px-cine-list mt-4">
              {(data?.upcomingPlans || []).length === 0 ? (
                <EmptyState
                  className="px-cine-empty"
                  icon={CalendarDays}
                  title="No plans yet"
                  description="Turn an idea into a private plan with a time and a safety check."
                  action={<Button size="sm" onClick={() => navigate('/fantasy/planner')}>Plan an experience</Button>}
                />
              ) : (
                data.upcomingPlans.map((plan) => (
                  <div key={plan.id} className="px-cine-list-item flex-wrap justify-between gap-2">
                    <p className="text-sm font-bold text-heading">{plan.title}</p>
                    <Badge tone={plan.status === 'CONFIRMED' ? 'success' : 'neutral'}>{plan.status}</Badge>
                    <p className="w-full text-xs text-slate-500">
                      {new Date(plan.scheduledAt).toLocaleString()}
                      {plan.location ? ` · ${plan.location}` : ''}
                    </p>
                  </div>
                ))
              )}
            </div>
          </SectionCard>

          <SectionCard className="px-cine-card px-cine-card--pad">
            <div className="px-cine-head">
              <h2 className="px-cine-title !text-xl">Recent journal</h2>
              <Link to="/fantasy/journal" className="px-cine-badge no-underline">Open journal</Link>
            </div>
            <div className="px-cine-list mt-4">
              {(data?.recentJournal || []).length === 0 ? (
                <EmptyState
                  className="px-cine-empty"
                  icon={BookOpen}
                  title="Your journal is private"
                  description="Reflect on what you are curious about. Only you can read it."
                  action={<Button size="sm" onClick={() => navigate('/fantasy/journal')}>Write an entry</Button>}
                />
              ) : (
                data.recentJournal.map((entry) => (
                  <div key={entry.id} className="px-cine-list-item flex-wrap justify-between gap-2">
                    <p className="text-sm font-bold text-heading">{entry.title}</p>
                    <p className="w-full text-xs text-slate-500">
                      {entry.entryDate}{entry.mood ? ` · ${entry.mood}` : ''}
                    </p>
                  </div>
                ))
              )}
            </div>
          </SectionCard>

          <SectionCard className="px-cine-card px-cine-card--pad">
            <div className="px-cine-head">
              <h2 className="px-cine-title !text-xl">Recent matches</h2>
              <Link to="/fantasy/matches" className="px-cine-badge no-underline">See all</Link>
            </div>
            <div className="px-cine-list mt-4">
              {(data?.recentMatches || []).length === 0 ? (
                <EmptyState
                  className="px-cine-empty"
                  icon={Sparkles}
                  title="No matches yet"
                  description="Complete your profile and refresh matches when you are ready."
                  action={<Button size="sm" onClick={() => navigate('/fantasy/matches')}>Go to matches</Button>}
                />
              ) : (
                data.recentMatches.map((match) => (
                  <div key={match.id} className="px-cine-list-item flex-wrap justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-heading">Member #{match.matchedUserId}</p>
                      <p className="text-xs text-slate-500">A score is not consent</p>
                    </div>
                    <Badge tone="brand">{match.score}%</Badge>
                  </div>
                ))
              )}
            </div>
          </SectionCard>
        </div>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <SectionCard className="px-cine-card px-cine-card--pad">
          <div className="px-cine-head">
            <h2 className="px-cine-title !text-xl">All sections</h2>
            <Link to="/fantasy/profile" className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 no-underline hover:underline">
              Start with your profile <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="px-cine-tabs mt-4">
            {sections.map((section) => {
              const target = {
                overview: '/fantasy',
                profile: '/fantasy/profile',
                categories: '/fantasy/browse',
                ideas: '/fantasy/browse',
                saved: '/fantasy/saved',
                journal: '/fantasy/journal',
                collections: '/fantasy/collections',
                planner: '/fantasy/planner',
                matches: '/fantasy/matches',
                invitations: '/fantasy/invitations',
                assistant: '/fantasy/assistant',
                safety: '/fantasy/safety',
                privacy: '/fantasy/safety',
              }[section.key]
              return (
                <Link key={section.key} to={target || '/fantasy'}>
                  {section.label}
                </Link>
              )
            })}
          </div>
        </SectionCard>
      </section>
    </div>
  )
}
