import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, X, Mail, ShieldCheck, Clock } from 'lucide-react'
import { Skeleton, EmptyState, ErrorState, Button, Badge, Tabs } from '../../components/ui'
import {
  listInvitationsReceived,
  listInvitationsSent,
  respondToInvitation,
  withdrawInvitation,
} from '../../api/fantasy'
import { useToast } from '../../context/ToastContext'

const TABS = [
  { value: 'received', label: 'Received' },
  { value: 'sent', label: 'Sent' },
]

const STATUS_LABELS = {
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  DECLINED: 'Declined',
  WITHDRAWN: 'Withdrawn',
  EXPIRED: 'Expired',
}

const STATUS_TONES = {
  PENDING: 'warning',
  ACCEPTED: 'success',
  DECLINED: 'neutral',
  WITHDRAWN: 'neutral',
  EXPIRED: 'danger',
}

const SAFETY_POINTS = [
  'Meet in a public place for the first time and stay in public spaces you are comfortable with.',
  'Tell a friend where you are going and check in with them before and after.',
  'You can change your mind or leave at any time — consent can be withdrawn at any point.',
  'Gifts, payments or expressions of interest never imply consent.',
]

export default function FantasyInvitations() {
  const [tab, setTab] = useState('received')
  const [received, setReceived] = useState([])
  const [sent, setSent] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [consentFor, setConsentFor] = useState(null)
  const [consentChecked, setConsentChecked] = useState(false)
  const toast = useToast()

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    Promise.all([listInvitationsReceived(), listInvitationsSent()])
      .then(([r, s]) => {
        setReceived(r)
        setSent(s)
      })
      .catch(setError)
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const run = async (fn, msg) => {
    setBusy(true)
    try {
      await fn()
      if (msg) toast.success(msg)
      load()
    } catch (e) {
      toast.error(e?.message || 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  const decline = (inv) =>
    run(() => respondToInvitation(inv.id, { accept: false, consentConfirmed: false }), 'Invitation declined')

  const confirmAccept = async () => {
    if (!consentFor || !consentChecked) return
    const inv = consentFor
    setConsentFor(null)
    setConsentChecked(false)
    await run(
      () => respondToInvitation(inv.id, { accept: true, consentConfirmed: true }),
      'Invitation accepted — it is now in your accepted list',
    )
  }

  const withdraw = (inv) =>
    run(() => withdrawInvitation(inv.id), 'Invitation withdrawn')

  if (loading) {
    return (
      <div className="px-cine-page">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }
  if (error) {
    return (
      <ErrorState className="px-cine-empty" title="Could not load your invitations" message={error?.message} onRetry={load} />
    )
  }

  const items = tab === 'received' ? received : sent

  return (
    <div className="px-cine-page">
      <section className="px-cine-section" data-px-reveal>
        <div className="px-cine-head">
          <div>
            <span className="px-cine-badge">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" /> Invitations
            </span>
            <h1 className="px-cine-title mt-3">Invitations</h1>
          </div>
          <Link to="/fantasy" className="text-sm font-semibold text-brand-700 no-underline hover:underline">
            ← Back to Fantasy Centre
          </Link>
        </div>

        <Tabs tabs={TABS} value={tab} onChange={setTab} className="px-cine-tabs mt-4" />
      </section>

      <section className="px-cine-section" data-px-reveal>
        {items.length === 0 ? (
          <EmptyState
            className="px-cine-empty"
            icon={Mail}
            title={tab === 'received' ? 'No invitations yet' : 'You have not invited anyone yet'}
            description={
              tab === 'received'
                ? 'When someone invites you to one of their ideas, it will appear here.'
                : 'Invite a connection from any published idea you own.'
            }
          />
        ) : (
          <div className="px-cine-list">
            {items.map((inv) => (
              <article key={inv.id} className="px-cine-card px-cine-card--pad">
                <div className="px-cine-head items-start">
                  <div className="min-w-0">
                    <Link
                      to={`/fantasy/experience/${inv.experienceId}`}
                      className="text-base font-bold text-heading hover:underline"
                    >
                      {inv.experienceTitle}
                    </Link>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {tab === 'received' ? (
                        <>
                          From{' '}
                          <Link to={`/member/${inv.inviterId}`} className="font-medium text-brand-700 hover:underline">
                            {inv.inviterName}
                          </Link>
                        </>
                      ) : (
                        <>
                          To{' '}
                          <Link to={`/member/${inv.inviteeId}`} className="font-medium text-brand-700 hover:underline">
                            {inv.inviteeName}
                          </Link>
                        </>
                      )}
                      {' · '}
                      {inv.createdAt ? new Date(inv.createdAt).toLocaleDateString() : ''}
                    </p>
                  </div>
                  <Badge tone={STATUS_TONES[inv.status]}>{STATUS_LABELS[inv.status]}</Badge>
                </div>

                {inv.note && (
                  <p className="px-cine-copy mt-3 whitespace-pre-wrap rounded-[22px] border border-line bg-white/75 p-4 backdrop-blur-md">
                    “{inv.note}”
                  </p>
                )}

                {inv.status === 'PENDING' && inv.expiresAt && (
                  <p className="mt-3 flex items-center gap-1 text-xs text-slate-400">
                    <Clock size={12} aria-hidden="true" />
                    Expires {new Date(inv.expiresAt).toLocaleDateString()}
                  </p>
                )}
                {inv.status === 'ACCEPTED' && inv.consentConfirmedAt && (
                  <p className="mt-2 text-xs text-slate-400">
                    Safety checklist confirmed {new Date(inv.consentConfirmedAt).toLocaleDateString()}
                  </p>
                )}

                {tab === 'received' && inv.status === 'PENDING' && (
                  <div className="px-cine-tabs mt-4">
                    <Button
                      size="sm"
                      className="rounded-full"
                      disabled={busy}
                      leftIcon={<ShieldCheck size={14} />}
                      onClick={() => {
                        setConsentFor(inv)
                        setConsentChecked(false)
                      }}
                    >
                      Review &amp; accept
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      className="rounded-full"
                      disabled={busy}
                      leftIcon={<X size={14} />}
                      onClick={() => decline(inv)}
                    >
                      Decline
                    </Button>
                  </div>
                )}

                {tab === 'sent' && inv.status === 'PENDING' && (
                  <div className="px-cine-tabs mt-4">
                    <Button
                      size="sm"
                      variant="secondary"
                      className="rounded-full"
                      disabled={busy}
                      onClick={() => withdraw(inv)}
                    >
                      Withdraw invitation
                    </Button>
                  </div>
                )}

                {tab === 'received' && (
                  <div className="mt-4 rounded-[22px] border border-line bg-white/75 p-3 text-xs text-slate-500 backdrop-blur-md">
                    <p className="flex items-center gap-1 font-semibold text-heading">
                      <ShieldCheck size={13} aria-hidden="true" /> Safety
                    </p>
                    <p className="px-cine-copy mt-1">{inv.safetyNotice}</p>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {consentFor && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Safety checklist before accepting"
        >
          <div className="px-cine-card w-full max-w-md p-5">
            <h2 className="flex items-center gap-2 px-cine-title !text-xl">
              <ShieldCheck size={18} aria-hidden="true" /> Safety &amp; consent
            </h2>
            <p className="px-cine-copy mt-2">
              You are accepting an invitation to “{consentFor.experienceTitle}” from {consentFor.inviterName}.
              Please read this checklist first.
            </p>

            <ul className="px-cine-list mt-4">
              {SAFETY_POINTS.map((point) => (
                <li key={point} className="px-cine-list-item text-sm text-slate-600">
                  <Check size={15} className="mt-0.5 shrink-0 text-green-600" aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <label className="mt-4 flex cursor-pointer items-start gap-2 rounded-[22px] border border-line bg-white/75 p-3 text-sm text-heading backdrop-blur-md">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-brand-600"
              />
              <span>
                I have read this checklist, I am participating freely, and I understand I can withdraw consent at
                any time.
              </span>
            </label>

            <div className="px-cine-tabs mt-4 justify-end">
              <Button
                variant="ghost"
                onClick={() => {
                  setConsentFor(null)
                  setConsentChecked(false)
                }}
              >
                Cancel
              </Button>
              <Button disabled={!consentChecked || busy} loading={busy} onClick={confirmAccept}>
                Accept invitation
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
