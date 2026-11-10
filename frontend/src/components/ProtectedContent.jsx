import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Eye, Lock, ShieldAlert, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { trustApi } from '../api/trust'

/**
 * Client-side content protection suite for the sensitive surfaces (private
 * messages and member profiles).
 *
 * ## What the platform can and cannot do
 *
 * A web page cannot stop a screenshot. The OS compositor, a second monitor's
 * capture tool, a phone camera or an external camera all read the framebuffer
 * after the browser has drawn it, and no page script runs before that happens.
 * Anything claiming "screenshots are blocked" in a browser is either lying or
 * describing deterrence. So this module implements the strongest set of controls
 * the platform actually supports, and labels itself honestly:
 *
 *   1. **Blank, do not blur — for text.** On any capture signal a protected body
 *      is replaced by an opaque white card. Blurring text is not enough: the
 *      pixels are still in the frame and get captured in their blurred form.
 *   2. **Blank on the signals that matter.** Losing window focus, the tab going
 *      to the background, entering print, and the capture/print hotkeys all
 *      shield the content. Focus loss is the one that catches a real screen
 *      recorder or an alt-tab, and it costs the member nothing.
 *   3. **A privacy screen over the whole surface.** While unfocused the sensitive
 *      route is covered by a heavy frosted layer (`backdrop-blur-2xl`, ~40px) on
 *      a near-opaque tint, so a capture taken mid-defocus is not readable.
 *   4. **Refuse selection, copy, right-click and drag** so the text and media
 *      cannot be lifted out of a protected container.
 *   5. **Watermark with the reader's identity**, tiled diagonally across the
 *      surface, so a copy that does escape is attributable. This is the control
 *      that actually helps after the fact. The embedded email is masked
 *      (`fr***a@ex***e.com`) so a leaked capture shares a handle, never the
 *      full address.
 *   6. **Deter and detect DevTools / screen sharing.** DevTools resizing the
 *      viewport is detected by a window-dimension differential, and a
 *      `getDisplayMedia` call (screen share / recording) locks the session.
 *   7. **Refuse copy/cut out of a secure container and blank page output.**
 *      `copy`/`cut` on a secure subtree are cancelled, and while a guard is
 *      mounted this page prints nothing (`@media print` under `html.rn-capguard`),
 *      so Ctrl+P / "save as PDF" cannot export the surface.
 *
 * What it does not do: stop an OS-level capture, a camera, or a DevTools
 * screenshot taken while the tool is docked and the page is focused. The UI says
 * so where the member can act on it, instead of implying a guarantee the browser
 * cannot make.
 *
 * Normal (unprotected) messages are untouched — they never subscribe to any of
 * this, which is why they keep rendering and sending normally.
 */

const CaptureGuardContext = createContext({
  blocked: false,
  locked: false,
  warning: null,
  reason: null,
  identity: '',
  warn: null,
  arm: () => {},
  release: () => {},
  lock: () => {},
  unlock: () => {},
})

export function useCaptureGuard() {
  return useContext(CaptureGuardContext)
}

const BLOCK_REASON = {
  hidden: 'Content hidden while this tab is in the background.',
  blur: 'Content hidden while ROAD.rw is not the active window.',
  print: 'Content hidden while printing.',
  capture: 'Screenshot, save and print shortcuts are disabled on protected content.',
  devtools: 'Developer tools detected — protected content is hidden.',
  recording: 'Screen sharing or recording detected — this session was locked to protect it.',
}

// Maps a guard reason to the server-recognised event type. The server rejects
// anything outside its allow-list, so this table is the client half of that
// contract.
const REASON_EVENT = {
  hidden: 'TAB_HIDDEN',
  blur: 'WINDOW_BLUR',
  print: 'PRINT_ATTEMPT',
  capture: 'SCREENSHOT_ATTEMPT',
  devtools: 'DEVTOOLS_OPEN',
  recording: 'SCREEN_SHARE',
}

// Same event reported repeatedly (e.g. every focus toggle) is throttled so a
// normal session does not hammer the endpoint.
const REPORT_THROTTLE_MS = 15000

const WARN_MS = 5000
// A docked DevTools panel grows `outerWidth/outerHeight` relative to the
// viewport by more than the browser chrome ever does. The thresholds are
// generous so ordinary window resizing or a zoom change never trips them.
const DEVTOOLS_W = 160
const DEVTOOLS_H = 180

/** Escape a value so it can sit inside the watermark SVG's text node. */
function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]
  ))
}

