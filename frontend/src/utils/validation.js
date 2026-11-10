export const USERNAME_RE = /^[A-Za-z][A-Za-z_.]{2,29}$/
export const EMAIL_RE = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/
export const PASSWORD_MIN = 8

export const PASSWORD_RULES = [
  { label: 'At least 8 characters', check: (v) => v.length >= 8 },
  { label: 'One uppercase letter', check: (v) => /[A-Z]/.test(v) },
  { label: 'One number', check: (v) => /[0-9]/.test(v) },
  { label: 'One special character', check: (v) => /[^A-Za-z0-9]/.test(v) },
]

export function passwordStrength(value) {
  return PASSWORD_RULES.filter((r) => r.check(value || '')).length
}

export function validateUsername(value) {
  const v = (value || '').trim()
  if (!v) return { valid: false, message: 'Username is required' }
  if (/\d/.test(v)) return { valid: false, message: 'Numbers are not allowed in your username' }
  if (!/^[A-Za-z]/.test(v)) return { valid: false, message: 'Start with a letter' }
  if (!USERNAME_RE.test(v))
    return { valid: false, message: '3–30 chars · only letters, underscores and dots' }
  return { valid: true, message: '' }
}

export function validateEmail(value) {
  const v = (value || '').trim()
  if (!v) return { valid: false, message: 'Email is required' }
  if (v.length > 254) return { valid: false, message: 'Email is too long' }
  if (/\s/.test(v)) return { valid: false, message: 'Email must not contain spaces' }
  if (!EMAIL_RE.test(v)) return { valid: false, message: 'Enter a valid email address' }
  return { valid: true, message: '' }
}

export function validatePassword(value) {
  const v = value || ''
  if (!v) return { valid: false, message: 'Password is required' }
  if (v.length < PASSWORD_MIN) return { valid: false, message: `At least ${PASSWORD_MIN} characters` }
  if (v.length > 72) return { valid: false, message: 'Password must be under 72 characters' }
  if (!/[A-Z]/.test(v)) return { valid: false, message: 'Include at least one uppercase letter' }
  if (!/[0-9]/.test(v)) return { valid: false, message: 'Include at least one number' }
  if (!/[^A-Za-z0-9]/.test(v)) return { valid: false, message: 'Include at least one special character' }
  return { valid: true, message: '' }
}

export function validatePhone(value) {
  const v = (value || '').trim()
  if (!v) return { valid: true, message: '' }
  if (!/^\+?[0-9\s\-()]{7,20}$/.test(v)) return { valid: false, message: 'Enter a valid phone number' }
  return { valid: true, message: '' }
}

export function validateAddress(value) {
  const v = (value || '').trim()
  if (!v) return { valid: true, message: '' }
  if (v.length < 5) return { valid: false, message: 'Address looks too short' }
  return { valid: true, message: '' }
}