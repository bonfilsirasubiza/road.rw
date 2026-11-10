import { useState } from 'react'
import { Ticket, BadgePercent } from 'lucide-react'
import { profileCopy } from '../../content/profileCopy'
import { rewardsCopy } from '../../content/rewardsCopy'

const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : null

/**
 * Inline discounts list. Reused by Rewards and My Profile so the voucher codes
 * on both pages come from the same source of truth (the rewards store).
 */
export default function VoucherList({ vouchers = [], onClose }) {
  const [copied, setCopied] = useState(null)

  const copy = async (voucher) => {
    const code = voucher.code || voucher.voucherCode
    if (!code) return
    try {
      await navigator.clipboard?.writeText(code)
      setCopied(code)
      window.setTimeout(() => setCopied(null), 2000)
    } catch {
      /* clipboard unavailable — the code is still on screen to copy by hand */
    }
  }

  return (
    <div data-testid="discounts-panel" role="region" aria-label={rewardsCopy.discounts.title} className="mt-4 rounded-2xl border border-line bg-white p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
          <BadgePercent className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-extrabold tracking-tight text-heading">{rewardsCopy.discounts.title}</h3>
          <p className="text-xs text-slate-500">{rewardsCopy.discounts.subtitle}</p>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label={rewardsCopy.close} className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100">
            ×
          </button>
        )}
      </div>

      {vouchers.length === 0 ? (
        <div className="py-6 text-center">
          <Ticket className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-700">{rewardsCopy.discounts.empty}</p>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {vouchers.map((v) => {
            const code = v.code || v.voucherCode
            const title = v.title || v.experience || profileCopy.road.discounts
            const expires = fmtDate(v.expiry)
            const active = (v.status || 'active') === 'active'
            return (
              <li key={v.id ?? v.redemptionId ?? code} data-testid="voucher-row" className="flex flex-wrap items-center gap-3 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                  <Ticket className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-heading">{title}</p>
                  <p className="truncate text-xs text-slate-500">
                    <span className={active ? 'text-brand-700' : 'text-slate-400'}>{active ? rewardsCopy.discounts.statusActive : rewardsCopy.discounts.statusUsed}</span>
                    {expires ? ` · ${rewardsCopy.discounts.expires.replace('{date}', expires)}` : ''}
                  </p>
                </div>
                {code && (
                  <button
                    type="button"
                    onClick={() => copy(v)}
                    data-testid="voucher-copy"
                    className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-line bg-slate-50 px-3 py-2 font-mono text-sm font-bold tracking-wider text-heading hover:bg-slate-100"
                  >
                    {code}
                    <span className="font-sans text-[11px] font-semibold text-slate-400">{copied === code ? rewardsCopy.discounts.copied : rewardsCopy.discounts.copy}</span>
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
