import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { HelpCircle, MessageSquareHeart, ShieldCheck, Sparkles, X } from 'lucide-react'
import api from '../../api/client'
import { SUPPORT_EMAIL } from '../../config'
import { discoverCopy, fill } from '../../content/discoverCopy'
import { useToast } from '../../context/ToastContext'
import useFocusTrap from '../shell/useFocusTrap'
import useFocusReturn from '../shell/useFocusReturn'

const focusRing =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2'

/**
 * Discover help: a floating button that opens a side panel with journey tips, a
 * plain-language explainer of matching, a link to the Safety Center, support
 * contact and a report-a-problem form. The button hides itself while the
 * full-screen story viewer is open (which is detected via the viewer's
 * `data-moment-viewer` marker) so it never floats over a story.
 *
 * Focus is trapped inside the panel while open and restored on close; Escape
 * closes it.
 */
export default function HelpPanel({ open, onOpen, onClose, onStartTour, journey = 'new' }) {
  const copy = discoverCopy.help
  const toast = useToast()
  const titleId = useId()
  const panelRef = useRef(null)
  const launcherRef = useRef(null)
  const [viewerOpen, setViewerOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [fallback, setFallback] = useState(false)

  useFocusTrap(panelRef, open)
  useFocusReturn(open, launcherRef)

  // Watch for the story viewer so the launcher can step out of its way.
  useEffect(() => {
    const check = () => setViewerOpen(Boolean(document.querySelector('[data-moment-viewer]')))
    check()
    const observer = new MutationObserver(check)
    observer.observe(document.body, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const submit = (e) => {
    e.preventDefault()
    if (!message.trim()) {
      setFallback(false)
      toast.error(copy.reportRequired)
      return
    }
    setSending(true)
    setFallback(false)
    api
      .post('/support/report', {
        page: window.location.pathname,
        browser: typeof navigator !== 'undefined' ? navigator.userAgent : '',
        message: message.trim(),
      })
      .then(() => {
        toast.success(copy.reportSent)
        setMessage('')
      })
      .catch(() => setFallback(true))
      .finally(() => setSending(false))
  }

  const journeyTip = copy.journeys[journey] || copy.journeys.new

  return (
    <>
      {!viewerOpen && !open && (
        <button
          type="button"
          ref={launcherRef}
          onClick={onOpen}
          aria-label={copy.open}
          title={copy.open}
          className={`fixed bottom-5 right-5 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-portal-accent text-white shadow-portal-lg transition hover:bg-portal-accent/90 ${focusRing}`}
        >
          <HelpCircle className="h-5 w-5" aria-hidden="true" />
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label={copy.close}
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-slate-950/40"
          />
          <aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className="admin-scroll relative flex h-full w-full max-w-sm flex-col gap-5 overflow-y-auto bg-portal-surface p-5 shadow-portal-lg ring-1 ring-portal-line dark:bg-portal-surface-dark dark:ring-portal-line-dark"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id={titleId} className="text-base font-extrabold text-portal-structure dark:text-slate-100">
                {copy.title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={copy.close}
                className={`flex h-8 w-8 items-center justify-center rounded-full text-portal-structure-500 transition hover:bg-portal-surface-muted dark:text-portal-structure-300 dark:hover:bg-portal-surface-muted-dark ${focusRing}`}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <section>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-portal-structure-400 dark:text-portal-structure-300">
                {copy.journeyTitle}
              </h3>
              <p className="mt-2 text-sm text-portal-structure-600 dark:text-slate-300">{journeyTip}</p>
            </section>

            <section>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-portal-structure-400 dark:text-portal-structure-300">
                {copy.matchingTitle}
              </h3>
              <ul className="mt-2 space-y-1.5">
                {copy.matchingPoints.map((point) => (
                  <li key={point} className="flex gap-2 text-sm text-portal-structure-600 dark:text-slate-300">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-portal-accent" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </section>

            <div className="flex flex-col gap-2">
              <Link to="/safety" className={`flex items-center gap-2 rounded-xl border border-portal-line px-3 py-2.5 text-sm font-semibold text-portal-structure transition hover:border-portal-accent hover:text-portal-accent dark:border-portal-line-dark dark:text-slate-200 ${focusRing}`}>
                <ShieldCheck className="h-4 w-4 text-portal-accent" aria-hidden="true" />
                {copy.safety}
              </Link>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className={`flex items-center gap-2 rounded-xl border border-portal-line px-3 py-2.5 text-sm font-semibold text-portal-structure transition hover:border-portal-accent hover:text-portal-accent dark:border-portal-line-dark dark:text-slate-200 ${focusRing}`}
              >
                <MessageSquareHeart className="h-4 w-4 text-portal-accent" aria-hidden="true" />
                {copy.contact}
              </a>
              <button
                type="button"
                onClick={() => { onClose(); onStartTour?.() }}
                className={`flex items-center gap-2 rounded-xl bg-portal-accent/10 px-3 py-2.5 text-sm font-bold text-portal-accent transition hover:bg-portal-accent/20 ${focusRing}`}
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {copy.takeTour}
              </button>
            </div>

            <section className="rounded-2xl bg-portal-surface-muted p-3 dark:bg-portal-surface-muted-dark">
              <h3 className="text-sm font-bold text-portal-structure dark:text-slate-100">{copy.reportTitle}</h3>
              <form className="mt-3 space-y-2" onSubmit={submit}>
                <label className="block text-[11px] font-semibold text-portal-structure-500 dark:text-portal-structure-300">
                  {copy.reportPage}
                  <input
                    type="text"
                    readOnly
                    value={typeof window !== 'undefined' ? window.location.pathname : ''}
                    className="mt-1 w-full rounded-lg border border-portal-line bg-portal-surface px-2.5 py-1.5 text-xs text-portal-structure-500 dark:border-portal-line-dark dark:bg-portal-surface-dark dark:text-portal-structure-300"
                  />
                </label>
                <label className="block text-[11px] font-semibold text-portal-structure-500 dark:text-portal-structure-300">
                  {copy.reportBrowser}
                  <input
                    type="text"
                    readOnly
                    value={typeof navigator !== 'undefined' ? navigator.userAgent : ''}
                    className="mt-1 w-full truncate rounded-lg border border-portal-line bg-portal-surface px-2.5 py-1.5 text-xs text-portal-structure-500 dark:border-portal-line-dark dark:bg-portal-surface-dark dark:text-portal-structure-300"
                  />
                </label>
                <label className="block text-[11px] font-semibold text-portal-structure-500 dark:text-portal-structure-300">
                  {copy.reportMessage}
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={copy.reportPlaceholder}
                    className="mt-1 w-full resize-none rounded-lg border border-portal-line bg-portal-surface px-2.5 py-1.5 text-xs text-portal-structure dark:border-portal-line-dark dark:bg-portal-surface-dark dark:text-slate-100"
                  />
                </label>
                {fallback && (
                  <p className="text-[11px] font-medium text-portal-accent" role="alert">
                    {fill(copy.reportFallback, { email: SUPPORT_EMAIL })}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={sending}
                  className={`w-full rounded-lg bg-portal-accent px-3 py-2 text-xs font-bold text-white transition hover:bg-portal-accent/90 disabled:opacity-60 ${focusRing}`}
                >
                  {copy.reportSubmit}
                </button>
              </form>
            </section>
          </aside>
        </div>
      )}
    </>
  )
}
