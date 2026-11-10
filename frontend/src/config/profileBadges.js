/**
 * Badge & role definitions for My Profile.
 *
 * Kept in one config so the profile page never hard-codes a label or an icon,
 * and so the same vocabulary can be reused on public profiles. Each entry maps a
 * stable key to a human label, a lucide icon name, and a short description.
 */
import { BadgeCheck, ShieldCheck, Sparkles, HeartPulse, Gem, Crown, Star, Users } from 'lucide-react'

export const BADGE_ICONS = {
  BadgeCheck,
  ShieldCheck,
  Sparkles,
  HeartPulse,
  Gem,
  Crown,
  Star,
  Users,
}

/** Role badges — status granted by the platform, not earned through points. */
export const ROLE_BADGES = {
  ROAD_MANAGER: { key: 'ROAD_MANAGER', label: 'Road Manager', icon: 'BadgeCheck', tone: 'manager' },
  VERIFIED: { key: 'VERIFIED', label: 'Verified', icon: 'ShieldCheck', tone: 'verified' },
  TRUSTED: { key: 'TRUSTED', label: 'Community trusted', icon: 'Star', tone: 'trusted' },
}

/** Reward badges — earned through the rewards ledger (Gentleman/Generous/Wealth). */
export const REWARD_BADGES = {
  GENTLEMAN: { key: 'GENTLEMAN', label: 'Gentleman', icon: 'HeartPulse', tone: 'gentleman' },
  GENEROUS: { key: 'GENEROUS', label: 'Generous', icon: 'Gem', tone: 'generous' },
  WEALTH: { key: 'WEALTH', label: 'Wealth', icon: 'Crown', tone: 'wealth' },
}

/**
 * All badges that apply to a member, given their user record, trust snapshot
 * and any reward badge levels returned by the rewards ledger.
 *
 * @returns {{key,label,icon,tone,level?}[]}
 */
export function badgesForProfile({ user, trust, badges = [] } = {}) {
  const out = []
  if (user?.blueTick || user?.roadManager) out.push({ ...ROLE_BADGES.ROAD_MANAGER })
  if (user?.verified) out.push({ ...ROLE_BADGES.VERIFIED })
  if (trust?.communityTrusted) out.push({ ...ROLE_BADGES.TRUSTED })

  for (const b of badges) {
    if (!b || !b.level || b.level < 1) continue
    const def = REWARD_BADGES[b.type]
    if (def) out.push({ ...def, level: b.level })
  }
  return out
}

export default { BADGE_ICONS, ROLE_BADGES, REWARD_BADGES, badgesForProfile }
