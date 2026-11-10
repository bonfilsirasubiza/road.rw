import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { BadgeCheck, Link2, MapPin, UserRound } from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const CODE_KEY = 'roadnet_ref_code'
const META_KEY = 'roadnet_ref_meta'

/**
 * Routes where a visitor cannot have a session yet, so the invite card is the
 * only way to show who sent the link. Authenticated members get the code
 * applied automatically instead of a banner.
 */
const INVITE_ROUTES = ['/', '/login', '/register', '/signup', '/setup']

function readMeta() {
  try {
    return JSON.parse(localStorage.getItem(META_KEY) || 'null')
  } catch {
    return null
  }
}

/**
 * Link-code bridge for `?ref=...` shared links.
 *
 * Three jobs, all owned here so no page has to remember them:
 *  1. CAPTURE — any route opened with `?ref=CODE` stores the code (localStorage,
 *     so it survives the login/verification hops) and strips the parameter from
 *     the address bar without adding a history entry.
 *  2. RESOLVE — the code is looked up through the public referral endpoint, so
 *     the incoming visitor sees who invited them before they have an account.
 *  3. APPLY — the moment a session exists, the code is linked to the account
 *     (server-side idempotence: an account can only ever have one referrer) and
 *     confirmed with a toast.
 */
export default function ReferralBridge() {
  const { pathname, search, hash } = useLocation()
  const navigate = useNavigate()
  const { user, ready } = useAuth()
  const toast = useToast()
  const [meta, setMeta] = useState(readMeta)
  const [dismissed, setDismissed] = useState(false)
  const applying = useRef(false)

  // 1 + 2: capture the code, fetch the referrer, remove the parameter.
  useEffect(() => {
    const params = new URLSearchParams(search)
    const raw = params.get('ref')
    if (!raw) return

    const code = raw.trim().toUpperCase().slice(0, 24)
    if (code) {
      localStorage.setItem(CODE_KEY, code)
      localStorage.removeItem(META_KEY)
      setMeta(null)
      api
        .get(`/public/referral/${encodeURIComponent(code)}`)
        .then((res) => {
          const data = res.data && res.data.valid ? res.data : null
          if (data) {
            localStorage.setItem(META_KEY, JSON.stringify(data))
            setMeta(data)
          } else {
            // Keep the raw code: the account can still try to apply it, and the
            // banner says plainly that the link was not recognised.
            setMeta({ valid: false, code })
          }
        })
        .catch(() => {
          // Metadata is a nicety; the code itself is already persisted, so an
          // offline lookup must not drop the referral.
          setMeta({ valid: false, code })
        })
    }

    params.delete('ref')
    const qs = params.toString()
    navigate({ pathname, search: qs ? `?${qs}` : '', hash }, { replace: true })
  }, [search, pathname, hash, navigate])

  // 3: once a session exists, link the stored code to the account.
  useEffect(() => {
    if (!ready || !user || applying.current) return
    const code = localStorage.getItem(CODE_KEY)
    if (!code) return

    applying.current = true
    api
      .post('/rewards/referral/apply', { code })
      .then((res) => {
        toast?.success?.(
          `Invite linked — you and ${res.data?.referredBy || 'your inviter'} are now connected on Road.rw`
        )
        localStorage.removeItem(CODE_KEY)
        localStorage.removeItem(META_KEY)
        setMeta(null)
      })
      .catch((err) => {
        const message = err.response?.data?.message || ''
        // Terminal answers mean this code will never work for this account:
        // clear it so we do not retry on every navigation. Anything else
        // (backend restarting, network) keeps the code for a later attempt.
        if (
          /already has a referrer|invalid referral code|cannot refer yourself|required/i.test(message)
        ) {
          if (/invalid referral code/i.test(message)) {
            toast?.info?.('That invite link is no longer recognised.')
          }
          localStorage.removeItem(CODE_KEY)
          localStorage.removeItem(META_KEY)
          setMeta(null)
        } else {
          // One attempt per page load is enough; a live retry loop against a
          // restarting backend would only spam it.
          applying.current = true
        }
      })
  }, [ready, user, toast])

  const pending = localStorage.getItem(CODE_KEY)
  if (!pending || dismissed || !INVITE_ROUTES.includes(pathname)) return null

  const invalid = meta && meta.valid === false
  const name = meta?.displayName
  const where = [meta?.city].filter(Boolean).join(', ')

  return (
    <aside
      className="rd-anim-fade-up pointer-events-auto fixed bottom-4 left-4 z-[90] w-[min(92vw,22rem)] overflow-hidden rounded-3xl bg-white p-4 shadow-2xl ring-1 ring-slate-200"
      role="status"
      aria-label="Invite link"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-portal-accent/10 text-portal-accent ring-1 ring-portal-accent/15">
          {name ? (
            meta?.profileImage ? (
              <img src={meta.profileImage} alt="" className="h-full w-full rounded-2xl object-cover" />
            ) : (
              <UserRound className="h-5 w-5" />
            )
          ) : (
            <Link2 className="h-5 w-5" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-wide text-portal-accent">
            {invalid ? 'Invite link' : 'Invited to Road.rw'}
          </p>
          {name ? (
            <>
              <p className="mt-0.5 flex items-center gap-1 text-sm font-extrabold text-slate-900">
                <span className="truncate">{name}</span>
                {meta?.verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-blue-500" />}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                {meta?.profession && <span className="truncate">{meta.profession}</span>}
                {meta?.profession && where && <span aria-hidden="true">·</span>}
                {where && (
                  <span className="inline-flex min-w-0 items-center gap-0.5 truncate">
                    <MapPin className="h-3 w-3 shrink-0 text-slate-400" /> {where}
                  </span>
                )}
              </p>
              <p className="mt-1.5 text-xs leading-snug text-slate-500">
                {where
                  ? `Join with ${name.split(' ')[0]}'s code applied automatically and start matched around ${where}'s network.`
                  : `Join with ${name.split(' ')[0]}'s code applied automatically — you both earn rewards once you're verified.`}
              </p>
            </>
          ) : invalid ? (
            <p className="mt-0.5 text-sm font-bold text-slate-900">This invite code was not recognised</p>
          ) : (
            <p className="mt-0.5 text-sm font-bold text-slate-900">Code {pending} will be applied</p>
          )}
          {!name && !invalid && (
            <p className="mt-1 text-xs leading-snug text-slate-500">
              Your account will be linked to the person who shared this link as soon as you sign in.
            </p>
          )}
          <div className="mt-3 flex gap-2">
            <Link
              to={pathname === '/setup' ? '/setup' : '/register'}
              className="btn-portal-primary flex-1 py-2 text-xs"
            >
              {pathname === '/setup' ? 'Finish setup' : 'Create your account'}
            </Link>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-200 hover:text-slate-700"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </aside>
  )
}
