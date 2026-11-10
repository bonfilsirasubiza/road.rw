export const ROLE_LABELS = {
  SUPER_ADMIN: 'Super Admin',
  TRUST_SAFETY_MODERATOR: 'Trust & Safety',
  CONTENT_MODERATOR: 'Content Moderator',
  FINANCE_ADMIN: 'Finance Admin',
  SUPPORT_AGENT: 'Support Agent',
  ANALYST_READONLY: 'Analyst (Read-only)',
  USER: 'Member'
}

export function roleLabel(role) {
  return ROLE_LABELS[role] || role || 'Unknown'
}