/** Mask an email so a leaked watermark shares a recognizable handle, never the full address. */
function maskIdentityEmail(email) {
  const at = email.indexOf('@')
  if (at <= 1) return email
  const local = email.slice(0, at)
  const domain = email.slice(at + 1)
  const dot = domain.lastIndexOf('.')
  const tld = dot > 0 ? domain.slice(dot) : ''
  const root = dot > 0 ? domain.slice(0, dot) : domain
  const mask = (s) => (s.length > 2 ? s.slice(0, 2) + '***' + s.slice(-1) : s.slice(0, 1) + '***')
  return `${mask(local)}@${mask(root)}${tld}`
}

/**
 * A single diagonal watermark tile as a data-URI SVG. Tiled as a CSS background
 * it stays cheap no matter how large the protected surface is, and it is
 * captured together with whatever it covers.
 */
function watermarkTile(text) {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='170'>` +
    `<text x='160' y='88' text-anchor='middle' font-family='ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,sans-serif' font-size='13' font-weight='700' letter-spacing='2' fill='rgba(15,23,42,0.10)' transform='rotate(-24 160 85)'>` +
    escapeXml(text) +
    `</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export function CaptureGuardProvider({ children }) {
  const auth = useAuth()
  const [blocked, setBlocked] = useState(false)
  const [locked, setLocked] = useState(false)
  const [warning, setWarning] = useState(null)
  const [reason, setReason] = useState(null)
  const warnTimer = useRef(null)
  const releaseTimer = useRef(null)

  const identity = useMemo(() => {
    const user = auth?.user
    if (!user) return 'ROAD.rw'
    if (user.email) return maskIdentityEmail(user.email)
    return (
      user.username ||
      user.displayName ||
      (user.id != null ? `ROAD.rw ID ${user.id}` : 'ROAD.rw')
    )
  }, [auth?.user])

  // Fire-and-forget telemetry. Detecting a capture attempt is only useful if it
  // reaches the server, so each guard raise (and each copy/right-click inside a
  // secure container) is reported. Failures are swallowed: telemetry must never
  // interfere with the protection itself.
  const lastReport = useRef({})
  const report = useCallback((type, target) => {
    if (!auth?.user) return
    const now = Date.now()
    if (lastReport.current[type] && now - lastReport.current[type] < REPORT_THROTTLE_MS) return
    lastReport.current[type] = now
    try {
      Promise.resolve(
        trustApi.reportSecurityEvent({
          type,
          target: target || null,
          details: { surface: typeof window !== 'undefined' ? window.location.pathname : null },
        })
      ).catch(() => {})
    } catch {
      /* never let telemetry throw into the guard */
    }
  }, [auth?.user])

  const reportReason = useCallback((why) => {
    const type = REASON_EVENT[why]
    if (type) report(type)
  }, [report])

  const arm = useCallback((why, autoReleaseMs = 0) => {
    setBlocked(true)
    if (why) {
      setReason(why)
      setWarning(BLOCK_REASON[why] || why)
      reportReason(why)
      if (warnTimer.current) clearTimeout(warnTimer.current)
      warnTimer.current = setTimeout(() => setWarning(null), WARN_MS)
    }
    if (autoReleaseMs > 0) {
      if (releaseTimer.current) clearTimeout(releaseTimer.current)
      releaseTimer.current = setTimeout(() => {
        setBlocked(false)
        setReason(null)
      }, autoReleaseMs)
    }
  }, [reportReason])

  // Clearing the shield never clears the warning. A shortcut is often followed
  // by the browser's own print/save flow, which blurs and refocuses the window;
  // the message must still be on screen after that round trip, so the banner
  // lives out its own timer instead of being wiped by the very refocus it caused.
  const release = useCallback(() => {
    setBlocked(false)
    setReason(null)
    if (releaseTimer.current) { clearTimeout(releaseTimer.current); releaseTimer.current = null }
  }, [])

  // A lock survives refocus: it is raised by an active screen share/recording
  // and only the member can clear it.
  const lock = useCallback((why) => {
    setLocked(true)
    if (why) {
      setReason(why)
      setWarning(BLOCK_REASON[why] || why)
      reportReason(why)
    }
  }, [reportReason])

  const unlock = useCallback(() => {
    setLocked(false)
    setWarning(null)
    setReason(null)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.classList.add('rn-capguard')
    const onVisibility = () => {
      if (document.hidden) arm('hidden')
      else release()
    }
    const onBlur = () => arm('blur')
    const onFocus = () => release()
    const onBeforePrint = () => arm('print')
    const onAfterPrint = () => release()

    // Every shortcut the spec calls out. `preventDefault` is best-effort for
    // browser-reserved combos (DevTools may still open), which is exactly why
    // the watermark and privacy screen exist alongside the interception.
    const onKeyDown = (e) => {
      const key = (e.key || '').toLowerCase()
      const mod = e.ctrlKey || e.metaKey
      const shift = e.shiftKey
      const alt = e.altKey
      let why = null
      if (key === 'printscreen') why = 'capture'
      else if (key === 'f12') why = 'devtools'
      else if (mod && shift && (key === 'i' || key === 'j' || key === 'c')) why = 'devtools'
      else if (mod && alt && key === 'i') why = 'devtools' // Cmd+Option+I
      else if (mod && key === 'u') why = 'capture' // view source
      else if (mod && key === 's') why = 'capture' // save page
      else if (mod && key === 'p') why = 'capture' // print
      if (why) {
        e.preventDefault()
        e.stopPropagation()
        arm(why, 2500)
      }
    }

    // Right-click and drag are refused only inside a marked secure container, so
    // typing, pasting and normal app affordances elsewhere are untouched.
    const inSecure = (target) =>
      !!(target && target.closest && target.closest('[data-secure]'))
    const onContextMenu = (e) => { if (inSecure(e.target)) { e.preventDefault(); report('CONTEXT_MENU') } }
    const onDragStart = (e) => { if (inSecure(e.target)) { e.preventDefault(); report('DRAG_ATTEMPT') } }
    // `copy`/`cut` share the same scope: they are cancelled inside a secure
    // subtree (the composer and the rest of the app keep working normally).
    const onCopy = (e) => { if (inSecure(e.target)) { e.preventDefault(); report('COPY_ATTEMPT') } }
    const onCut = (e) => { if (inSecure(e.target)) { e.preventDefault(); report('COPY_ATTEMPT') } }

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', onBlur)
    window.addEventListener('focus', onFocus)
    window.addEventListener('beforeprint', onBeforePrint)
    window.addEventListener('afterprint', onAfterPrint)
    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('contextmenu', onContextMenu)
    document.addEventListener('dragstart', onDragStart)
    document.addEventListener('copy', onCopy)
    document.addEventListener('cut', onCut)
    return () => {
      root.classList.remove('rn-capguard')
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('beforeprint', onBeforePrint)
      window.removeEventListener('afterprint', onAfterPrint)
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('contextmenu', onContextMenu)
      document.removeEventListener('dragstart', onDragStart)
      document.removeEventListener('copy', onCopy)
      document.removeEventListener('cut', onCut)
      if (warnTimer.current) clearTimeout(warnTimer.current)
      if (releaseTimer.current) clearTimeout(releaseTimer.current)
    }
  }, [arm, release, report])

  // DevTools detection via window-dimension differential. Guarded against
  // headless contexts where `outerWidth/outerHeight` are 0, and debounced so a
  // single layout tick never raises a false alarm.
  useEffect(() => {
    let hits = 0
    const check = () => {
      const ow = window.outerWidth
      const oh = window.outerHeight
      if (!ow || !oh) return
      const wide = ow - window.innerWidth > DEVTOOLS_W
      const tall = oh - window.innerHeight > DEVTOOLS_H
      hits = wide || tall ? hits + 1 : 0
      if (hits >= 2) arm('devtools', 6000)
    }
    const id = setInterval(check, 1000)
    return () => clearInterval(id)
  }, [arm])

  // Screen-share / recording deterrence: wrap `getDisplayMedia` so a capture
  // attempt locks the session instead of streaming protected content.
  useEffect(() => {
    const md = navigator.mediaDevices
    if (!md || typeof md.getDisplayMedia !== 'function') return
    const original = md.getDisplayMedia
    try {
      md.getDisplayMedia = function wrapped(...args) {
        lock('recording')
        return original.apply(this, args)
      }
    } catch {
      return
    }
    return () => {
      try { md.getDisplayMedia = original } catch { /* best effort */ }
    }
  }, [lock])

  const value = useMemo(
    () => ({ blocked, locked, warning, reason, identity, warn: setWarning, arm, release, lock, unlock }),
    [blocked, locked, warning, reason, identity, arm, release, lock, unlock]
  )

  return <CaptureGuardContext.Provider value={value}>{children}</CaptureGuardContext.Provider>
}

/**
 * The diagonal, tiled identity watermark that sits over a secure surface.
 * Pointer-transparent, so it never intercepts a click, and placed inside a
 * `relative` parent that does not scroll.
 */
export function SecurityWatermark({ label, className = '' }) {
  const { identity } = useCaptureGuard()
  const text = label || identity || 'ROAD.rw'
  const src = useMemo(() => watermarkTile(text), [text])
  return (
    <div
      aria-hidden="true"
      data-testid="security-watermark"
      className={`pointer-events-none absolute inset-0 z-20 select-none ${className}`}
      style={{ backgroundImage: `url("${src}")`, backgroundRepeat: 'repeat', backgroundSize: '320px 170px' }}
    />
  )
}

/** The security warning banner surfaced at the top of the viewport. */
export function SecurityBanner() {
  const { warning } = useCaptureGuard()
  if (!warning) return null
  return (
    <div
      role="alert"
      aria-live="assertive"
      data-testid="security-banner"
      className="fixed left-1/2 top-4 z-[120] flex max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 shadow-lg"
    >
      <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{warning}</span>
    </div>
  )
}

/**
 * The full-screen privacy screen shown while the surface is unfocused or locked.
 * A heavy blur on a near-opaque tint: the blur satisfies the "obscure on
 * defocus" control, the tint makes it genuinely unreadable in a capture taken
 * during the transition.
 */
export function SecurityShield() {
  const { blocked, locked, warning, unlock } = useCaptureGuard()
  const active = blocked || locked
  return (
    <>
      <SecurityBanner />
      {active && (
        <div
          data-testid="security-shield"
          role="alertdialog"
          aria-modal="true"
          aria-label="Protected content hidden"
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/80 backdrop-blur-2xl"
        >
          <div className="mx-4 max-w-sm rounded-2xl bg-white/95 p-6 text-center shadow-2xl ring-1 ring-slate-200">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900/5 text-slate-500">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-bold text-slate-900">Protected content hidden</p>
            <p className="mt-1 text-xs text-slate-500">
              {warning || 'This view is hidden while ROAD.rw is not the active window.'}
            </p>
            {locked && (
              <button
                type="button"
                onClick={unlock}
                className="mt-4 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary/90"
              >
                Continue
              </button>
            )}
          </div>
        </div>
      )}
    </>
  )
}

/** The opaque white substitute shown whenever protected text must not be on screen. */
function BlockedCard({ label, compact }) {
  return (
    <div
      className={`flex items-center gap-2 rounded-lg bg-white text-slate-500 ring-1 ring-slate-200 ${
        compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2.5 text-xs'
      }`}
      aria-hidden="true"
    >
      <Lock className={compact ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'} />
      <span className="truncate font-medium">{label}</span>
    </div>
  )
}

/**
 * Renders one protected message body.
 *
 * `viewerLabel` is what gets stamped into the watermark, so a leak is
 * attributable rather than anonymous.
 */
export function ProtectedMessage({ revealed, blocked, children, viewerLabel, tone = 'peer' }) {
  if (blocked) return <BlockedCard label="Content hidden — return to ROAD.rw to view" />

  if (!revealed) return <BlockedCard label="Protected message — reveal to read" />

  return (
    <div
      className="relative select-none"
      style={{ WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none' }}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      {children}
      {/* Attribution layer. Sits above the text so it is captured with it,
          ignores pointer events, and is clipped to the bubble. */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 flex select-none items-center justify-center overflow-hidden ${
          tone === 'mine' ? 'text-white/25' : 'text-slate-900/15'
        }`}
      >
        <span className="-rotate-12 whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.3em]">
          {viewerLabel || 'Protected'}
        </span>
      </div>
    </div>
  )
}

/**
 * The locked card a reader sees before choosing to reveal. Uses the required
 * white blocked appearance so the sender can see exactly what the reader sees.
 */
export function ProtectedReveal({ onReveal, viewerLabel }) {
  return (
    <button
      type="button"
      onClick={onReveal}
      className="flex w-full items-center gap-2 rounded-lg bg-white px-3 py-2.5 text-left text-xs text-slate-600 ring-1 ring-slate-200 transition hover:ring-primary/40 hover:text-slate-800"
    >
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10">
        <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-slate-800">Protected message</span>
        <span className="block truncate text-[11px] text-slate-500">
          Tap to reveal. Content hides when you switch away and is watermarked to you.
        </span>
      </span>
      <Eye className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
    </button>
  )
}

export { BlockedCard }
