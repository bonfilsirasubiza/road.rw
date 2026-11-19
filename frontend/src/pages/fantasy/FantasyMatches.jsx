import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Ban, Flag, Heart, RefreshCw, Sparkles, X } from 'lucide-react'
import { SectionCard, Skeleton, ErrorState, EmptyState, Button, Badge } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { listMatches, refreshMatches, saveMatch, hideMatch, removeMatch, blockMatch, reportMatch } from '../../api/fantasy'

export default function FantasyMatches() {
  const toast = useToast()
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    listMatches().then(setMatches).catch(setError).finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])

  const onRefresh = async () => {
    setRefreshing(true)
    try {
      const rows = await refreshMatches()
      setMatches(rows)
      toast.success(rows.length ? 'Matches refreshed' : 'No new matches right now')
    } catch (err) {
      toast.error(err?.message || 'Could not refresh matches')
    } finally {
      setRefreshing(false)
    }
  }

  const act = async (fn, id, message) => {
    try {
      await fn(id)
      setMatches((prev) => prev.filter((m) => m.id !== id))
      toast.success(message)
    } catch (err) {
      toast.error(err?.message || 'Could not update this match')
    }
  }

  const onSave = async (id) => {
    try {
      const updated = await saveMatch(id)
      setMatches((prev) => prev.map((m) => (m.id === id ? updated : m)))
      toast.success('Match saved')
    } catch (err) {
      toast.error(err?.message || 'Could not save this match')
    }
  }

  const onReport = async (id) => {
    const reason = window.prompt('What happened? This goes to the safety team.')
    if (!reason) return
    try {
      await reportMatch(id, reason)
      toast.success('Report submitted')
    } catch (err) {
      toast.error(err?.message || 'Could not submit the report')
    }
  }

  return (
    <div className="px-cine-page">
      <section className="px-cine-section" data-px-reveal>
        <SectionCard className="px-cine-card px-cine-card--pad">
          <div className="px-cine-head items-start">
            <div>
              <span className="px-cine-badge">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Suggestions
              </span>
              <h1 className="mt-3 flex items-center gap-2 px-cine-title">Fantasy matches</h1>
              <p className="px-cine-copy mt-2">
                Suggestions are based only on what members voluntarily share. A score is never consent and
                never permission to make contact.
              </p>
            </div>
            <Button loading={refreshing} leftIcon={<RefreshCw className="h-4 w-4" />} onClick={onRefresh}>
              Refresh matches
            </Button>
          </div>
        </SectionCard>
      </section>

      <section className="px-cine-section" data-px-reveal>
        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : error ? (
          <ErrorState className="px-cine-empty" title="Could not load matches" message={error?.message} onRetry={load} />
        ) : matches.length === 0 ? (
          <EmptyState
            className="px-cine-empty"
            icon={Sparkles}
            title="No matches yet"
            description="Complete your profile, add interests and raise visibility above private, then refresh."
            action={<Button onClick={onRefresh} loading={refreshing}>Refresh matches</Button>}
          />
        ) : (
          <div className="px-cine-grid">
            {matches.map((match) => (
              <SectionCard key={match.id} className="px-cine-card px-cine-card--pad">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-50 text-sm font-extrabold text-brand-700">
                    {match.profileImage
                      ? <img src={match.profileImage} alt="" className="h-full w-full object-cover" />
                      : (match.displayName || '?').slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="px-cine-tabs">
                      <Link to={`/member/${match.matchedUserId}`} className="text-sm font-bold text-heading hover:underline">
                        {match.displayName}
                      </Link>
                      <Badge tone="brand">{match.score}%</Badge>
                      {match.status === 'SAVED' && <Badge tone="success">Saved</Badge>}
                    </div>
                    <p className="px-cine-copy mt-1 text-xs">
                      {match.username ? `@${match.username}` : `Member #${match.matchedUserId}`}
                      {match.city ? ` · ${match.city}` : ''}
                    </p>
                    {(match.reasons || []).length > 0 && (
                      <ul className="px-cine-list mt-3">
                        {match.reasons.map((reason, idx) => (
                          <li key={idx} className="px-cine-list-item text-xs text-slate-600">
                            <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-brand-600" aria-hidden="true" /> {reason}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
                <div className="px-cine-tabs mt-4">
                  <Button size="sm" variant="secondary" leftIcon={<Heart className="h-4 w-4" />} onClick={() => onSave(match.id)}>
                    Save
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    leftIcon={<X className="h-4 w-4" />}
                    onClick={() => act(hideMatch, match.id, 'Match hidden')}
                  >
                    Hide
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    leftIcon={<Ban className="h-4 w-4" />}
                    onClick={() => act(blockMatch, match.id, 'Member blocked')}
                  >
                    Block
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    leftIcon={<Flag className="h-4 w-4" />}
                    onClick={() => onReport(match.id)}
                  >
                    Report
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => act(removeMatch, match.id, 'Match removed')}
                  >
                    Remove
                  </Button>
                </div>
              </SectionCard>
            ))}
          </div>
        )}
      </section>

      <SectionCard className="px-cine-card px-cine-card--pad" data-px-reveal>
        <p className="px-cine-copy text-xs">
          Blocking is immediate and hides both people from each other. If someone makes you feel unsafe,
          block them and submit a report — you never owe anyone a response.
        </p>
      </SectionCard>
    </div>
  )
}
