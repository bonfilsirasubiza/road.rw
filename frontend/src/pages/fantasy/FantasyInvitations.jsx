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

/**
 * The consent checklist shown before an invitation can be accepted. The
 * backend refuses `accept: true` unless `consentConfirmed` is set, so the
 * accept button stays disabled until this screen is explicitly confirmed.
 */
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
  // The invitation currently parked behind the safety/consent screen.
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
      <div className="mx-auto w-full max-w-4xl space-y-4 px-1 py-6">
        <Skeleton className="h-16 rounded-portal-card" />
        <Skeleton className="h-40 rounded-portal-card" />
        <Skeleton className="h-40 rounded-portal-card" />
      </div>
    )
  }
  if (error) {
    return (
      <div className="mx-auto w-full max-w-4xl px-1 py-6">
        <ErrorState title="Could not load your invitations" message={error?.message} onRetry={load} />
      </div>
    )
  }

  const items = tab === 'received' ? received : sent

  return (
    <div className="mx-auto w-full max-w-4xl px-1 py-4 sm:py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-heading">Invitations</h1>
        <Link to="/fantasy" className="text-sm text-brand-600 hover:underline">
          ← Back to Fantasy Centre
        </Link>
      </header>

      <div className="mt-4">
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
      </div>

      <div className="mt-5 space-y-4">
        {items.length === 0 ? (
          <EmptyState
            icon={Mail}
            title={tab === 'received' ? 'No invitations yet' : 'You have not invited anyone yet'}
            description={
              tab === 'received'
                ? 'When someone invites you to one of their ideas, it will appear here.'
                : 'Invite a connection from any published idea you own.'
            }
          />
        ) : (
          items.map((inv) => (
            <article
              key={inv.id}
              className="rounded-portal-card bg-white p-4 ring-1 ring-line dark:bg-portal-surface-dark dark:ring-portal-line-dark"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Link
                    to={`/fantasy/experience/${inv.experienceId}`}
                    className="font-bold text-heading hover:text-brand-600"
                  >
                    {inv.experienceTitle}
                  </Link>
                  <p className="mt-0.5 text-sm text-slate-500">
                    {tab === 'received' ? (
                      <>
                        From{' '}
                        <Link to={`/member/${inv.inviterId}`} className="font-medium text-brand-600 hover:underline">
                          {inv.inviterName}
                        </Link>
                      </>
                    ) : (
                      <>
                        To{' '}
                        <Link to={`/member/${inv.inviteeId}`} className="font-medium text-brand-600 hover:underline">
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
                <p className="mt-2 whitespace-pre-wrap rounded-portal-card bg-slate-50 p-3 text-sm text-slate-600 dark:bg-portal-surface-muted-dark dark:text-slate-300">
                  “{inv.note}”
                </p>
              )}

              {inv.status === 'PENDING' && inv.expiresAt && (
                <p className="mt-2 flex items-center gap-1 text-xs text-slate-400">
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
                <div className="mt-3 flex flex-wrap items-center gap-2">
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
                    Review & accept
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
                <div className="mt-3">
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
                <div className="mt-3 rounded-portal-card bg-slate-50 p-3 text-xs text-slate-500 dark:bg-portal-surface-muted-dark">
                  <p className="flex items-center gap-1 font-semibold text-heading">
                    <ShieldCheck size={13} aria-hidden="true" /> Safety
                  </p>
                  <p className="mt-1">{inv.safetyNotice}</p>
                </div>
              )}
            </article>
          ))
        )}
      </div>

      {/* Mandatory safety/consent screen — must be confirmed before accepting. */}
      {consentFor && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Safety checklist before accepting"
        >
          <div className="w-full max-w-md rounded-portal-card bg-white p-5 shadow-xl dark:bg-portal-surface-dark">
            <h2 className="flex items-center gap-2 text-lg font-bold text-heading">
              <ShieldCheck size={18} aria-hidden="true" /> Safety & consent
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              You are accepting an invitation to “{consentFor.experienceTitle}” from {consentFor.inviterName}.
              Please read this checklist first.
            </p>

            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              {SAFETY_POINTS.map((point) => (
                <li key={point} className="flex gap-2">
                  <Check size={15} className="mt-0.5 shrink-0 text-green-600" aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <label className="mt-4 flex cursor-pointer items-start gap-2 rounded-portal-card bg-slate-50 p-3 text-sm text-heading ring-1 ring-line dark:bg-portal-surface-muted-dark">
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

            <div className="mt-4 flex justify-end gap-2">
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
