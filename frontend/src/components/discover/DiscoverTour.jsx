import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { discoverCopy, fill } from '../../content/discoverCopy'
import useFocusTrap from '../shell/useFocusTrap'

const focusRing =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent focus-visible:ring-offset-2'

/**
 * First-visit Discover tour: four short steps (search, matches, stories, quick
 * actions). It is skippable, keyboard driven (arrows to move, Escape to skip)
 * and trapped focus while open. On phones the same steps render as a single
 * dismissible list rather than a stepper. Whether it shows at all — once per
 * browser — is the caller's decision; the tour only reports skip/finish.
 */
export default function DiscoverTour({ open, onClose, onFinish }) {
  const copy = discoverCopy.tour
  const steps = copy.steps
  const titleId = useId()
  const panelRef = useRef(null)
  const [step, setStep] = useState(0)
  const [isPhone, setIsPhone] = useState(false)

  useFocusTrap(panelRef, open)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
    const mql = window.matchMedia('(max-width: 640px)')
    const sync = () => setIsPhone(mql.matches)
    sync()
    mql.addEventListener?.('change', sync)
    return () => mql.removeEventListener?.('change', sync)
  }, [])

  useEffect(() => {
    if (open) setStep(0)
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
      else if (e.key === 'ArrowRight') setStep((s) => Math.min(s + 1, steps.length - 1))
      else if (e.key === 'ArrowLeft') setStep((s) => Math.max(s - 1, 0))
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose, steps.length])

  if (!open || typeof document === 'undefined') return null

  const last = step === steps.length - 1
  const advance = () => { if (last) onFinish?.(); else setStep((s) => s + 1) }
  const current = steps[step]

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/60" aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-md rounded-3xl bg-portal-surface p-5 shadow-portal-lg ring-1 ring-portal-line dark:bg-portal-surface-dark dark:ring-portal-line-dark"
      >
        <div className="flex items-start justify-between gap-3">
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

        {isPhone ? (
          <div className="mt-4 space-y-3">
            {steps.map((s) => (
              <div key={s.title}>
                <p className="text-sm font-bold text-portal-structure dark:text-slate-100">{s.title}</p>
                <p className="mt-0.5 text-sm text-portal-structure-600 dark:text-slate-300">{s.body}</p>
              </div>
            ))}
            <button
              type="button"
              onClick={onFinish}
              className={`mt-2 w-full rounded-xl bg-portal-accent px-4 py-2.5 text-sm font-bold text-white transition hover:bg-portal-accent/90 ${focusRing}`}
            >
              {copy.done}
            </button>
          </div>
        ) : (
          <div className="mt-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-portal-accent">
              {fill(copy.stepLabel, { current: step + 1, total: steps.length })}
            </p>
            <h3 className="mt-2 text-lg font-extrabold text-portal-structure dark:text-slate-100">{current.title}</h3>
            <p className="mt-1.5 text-sm text-portal-structure-600 dark:text-slate-300">{current.body}</p>

            <div className="mt-4 flex items-center gap-1.5" aria-hidden="true">
              {steps.map((s, i) => (
                <span
                  key={s.title}
                  className={`h-1.5 rounded-full transition-all ${i === step ? 'w-5 bg-portal-accent' : 'w-1.5 bg-portal-structure-300 dark:bg-portal-line-dark'}`}
                />
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onClose}
                className={`text-sm font-semibold text-portal-structure-500 transition hover:text-portal-accent dark:text-portal-structure-300 ${focusRing}`}
              >
                {copy.skip}
              </button>
              <div className="flex items-center gap-2">
                {step > 0 && (
                  <button
                    type="button"
                    onClick={() => setStep((s) => Math.max(0, s - 1))}
                    className={`rounded-xl border border-portal-line px-4 py-2 text-sm font-bold text-portal-structure transition hover:border-portal-accent hover:text-portal-accent dark:border-portal-line-dark dark:text-slate-200 ${focusRing}`}
                  >
                    {copy.back}
                  </button>
                )}
                <button
                  type="button"
                  onClick={advance}
                  className={`rounded-xl bg-portal-accent px-4 py-2 text-sm font-bold text-white transition hover:bg-portal-accent/90 ${focusRing}`}
                >
                  {last ? copy.done : copy.next}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
