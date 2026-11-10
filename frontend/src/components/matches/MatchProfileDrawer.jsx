import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MapPin, MessageCircle, ShieldCheck, Users, X } from 'lucide-react'
import { resolveMediaUrl } from '../../config/images'
import { fill, matchesCopy } from '../../content/matchesCopy'
import { CONNECT } from '../../utils/connectState'
import SmartImage from '../ui/SmartImage'

const R = 26
const CIRC = 2 * Math.PI * R

function BigRing({ value }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <div className="relative flex h-20 w-20 items-center justify-center" data-testid="match-drawer-compatibility">
      <svg viewBox="0 0 60 60" className="h-20 w-20 -rotate-90" aria-hidden="true">
        <circle cx="30" cy="30" r={R} fill="none" stroke="#F1F1F1" strokeWidth="5" />
        <circle
          cx="30" cy="30" r={R} fill="none" stroke="#E11D2E" strokeWidth="5"
          strokeLinecap="round" strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - pct / 100)}
        />
      </svg>
      <span className="absolute text-sm font-extrabold text-[#B71C2C]">{pct}%</span>
    </div>
  )
}

/**
 * Section 5 — member profile drawer. Slides in from the right with the member's
 * photo, gallery, bio, interests, verification and mutual connections, plus the
 * Connect → Requested → Connected flow with an optional introductory note.
 * Rendered through a portal so the fixed overlay is not clipped by a transformed
 * ancestor.
 */
export default function MatchProfileDrawer({ match, open, onClose, connectState = CONNECT.NONE, connecting = false, onConnect }) {
  const copy = matchesCopy.drawer
  const [note, setNote] = useState('')
  const panelRef = useRef(null)

  useEffect(() => {
    if (!open) { setNote(''); return undefined }
    const onKey = (event) => { if (event.key === 'Escape') onClose?.() }
    document.addEventListener('keydown', onKey)
    panelRef.current?.focus()
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open || !match) return null

  const location = [match.city, match.country].filter(Boolean).join(', ')
  const photo = resolveMediaUrl(match.photoUrl)
  const gallery = match.gallery.filter((g) => g)

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex justify-end bg-black/45"
      data-testid="match-drawer"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose?.() }}
    >
      <section
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${match.name} profile`}
        tabIndex={-1}
        className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-[#FFFFFF] shadow-2xl"
      >
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-slate-100">
          <SmartImage
            src={photo}
            kind="person"
            name={match.name}
            alt={match.name}
            w={800}
            h={600}
            className="h-full w-full"
            imgClassName="object-cover"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent" aria-hidden="true" />
          <button
            type="button"
            data-testid="match-drawer-close"
            onClick={onClose}
            aria-label={copy.close}
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow transition hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-xl font-extrabold tracking-tight text-slate-900">
                  {match.name}{match.age ? `, ${match.age}` : ''}
                </h2>
                {match.verified && <ShieldCheck className="h-5 w-5 shrink-0 text-[#E11D2E]" aria-label={copy.verification} />}
              </div>
              {location && (
                <p className="mt-1 flex items-center gap-1 text-[13px] text-slate-500">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {location}
                </p>
              )}
              <p className="mt-1 text-[12px] font-semibold text-[#B71C2C]">
                {match.isOnline ? matchesCopy.grid.online : matchesCopy.grid.offline}
              </p>
            </div>
            <BigRing value={match.compatibility} />
          </div>

          {match.verified && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#FDECEE] px-3 py-1 text-[12px] font-semibold text-[#B71C2C]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> {copy.verificationHint}
            </p>
          )}

          <section className="mt-5">
            <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{copy.about}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{match.bio || copy.noBio}</p>
          </section>

          {gallery.length > 0 && (
            <section className="mt-5">
              <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{copy.gallery}</h3>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {gallery.map((src, i) => (
                  <SmartImage key={i} src={resolveMediaUrl(src)} kind="person" name={`${match.name} ${i + 1}`} alt="" w={200} h={200} className="aspect-square w-full overflow-hidden rounded-xl" imgClassName="object-cover" />
                ))}
              </div>
            </section>
          )}

          {match.interests.length > 0 && (
            <section className="mt-5">
              <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{copy.interests}</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {match.interests.map((tag) => (
                  <span key={tag} className="rounded-full bg-slate-100 px-2.5 py-1 text-[12px] font-semibold text-slate-600">{tag}</span>
                ))}
              </div>
            </section>
          )}

          <p className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-500">
            <Users className="h-4 w-4" aria-hidden="true" />
            {fill(copy.mutual, { n: match.mutualCount })}
          </p>

          <section className="mt-6 rounded-2xl bg-slate-50 p-4">
            {connectState === CONNECT.CONNECTED ? (
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold text-[#B71C2C]">{copy.connected}</p>
                <button
                  type="button"
                  onClick={() => onConnect?.(match, note, 'message')}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#E11D2E] px-4 text-[13px] font-bold text-white transition hover:bg-[#B71C2C]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" /> {matchesCopy.grid.message}
                </button>
              </div>
            ) : connectState === CONNECT.REQUESTED ? (
              <p className="text-sm font-bold text-slate-500">{copy.requested}</p>
            ) : (
              <>
                <label htmlFor="match-note" className="text-[12px] font-semibold text-slate-600">
                  {copy.noteLabel}
                </label>
                <textarea
                  id="match-note"
                  data-testid="match-drawer-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value.slice(0, 200))}
                  rows={3}
                  maxLength={200}
                  placeholder={copy.notePlaceholder}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-[#E11D2E] focus:outline-none focus:ring-2 focus:ring-[#E11D2E]/20"
                />
                <p className="mt-1 text-right text-[11px] text-slate-400">{fill(copy.noteCounter, { count: note.length })}</p>
                <button
                  type="button"
                  data-testid="match-drawer-connect"
                  disabled={connecting}
                  onClick={() => onConnect?.(match, note)}
                  className="mt-1 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[#E11D2E] text-[13px] font-bold text-white transition hover:bg-[#B71C2C] disabled:opacity-60"
                >
                  {connecting ? copy.sending : copy.send}
                </button>
              </>
            )}
          </section>
        </div>
      </section>
    </div>,
    document.body,
  )
}
