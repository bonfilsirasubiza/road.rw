import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Bookmark,
  Flag,
  Mail,
  Pencil,
  Archive,
  RotateCcw,
  Users,
  Sparkles,
  AlertTriangle,
} from 'lucide-react'
import { Skeleton, ErrorState, Button, Badge } from '../../components/ui'
import api from '../../api/client'
import {
  archiveExperience,
  expressInterest,
  getExperience,
  inviteMember,
  listInterestsReceived,
  reportExperience,
  restoreExperience,
  saveExperience,
  unsaveExperience,
  withdrawInterest,
} from '../../api/fantasy'
import { useToast } from '../../context/ToastContext'
import {
  INTEREST_POLICY_LABELS,
  PARTICIPATION_LABELS,
  STATUS_LABELS,
  STATUS_TONES,
  VISIBILITY_HELP,
  VISIBILITY_LABELS,
  budgetBand,
  coverAlt,
} from './labels'

const REPORT_REASONS = [
  'Inappropriate or explicit content',
  'Harassment or hate',
  'Spam or scam',
  'Asks for money or payment',
  'Something else',
]

export default function FantasyDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()

  const [exp, setExp] = useState(null)
  const [interests, setInterests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0])
  const [reportDetails, setReportDetails] = useState('')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [invitees, setInvitees] = useState([])
  const [inviteeId, setInviteeId] = useState('')
  const [inviteNote, setInviteNote] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    getExperience(id)
      .then((data) => {
        setExp(data)
        if (data.isOwner) {
          listInterestsReceived(id).then(setInterests).catch(() => setInterests([]))
        }
      })
      .catch(setError)
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const run = async (fn, successMsg) => {
    setBusy(true)
    try {
      await fn()
      if (successMsg) toast.success(successMsg)
      load()
    } catch (e) {
      toast.error(e?.message || 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  const toggleSave = () =>
    run(
      () => (exp.saved ? unsaveExperience(id) : saveExperience(id)),
      exp.saved ? 'Removed from saved' : 'Saved',
    )

  const toggleInterest = () =>
    run(
      () => (exp.interested ? withdrawInterest(id) : expressInterest(id, true)),
      exp.interested ? 'Interest withdrawn' : 'Interest shared with the owner',
    )

  const openInvite = async () => {
    setInviteOpen(true)
    setInviteeId('')
    setInviteNote('')
    try {
      const res = await api.get('/connection')
      const list = res.data?.connections || []
      setInvitees(
        list
          .map((c) => c.otherUser)
          .filter(Boolean)
          .map((u) => ({ id: u.id, name: u.displayName || u.username || `Member ${u.id}` })),
      )
    } catch {
      setInvitees([])
    }
  }

  const sendInvite = async () => {
    if (!inviteeId) return
    setBusy(true)
    try {
      await inviteMember(id, { inviteeId: Number(inviteeId), note: inviteNote || undefined })
      toast.success('Invitation sent')
      setInviteOpen(false)
    } catch (e) {
      toast.error(e?.message || 'Could not send the invitation')
    } finally {
      setBusy(false)
    }
  }

  const submitReport = async () => {
    setBusy(true)
    try {
      await reportExperience(id, { reason: reportReason, details: reportDetails || undefined })
      toast.success('Report submitted. Our team will review it.')
      setReportOpen(false)
      setReportDetails('')
    } catch (e) {
      toast.error(e?.message || 'Could not submit the report')
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-4 px-1 py-6">
        <Skeleton className="h-64 rounded-portal-card" />
        <Skeleton className="h-40 rounded-portal-card" />
      </div>
    )
  }
  if (error || !exp) {
    return (
      <div className="mx-auto w-full max-w-4xl px-1 py-6">
        <ErrorState
          title="Could not load this idea"
          message={error?.message}
          onRetry={() => navigate(0)}
        />
      </div>
    )
  }

  const band = budgetBand(exp.budgetMinFrw, exp.budgetMaxFrw)
  const isOwner = exp.isOwner

  return (
    <div className="mx-auto w-full max-w-4xl px-1 py-4 sm:py-6">
      <Link to="/fantasy" className="text-sm text-brand-600 hover:underline">
        ← Back to Fantasy Centre
      </Link>

      {/* Owner status banners */}
      {isOwner && exp.status === 'PENDING_REVIEW' && (
        <Banner tone="warning" title="Awaiting review">
          This idea is in the moderation queue and will be published once approved.
        </Banner>
      )}
      {isOwner && exp.status === 'REJECTED' && (
        <Banner tone="danger" title="Not approved">
          {exp.moderationReason || 'This idea was not approved.'}
        </Banner>
      )}
      {isOwner && exp.status === 'ARCHIVED' && (
        <Banner tone="neutral" title="Archived">
          This idea is archived. Restore it to make it visible again.
        </Banner>
      )}

      <div className="mt-3 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="overflow-hidden rounded-portal-card bg-white ring-1 ring-line dark:bg-portal-surface-dark dark:ring-portal-line-dark">
            <img
              src={exp.coverImageUrl || undefined}
              alt={coverAlt(exp)}
              onError={(e) => {
                e.currentTarget.style.display = 'none'
              }}
              className="aspect-[16/9] w-full object-cover"
            />
            <div className="p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="brand">{exp.categoryName}</Badge>
                {isOwner && <Badge tone={STATUS_TONES[exp.status]}>{STATUS_LABELS[exp.status]}</Badge>}
                {isOwner && <Badge tone="outline">{VISIBILITY_LABELS[exp.visibility]}</Badge>}
              </div>
              <h1 className="mt-2 text-2xl font-extrabold text-heading">{exp.title}</h1>
              <p className="mt-2 whitespace-pre-wrap text-slate-600 dark:text-slate-300">{exp.description}</p>

              <div className="mt-4 rounded-portal-card bg-slate-50 p-3 dark:bg-portal-surface-muted-dark">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Intended outcome</p>
                <p className="mt-1 text-sm text-heading">{exp.intendedOutcome}</p>
              </div>

              <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Meta label="Participation" value={PARTICIPATION_LABELS[exp.participationType]} />
                {exp.maxParticipants && <Meta label="Max participants" value={String(exp.maxParticipants)} />}
                <Meta label="Who can express interest" value={INTEREST_POLICY_LABELS[exp.interestPolicy]} />
                {exp.locationCity && <Meta label="Location (city)" value={exp.locationCity} />}
                {exp.locationRegion && <Meta label="Region" value={exp.locationRegion} />}
                {band && <Meta label="Estimated budget" value={`${band} (estimate, not a price)`} />}
                {exp.availabilityNote && <Meta label="Availability" value={exp.availabilityNote} />}
                {exp.coverImageUrl === null && <Meta label="Cover image" value="Category default" />}
              </dl>

              {exp.tags?.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {exp.tags.map((t) => (
                    <Badge key={t} tone="neutral">#{t}</Badge>
                  ))}
                </div>
              )}

              <p className="mt-4 text-xs text-slate-400">
                Posted by {exp.ownerName} · {new Date(exp.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          {/* Owner: interested members */}
          {isOwner && (
            <div className="mt-4 rounded-portal-card bg-white p-4 ring-1 ring-line dark:bg-portal-surface-dark dark:ring-portal-line-dark">
              <h2 className="flex items-center gap-2 font-bold text-heading">
                <Users size={16} aria-hidden="true" /> Members interested ({interests.length})
              </h2>
              {interests.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">
                  No visible interest yet. Members choose whether their interest is shown to you.
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {interests.map((i) => (
                    <li key={i.userId} className="flex items-center justify-between text-sm">
                      <Link to={`/member/${i.userId}`} className="font-medium text-brand-600 hover:underline">
                        {i.name}
                      </Link>
                      <span className="text-xs text-slate-400">
                        {i.createdAt ? new Date(i.createdAt).toLocaleDateString() : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <aside className="lg:col-span-1">
          <div className="space-y-3 rounded-portal-card bg-white p-4 ring-1 ring-line dark:bg-portal-surface-dark dark:ring-portal-line-dark">
            {!isOwner && (
              <>
                <Button className="w-full rounded-full" onClick={toggleSave} disabled={busy} leftIcon={<Bookmark size={16} />}>
                  {exp.saved ? 'Saved' : 'Save'}
                </Button>
                <Button
                  variant={exp.interested ? 'secondary' : 'primary'}
                  className="w-full rounded-full"
                  onClick={toggleInterest}
                  disabled={busy}
                  leftIcon={<Sparkles size={16} />}
                >
                  {exp.interested ? 'Withdraw interest' : 'Express interest'}
                </Button>
                <p className="text-xs text-slate-400">
                  Expressing interest never contacts the owner directly and never shares your details.
                </p>
                <Button variant="ghost" className="w-full" onClick={() => setReportOpen(true)} leftIcon={<Flag size={15} />}>
                  Report
                </Button>
              </>
            )}

            {isOwner && (
              <>
                <Button className="w-full rounded-full" onClick={openInvite} disabled={busy} leftIcon={<Mail size={16} />}>
                  Invite someone
                </Button>
                <Link to={`/fantasy/edit/${exp.id}`} className="block">
                  <Button variant="secondary" className="w-full" leftIcon={<Pencil size={15} />}>
                    Edit
                  </Button>
                </Link>
                {exp.status === 'ARCHIVED' ? (
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => run(() => restoreExperience(id), 'Idea restored')}
                    disabled={busy}
                    leftIcon={<RotateCcw size={15} />}
                  >
                    Restore
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => run(() => archiveExperience(id), 'Idea archived')}
                    disabled={busy}
                    leftIcon={<Archive size={15} />}
                  >
                    Archive
                  </Button>
                )}
                <Button
                  variant="ghost"
                  className="w-full"
                  onClick={() => navigate(`/fantasy/invitations`)}
                  leftIcon={<Mail size={15} />}
                >
                  View invitations
                </Button>
              </>
            )}

            <div className="rounded-portal-card bg-slate-50 p-3 text-xs text-slate-500 dark:bg-portal-surface-muted-dark">
              <p className="flex items-center gap-1 font-semibold text-heading">
                <AlertTriangle size={13} aria-hidden="true" /> Good to know
              </p>
              <p className="mt-1">{VISIBILITY_HELP[exp.visibility]}</p>
              <p className="mt-1">
                Budgets are planning estimates only. Gifts, payments or interest never imply consent.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Report modal */}
      {reportOpen && (
        <Modal title="Report this idea" onClose={() => setReportOpen(false)}>
          <label className="block text-sm font-medium text-heading">
            Reason
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-line bg-white px-3 text-sm dark:bg-portal-surface-dark"
            >
              {REPORT_REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label className="mt-3 block text-sm font-medium text-heading">
            Details (optional)
            <textarea
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              maxLength={1000}
              rows={3}
              className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm dark:bg-portal-surface-dark"
            />
          </label>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setReportOpen(false)}>Cancel</Button>
            <Button onClick={submitReport} loading={busy}>Submit report</Button>
          </div>
        </Modal>
      )}

      {/* Invite modal */}
      {inviteOpen && (
        <Modal title="Invite a connection" onClose={() => setInviteOpen(false)}>
          {invitees.length === 0 ? (
            <p className="text-sm text-slate-500">
              You have no connections to invite yet. Connect with someone first.
            </p>
          ) : (
            <>
              <label className="block text-sm font-medium text-heading">
                Member
                <select
                  value={inviteeId}
                  onChange={(e) => setInviteeId(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-line bg-white px-3 text-sm dark:bg-portal-surface-dark"
                >
                  <option value="">Choose a connection…</option>
                  {invitees.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="mt-3 block text-sm font-medium text-heading">
                Short note (optional)
                <textarea
                  value={inviteNote}
                  onChange={(e) => setInviteNote(e.target.value)}
                  maxLength={500}
                  rows={2}
                  placeholder="Add a friendly note"
                  className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm dark:bg-portal-surface-dark"
                />
              </label>
            </>
          )}
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button onClick={sendInvite} disabled={!inviteeId} loading={busy}>Send invitation</Button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function Meta({ label, value }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="text-sm text-heading">{value}</dd>
    </div>
  )
}

function Banner({ tone, title, children }) {
  const tones = {
    warning: 'bg-amber-50 text-amber-800 ring-amber-200',
    danger: 'bg-red-50 text-red-700 ring-red-200',
    neutral: 'bg-slate-50 text-slate-700 ring-slate-200',
  }
  return (
    <div className={`mt-3 rounded-portal-card px-4 py-3 text-sm ring-1 ring-inset ${tones[tone] || tones.neutral}`}>
      <p className="font-bold">{title}</p>
      <p className="mt-0.5 opacity-90">{children}</p>
    </div>
  )
}

function Modal({ title, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-md rounded-portal-card bg-white p-5 shadow-xl dark:bg-portal-surface-dark">
        <h2 className="mb-3 text-lg font-bold text-heading">{title}</h2>
        {children}
      </div>
      <button
        type="button"
        className="absolute inset-0 -z-10 h-full w-full cursor-default"
        aria-label="Close"
        onClick={onClose}
      />
    </div>
  )
}
