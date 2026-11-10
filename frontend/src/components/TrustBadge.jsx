import { useTheme, themes } from '../theme/ThemeContext'
import { ShieldCheck, Award, HelpCircle } from 'lucide-react'

const TIER_STYLES = {
  UNRANKED: { chip: 'bg-slate-100 text-slate-600', bar: 'bg-slate-300', Icon: HelpCircle },
  BRONZE: { chip: 'bg-amber-100 text-amber-700', bar: 'bg-amber-500', Icon: Award },
  SILVER: { chip: 'bg-slate-200 text-slate-700', bar: 'bg-slate-400', Icon: Award },
  GOLD: { chip: 'bg-yellow-100 text-yellow-700', bar: 'bg-yellow-500', Icon: Award },
  PLATINUM: { chip: 'bg-red-100 text-red-700', bar: 'bg-red-500', Icon: Award },
}

export const TIER_THRESHOLDS = [
  { tier: 'BRONZE', min: 25 },
  { tier: 'SILVER', min: 50 },
  { tier: 'GOLD', min: 75 },
  { tier: 'PLATINUM', min: 90 },
]

/**
 * Compact trust badge for profile headers. Reads the same `score` / `tier`
 * payload from `CommunityTrustService#getTrustExplanation` so the owner profile
 * and every public profile render identical trust standing.
 */
export default function TrustBadge({ trust, size = 'md', showBar = true }) {
  const { theme } = useTheme()
  const d = theme === themes.dark

  const score = Math.max(0, Math.min(100, Number(trust?.score ?? trust?.trustScore ?? 0)))
  const tier = String(trust?.tier || 'UNRANKED').toUpperCase()
  const style = TIER_STYLES[tier] || TIER_STYLES.UNRANKED
  const Icon = style.Icon
  const big = size === 'lg'

  return (
    <div className={big ? 'w-full' : 'shrink-0'}>
      <div className="flex items-center gap-2.5">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${style.chip}`}>
          <Icon className="h-3 w-3" />
          {score} trust · {tier.charAt(0) + tier.slice(1).toLowerCase()}
        </span>
        {trust?.verified && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
            <ShieldCheck className="h-3 w-3" /> Verified
          </span>
        )}
        {trust?.communityTrusted && (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700">
            Community Trusted
          </span>
        )}
      </div>

      {showBar && (
        <div className={`mt-2 h-1.5 w-full overflow-hidden rounded-full ${d ? 'bg-white/10' : 'bg-slate-100'}`}>
          <div className={`h-full rounded-full transition-all duration-700 ${style.bar}`} style={{ width: `${score}%` }} />
        </div>
      )}

      {big && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
          {TIER_THRESHOLDS.filter((t) => t.min > score).slice(0, 1).map((t) => (
            <span key={t.tier}>{t.min - score} points to {t.tier.charAt(0) + t.tier.slice(1).toLowerCase()}</span>
          ))}
          {score >= 90 && <span>Top trust tier reached</span>}
        </div>
      )}
    </div>
  )
}
