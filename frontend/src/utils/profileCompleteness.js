import { profileCopy } from '../content/profileCopy'

/**
 * Field checklist for the profile completeness meter.
 *
 * Completeness is computed from real fields only — never a stored number — so
 * the meter cannot claim a profile is finished when a section is empty. The
 * interests/intentions come from the profile payload; everything else from the
 * user record (merged with locally-saved extras).
 */
export function completenessChecklist({ user = {}, profile = null, extras = null } = {}) {
  const interests = extras?.interests ?? profile?.preference?.interests ?? []
  const intentions = profile?.preference?.intentions ?? []
  const bio = extras?.bio ?? user?.bio ?? ''

  const items = [
    ['photo', Boolean(user?.profileImage)],
    ['name', Boolean(user?.displayName)],
    ['bio', String(bio).trim().length > 0],
    ['gender', Boolean(user?.gender)],
    ['dob', Boolean(user?.dob)],
    ['location', Boolean(user?.city || user?.country)],
    ['languages', (user?.languages?.length || 0) > 0],
    ['interests', interests.length > 0],
    ['intentions', intentions.length > 0],
    ['verified', Boolean(user?.verified)],
  ]

  const checklist = items.map(([key, complete]) => ({
    key,
    label: profileCopy.completeness.items[key],
    complete,
  }))
  const done = checklist.filter((c) => c.complete).length
  const total = checklist.length
  const percent = Math.round((done / total) * 100)
  const missing = checklist.filter((c) => !c.complete).map((c) => c.label)
  return { checklist, done, total, percent, missing }
}

export default completenessChecklist
