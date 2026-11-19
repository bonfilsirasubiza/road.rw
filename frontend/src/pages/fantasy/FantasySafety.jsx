import { useCallback, useEffect, useState } from 'react'
import { ShieldCheck, Flag, UserRound, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SectionCard, Skeleton, ErrorState, Button, Badge } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { getFantasySafety, acknowledgeFantasySafety } from '../../api/fantasy'

export default function FantasySafety() {
  const toast = useToast()
  const [state, setState] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    getFantasySafety().then(setState).catch(setError).finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])

  const acknowledge = async () => {
    setBusy(true)
    try {
      setState(await acknowledgeFantasySafety())
      toast.success('Safety checklist acknowledged')
    } catch (err) {
      toast.error(err?.message || 'Could not save your acknowledgement')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Skeleton className="h-80 w-full" />
  if (error) return <ErrorState className="px-cine-empty" title="Could not load the Safety Centre" message={error?.message} onRetry={load} />
  if (!state) return null

  return (
    <div className="px-cine-page">
      <section className="px-cine-section" data-px-reveal>
        <SectionCard className="px-cine-card px-cine-card--pad">
          <div className="px-cine-head items-start">
            <div>
              <span className="px-cine-badge">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Consent first
              </span>
              <h1 className="mt-3 flex items-center gap-2 px-cine-title">Fantasy Safety Centre</h1>
              <p className="px-cine-copy mt-2">{state.notice}</p>
            </div>
            <Badge tone={state.acknowledged ? 'success' : 'warning'} dot>
              {state.acknowledged ? 'Checklist acknowledged' : 'Checklist not yet acknowledged'}
            </Badge>
          </div>
        </SectionCard>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <SectionCard className="px-cine-card px-cine-card--pad">
          <h2 className="px-cine-title !text-xl">Before you meet anyone</h2>
          <ul className="px-cine-list mt-4">
            {(state.items || []).map((item, idx) => (
              <li key={idx} className="px-cine-list-item text-sm text-slate-700">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="px-cine-tabs mt-5">
            <Button loading={busy} onClick={acknowledge} leftIcon={<ShieldCheck className="h-4 w-4" />}>
              {state.acknowledged ? 'Acknowledge again' : 'I understand the checklist'}
            </Button>
            {state.acknowledgedAt && (
              <span className="px-cine-copy text-xs">
                Last acknowledged {new Date(state.acknowledgedAt).toLocaleString()}
              </span>
            )}
          </div>
        </SectionCard>
      </section>

      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-grid px-cine-grid--wide">
          <SectionCard className="px-cine-card px-cine-card--pad">
            <h2 className="flex items-center gap-2 px-cine-title !text-xl">
              <UserRound className="h-4 w-4" aria-hidden="true" /> Update your boundaries
            </h2>
            <p className="px-cine-copy mt-2">
              State your limits clearly in your fantasy profile. Matches respect listed boundaries.
            </p>
            <Link
              to="/fantasy/profile"
              className="px-cine-badge mt-4 inline-flex no-underline transition-transform hover:-translate-y-0.5"
            >
              Open my fantasy profile
            </Link>
          </SectionCard>

          <SectionCard className="px-cine-card px-cine-card--pad">
            <h2 className="flex items-center gap-2 px-cine-title !text-xl">
              <Flag className="h-4 w-4" aria-hidden="true" /> Report or block
            </h2>
            <p className="px-cine-copy mt-2">{state.reporting}</p>
            <div className="px-cine-tabs mt-4">
              <Link to="/fantasy/matches" className="px-cine-badge no-underline transition-transform hover:-translate-y-0.5">
                Manage matches
              </Link>
              <Link to="/safety/report" className="px-cine-badge no-underline transition-transform hover:-translate-y-0.5">
                Report a member
              </Link>
            </div>
          </SectionCard>
        </div>
      </section>
    </div>
  )
}
